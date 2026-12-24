data "aws_caller_identity" "current" {}

locals {
  lambda_name = "${var.name_prefix}-aiops-tools"
}

resource "aws_cloudwatch_log_group" "aiops_lambda" {
  name              = "/aws/lambda/${local.lambda_name}"
  retention_in_days = var.log_retention_days
  kms_key_id        = var.logs_audit_kms_key_arn
}

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "aiops_lambda" {
  name               = "${var.name_prefix}-aiops-lambda-role"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

data "aws_iam_policy_document" "aiops_lambda" {
  statement {
    sid    = "LambdaLoggingScoped"
    effect = "Allow"
    actions = [
      "logs:CreateLogStream",
      "logs:PutLogEvents",
    ]
    resources = ["${aws_cloudwatch_log_group.aiops_lambda.arn}:*"]
  }

  statement {
    sid    = "CloudWatchLogsReadScoped"
    effect = "Allow"
    actions = [
      "logs:FilterLogEvents",
      "logs:StartQuery",
      "logs:GetQueryResults",
      "logs:StopQuery",
      "logs:DescribeLogStreams",
    ]
    resources = [
      "arn:aws:logs:${var.region}:${data.aws_caller_identity.current.account_id}:log-group:/eks/boutique/pods:*",
      "arn:aws:logs:${var.region}:${data.aws_caller_identity.current.account_id}:log-group:/aws/containerinsights/${var.cluster_name}/*:*",
      "${var.eks_log_group_arn}:*",
      "${var.cloudtrail_log_group_arn}:*",
      "arn:aws:logs:${var.region}:${data.aws_caller_identity.current.account_id}:log-group:aws-waf-logs-${var.name_prefix}-storefront:*",
    ]
  }

  statement {
    sid    = "DecryptLogsKms"
    effect = "Allow"
    actions = [
      "kms:Decrypt",
    ]
    resources = [var.logs_audit_kms_key_arn]
  }

  statement {
    sid       = "CloudWatchMetricsReadOnly"
    effect    = "Allow"
    actions   = ["cloudwatch:GetMetricStatistics"]
    resources = ["*"]
  }

  statement {
    sid    = "EKSReadScoped"
    effect = "Allow"
    actions = [
      "eks:DescribeCluster",
      "eks:ListNodegroups",
      "eks:DescribeNodegroup",
    ]
    resources = [
      var.cluster_arn,
      "arn:aws:eks:${var.region}:${data.aws_caller_identity.current.account_id}:nodegroup/${var.cluster_name}/*/*",
    ]
  }

  statement {
    sid    = "SecOpsReadOnly"
    effect = "Allow"
    actions = [
      "guardduty:ListFindings",
      "guardduty:GetFindings",
      "securityhub:GetFindings",
      "cloudtrail:LookupEvents",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "aiops_lambda" {
  name   = "${var.name_prefix}-aiops-lambda-policy"
  role   = aws_iam_role.aiops_lambda.id
  policy = data.aws_iam_policy_document.aiops_lambda.json
}

resource "aws_lambda_function" "aiops_tools" {
  function_name    = local.lambda_name
  role             = aws_iam_role.aiops_lambda.arn
  runtime          = "python3.12"
  handler          = "handler.lambda_handler"
  filename         = var.lambda_zip_path
  source_code_hash = filebase64sha256(var.lambda_zip_path)
  timeout          = 30
  kms_key_arn      = var.logs_audit_kms_key_arn

  environment {
    variables = {
      LOG_GROUP_NAME        = "/aws/containerinsights/${var.cluster_name}/application"
      EKS_CLUSTER_NAME      = var.cluster_name
      K8S_NAMESPACE         = "boutique"
      GUARDDUTY_DETECTOR_ID = var.guardduty_detector_id
    }
  }

  depends_on = [aws_cloudwatch_log_group.aiops_lambda]
}

resource "aws_lambda_permission" "allow_bedrock" {
  statement_id   = "AllowBedrockInvoke"
  action         = "lambda:InvokeFunction"
  function_name  = aws_lambda_function.aiops_tools.function_name
  principal      = "bedrock.amazonaws.com"
  source_account = data.aws_caller_identity.current.account_id
}

# -----------------------------------------------------------------------------
# Bedrock Agent Execution Role (scoped to this account + aiops-tools Lambda)
# -----------------------------------------------------------------------------
data "aws_iam_policy_document" "bedrock_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["bedrock.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [data.aws_caller_identity.current.account_id]
    }
  }
}

resource "aws_iam_role" "bedrock_agent" {
  name               = "${var.name_prefix}-bedrock-agent-role"
  assume_role_policy = data.aws_iam_policy_document.bedrock_assume.json
}

data "aws_iam_policy_document" "bedrock_agent" {
  statement {
    sid       = "InvokeAIOpsLambdaOnly"
    effect    = "Allow"
    actions   = ["lambda:InvokeFunction"]
    resources = [aws_lambda_function.aiops_tools.arn]
  }

  statement {
    sid    = "InvokeBedrockFoundationModels"
    effect = "Allow"
    actions = [
      "bedrock:InvokeModel",
      "bedrock:InvokeModelWithResponseStream",
    ]
    resources = ["arn:aws:bedrock:${var.region}::foundation-model/*"]
  }
}

resource "aws_iam_role_policy" "bedrock_agent" {
  name   = "${var.name_prefix}-bedrock-agent-policy"
  role   = aws_iam_role.bedrock_agent.id
  policy = data.aws_iam_policy_document.bedrock_agent.json
}
