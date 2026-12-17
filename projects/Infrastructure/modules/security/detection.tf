# -----------------------------------------------------------------------------
# Amazon GuardDuty (EKS Audit + Runtime + Malware + S3 + RDS + Lambda)
# -----------------------------------------------------------------------------
resource "aws_guardduty_detector" "this" {
  count = var.enable_guardduty ? 1 : 0

  enable = true
}

resource "aws_guardduty_detector_feature" "eks_audit_logs" {
  count = var.enable_guardduty ? 1 : 0

  detector_id = aws_guardduty_detector.this[0].id
  name        = "EKS_AUDIT_LOGS"
  status      = "ENABLED"
}

resource "aws_guardduty_detector_feature" "eks_runtime_monitoring" {
  count = var.enable_guardduty && var.enable_guardduty_eks_runtime ? 1 : 0

  detector_id = aws_guardduty_detector.this[0].id
  name        = "EKS_RUNTIME_MONITORING"
  status      = "ENABLED"

  additional_configuration {
    name   = "EKS_ADDON_MANAGEMENT"
    status = "ENABLED"
  }
}

resource "aws_guardduty_detector_feature" "s3_data_events" {
  count = var.enable_guardduty ? 1 : 0

  detector_id = aws_guardduty_detector.this[0].id
  name        = "S3_DATA_EVENTS"
  status      = "ENABLED"
}

resource "aws_guardduty_detector_feature" "ebs_malware_protection" {
  count = var.enable_guardduty ? 1 : 0

  detector_id = aws_guardduty_detector.this[0].id
  name        = "EBS_MALWARE_PROTECTION"
  status      = "ENABLED"
}

resource "aws_guardduty_detector_feature" "rds_login_events" {
  count = var.enable_guardduty ? 1 : 0

  detector_id = aws_guardduty_detector.this[0].id
  name        = "RDS_LOGIN_EVENTS"
  status      = "ENABLED"
}

resource "aws_guardduty_detector_feature" "lambda_network_logs" {
  count = var.enable_guardduty ? 1 : 0

  detector_id = aws_guardduty_detector.this[0].id
  name        = "LAMBDA_NETWORK_LOGS"
  status      = "ENABLED"
}

# -----------------------------------------------------------------------------
# AWS Security Hub (FSBP + CIS Benchmarks)
# -----------------------------------------------------------------------------
resource "aws_securityhub_account" "this" {
  count = var.enable_security_hub ? 1 : 0

  enable_default_standards = false
}

resource "aws_securityhub_standards_subscription" "fsbp" {
  count = var.enable_security_hub ? 1 : 0

  standards_arn = "arn:aws:securityhub:${var.region}::standards/aws-foundational-security-best-practices/v/1.0.0"
  depends_on    = [aws_securityhub_account.this]
}

resource "aws_securityhub_standards_subscription" "cis" {
  count = var.enable_security_hub ? 1 : 0

  standards_arn = "arn:aws:securityhub:${var.region}::standards/cis-aws-foundations-benchmark/v/1.4.0"
  depends_on    = [aws_securityhub_account.this]
}

resource "aws_securityhub_product_subscription" "guardduty" {
  count = var.enable_security_hub && var.enable_guardduty ? 1 : 0

  product_arn = "arn:aws:securityhub:${var.region}::product/aws/guardduty"
  depends_on  = [aws_securityhub_account.this, aws_guardduty_detector.this]
}

resource "aws_securityhub_product_subscription" "inspector" {
  count = var.enable_security_hub && var.enable_inspector ? 1 : 0

  product_arn = "arn:aws:securityhub:${var.region}::product/aws/inspector"
  depends_on  = [aws_securityhub_account.this, aws_inspector2_enabler.this]
}

resource "aws_securityhub_product_subscription" "access_analyzer" {
  count = var.enable_security_hub && var.enable_access_analyzer ? 1 : 0

  product_arn = "arn:aws:securityhub:${var.region}::product/aws/access-analyzer"
  depends_on  = [aws_securityhub_account.this, aws_accessanalyzer_analyzer.account]
}

# -----------------------------------------------------------------------------
# Amazon Inspector v2 (EC2 + ECR + Lambda vulnerability scanning)
# -----------------------------------------------------------------------------
resource "aws_inspector2_enabler" "this" {
  count = var.enable_inspector ? 1 : 0

  account_ids    = [data.aws_caller_identity.current.account_id]
  resource_types = ["EC2", "ECR", "LAMBDA"]
}

# -----------------------------------------------------------------------------
# Amazon Detective (Threat investigation graph)
# -----------------------------------------------------------------------------
resource "aws_detective_graph" "this" {
  count = var.enable_detective ? 1 : 0
}

# -----------------------------------------------------------------------------
# IAM Access Analyzer (External access + Unused access)
# -----------------------------------------------------------------------------
resource "aws_accessanalyzer_analyzer" "account" {
  count = var.enable_access_analyzer ? 1 : 0

  analyzer_name = "${var.name_prefix}-external-access-analyzer"
  type          = "ACCOUNT"
}

resource "aws_accessanalyzer_analyzer" "unused_access" {
  count = var.enable_access_analyzer ? 1 : 0

  analyzer_name = "${var.name_prefix}-unused-access-analyzer"
  type          = "ACCOUNT_UNUSED_ACCESS"

  configuration {
    unused_access {
      unused_access_age = 90
    }
  }
}
