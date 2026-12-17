# -----------------------------------------------------------------------------
# SNS Security Alerts Topic (KMS-encrypted)
# -----------------------------------------------------------------------------
resource "aws_sns_topic" "security_alerts" {
  name              = "${var.name_prefix}-security-alerts"
  kms_master_key_id = aws_kms_key.logs_audit.id

  tags = {
    Name               = "${var.name_prefix}-security-alerts"
    DataClassification = "confidential"
  }
}

data "aws_iam_policy_document" "security_alerts_policy" {
  statement {
    sid     = "AllowSecurityServicesPublish"
    effect  = "Allow"
    actions = ["sns:Publish"]

    principals {
      type = "Service"
      identifiers = [
        "events.amazonaws.com",
        "cloudwatch.amazonaws.com",
      ]
    }

    resources = [aws_sns_topic.security_alerts.arn]
  }
}

resource "aws_sns_topic_policy" "security_alerts" {
  arn    = aws_sns_topic.security_alerts.arn
  policy = data.aws_iam_policy_document.security_alerts_policy.json
}

resource "aws_sns_topic_subscription" "email" {
  count = var.security_alert_email != "" ? 1 : 0

  topic_arn = aws_sns_topic.security_alerts.arn
  protocol  = "email"
  endpoint  = var.security_alert_email
}

# -----------------------------------------------------------------------------
# CloudWatch Metric Filters + Alarms on CloudTrail (CIS AWS Foundations)
# -----------------------------------------------------------------------------
locals {
  cis_log_alarms = {
    root_usage = {
      pattern     = "{ $.userIdentity.type = \"Root\" && $.userIdentity.invokedBy NOT EXISTS && $.eventType != \"AwsServiceEvent\" }"
      description = "Alert on any AWS root account usage"
      threshold   = 1
    }
    unauthorized_api_calls = {
      pattern     = "{ ($.errorCode = \"*UnauthorizedOperation\") || ($.errorCode = \"AccessDenied*\") }"
      description = "Alert on spikes in unauthorized AWS API calls"
      threshold   = 5
    }
    iam_policy_changes = {
      pattern     = "{ ($.eventName = DeleteGroupPolicy) || ($.eventName = DeleteRolePolicy) || ($.eventName = DeleteUserPolicy) || ($.eventName = PutGroupPolicy) || ($.eventName = PutRolePolicy) || ($.eventName = PutUserPolicy) || ($.eventName = CreatePolicy) || ($.eventName = DeletePolicy) || ($.eventName = CreatePolicyVersion) || ($.eventName = DeletePolicyVersion) || ($.eventName = AttachRolePolicy) || ($.eventName = DetachRolePolicy) || ($.eventName = AttachUserPolicy) || ($.eventName = DetachUserPolicy) || ($.eventName = AttachGroupPolicy) || ($.eventName = DetachGroupPolicy) }"
      description = "Alert on IAM policy or role permission changes"
      threshold   = 1
    }
    cloudtrail_changes = {
      pattern     = "{ ($.eventName = CreateTrail) || ($.eventName = UpdateTrail) || ($.eventName = DeleteTrail) || ($.eventName = StartLogging) || ($.eventName = StopLogging) }"
      description = "Alert on CloudTrail configuration tampering"
      threshold   = 1
    }
    kms_key_disable_or_delete = {
      pattern     = "{ ($.eventSource = kms.amazonaws.com) && (($.eventName = DisableKey) || ($.eventName = ScheduleKeyDeletion)) }"
      description = "Alert when a KMS CMK is disabled or scheduled for deletion"
      threshold   = 1
    }
    security_group_changes = {
      pattern     = "{ ($.eventName = AuthorizeSecurityGroupIngress) || ($.eventName = AuthorizeSecurityGroupEgress) || ($.eventName = RevokeSecurityGroupIngress) || ($.eventName = RevokeSecurityGroupEgress) || ($.eventName = CreateSecurityGroup) || ($.eventName = DeleteSecurityGroup) }"
      description = "Alert on VPC security group modifications"
      threshold   = 1
    }
  }
}

resource "aws_cloudwatch_log_metric_filter" "cis" {
  for_each = local.cis_log_alarms

  name           = "${var.name_prefix}-${each.key}"
  pattern        = each.value.pattern
  log_group_name = aws_cloudwatch_log_group.cloudtrail.name

  metric_transformation {
    name      = "${var.name_prefix}_${each.key}"
    namespace = "${var.name_prefix}/SecurityMetrics"
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "cis" {
  for_each = local.cis_log_alarms

  alarm_name          = "${var.name_prefix}-${each.key}"
  alarm_description   = each.value.description
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 1
  metric_name         = "${var.name_prefix}_${each.key}"
  namespace           = "${var.name_prefix}/SecurityMetrics"
  period              = 300
  statistic           = "Sum"
  threshold           = each.value.threshold
  treat_missing_data  = "notBreaching"

  alarm_actions = [aws_sns_topic.security_alerts.arn]
}

# -----------------------------------------------------------------------------
# EventBridge Rules -> SNS Topic for GuardDuty, Security Hub, Inspector, Config
# -----------------------------------------------------------------------------
resource "aws_cloudwatch_event_rule" "guardduty_high" {
  count = var.enable_guardduty ? 1 : 0

  name        = "${var.name_prefix}-guardduty-high-findings"
  description = "Forward GuardDuty High and Critical findings (severity >= 7) to SNS"

  event_pattern = jsonencode({
    source      = ["aws.guardduty"]
    detail-type = ["GuardDuty Finding"]
    detail = {
      severity = [{ numeric = [">=", 7] }]
    }
  })
}

resource "aws_cloudwatch_event_target" "guardduty_sns" {
  count = var.enable_guardduty ? 1 : 0

  rule      = aws_cloudwatch_event_rule.guardduty_high[0].name
  target_id = "SendGuardDutyToSNS"
  arn       = aws_sns_topic.security_alerts.arn
}

resource "aws_cloudwatch_event_rule" "securityhub_high" {
  count = var.enable_security_hub ? 1 : 0

  name        = "${var.name_prefix}-securityhub-high-findings"
  description = "Forward Security Hub HIGH and CRITICAL findings to SNS"

  event_pattern = jsonencode({
    source      = ["aws.securityhub"]
    detail-type = ["Security Hub Findings - Imported"]
    detail = {
      findings = {
        Severity = {
          Label = ["HIGH", "CRITICAL"]
        }
        Workflow = {
          Status = ["NEW"]
        }
      }
    }
  })
}

resource "aws_cloudwatch_event_target" "securityhub_sns" {
  count = var.enable_security_hub ? 1 : 0

  rule      = aws_cloudwatch_event_rule.securityhub_high[0].name
  target_id = "SendSecurityHubToSNS"
  arn       = aws_sns_topic.security_alerts.arn
}

resource "aws_cloudwatch_event_rule" "inspector_critical" {
  count = var.enable_inspector ? 1 : 0

  name        = "${var.name_prefix}-inspector-critical-findings"
  description = "Forward Amazon Inspector HIGH and CRITICAL vulnerability findings to SNS"

  event_pattern = jsonencode({
    source      = ["aws.inspector2"]
    detail-type = ["Inspector2 Finding"]
    detail = {
      severity = ["HIGH", "CRITICAL"]
    }
  })
}

resource "aws_cloudwatch_event_target" "inspector_sns" {
  count = var.enable_inspector ? 1 : 0

  rule      = aws_cloudwatch_event_rule.inspector_critical[0].name
  target_id = "SendInspectorToSNS"
  arn       = aws_sns_topic.security_alerts.arn
}

resource "aws_cloudwatch_event_rule" "config_noncompliant" {
  count = var.enable_aws_config ? 1 : 0

  name        = "${var.name_prefix}-config-noncompliant"
  description = "Forward AWS Config NON_COMPLIANT drift events to SNS"

  event_pattern = jsonencode({
    source      = ["aws.config"]
    detail-type = ["Config Rules Compliance Change"]
    detail = {
      newEvaluationResult = {
        complianceType = ["NON_COMPLIANT"]
      }
    }
  })
}

resource "aws_cloudwatch_event_target" "config_sns" {
  count = var.enable_aws_config ? 1 : 0

  rule      = aws_cloudwatch_event_rule.config_noncompliant[0].name
  target_id = "SendConfigToSNS"
  arn       = aws_sns_topic.security_alerts.arn
}
