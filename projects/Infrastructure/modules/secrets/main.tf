resource "aws_secretsmanager_secret" "boutique" {
  name                    = "${var.name_prefix}/boutique/app-secrets"
  description             = "Application DB and JWT secrets synced to EKS via External Secrets Operator"
  kms_key_id              = var.data_kms_key_arn
  recovery_window_in_days = 7

  tags = {
    Name               = "${var.name_prefix}-boutique-secrets"
    DataClassification = "confidential"
  }
}

resource "aws_secretsmanager_secret_version" "boutique" {
  secret_id = aws_secretsmanager_secret.boutique.id

  secret_string = jsonencode({
    POSTGRES_DB        = var.db_name
    POSTGRES_USER      = var.db_username
    POSTGRES_PASSWORD  = var.db_password
    POSTGRES_HOST      = var.db_host
    POSTGRES_PORT      = tostring(var.db_port)
    JWT_ACCESS_SECRET  = var.jwt_access_secret
    JWT_REFRESH_SECRET = var.jwt_refresh_secret
    AUTH_DB_URL        = "postgresql://${urlencode(var.db_username)}:${urlencode(var.db_password)}@${var.db_host}:${var.db_port}/auth_db?sslmode=verify-full"
    PRODUCTS_DB_URL    = "postgresql://${urlencode(var.db_username)}:${urlencode(var.db_password)}@${var.db_host}:${var.db_port}/products_db?sslmode=verify-full"
    ORDERS_DB_URL      = "postgresql://${urlencode(var.db_username)}:${urlencode(var.db_password)}@${var.db_host}:${var.db_port}/orders_db?sslmode=verify-full"
    USERS_DB_URL       = "postgresql://${urlencode(var.db_username)}:${urlencode(var.db_password)}@${var.db_host}:${var.db_port}/users_db?sslmode=verify-full"
  })

  lifecycle {
    precondition {
      condition     = var.jwt_access_secret != var.jwt_refresh_secret
      error_message = "jwt_access_secret and jwt_refresh_secret must be different values."
    }
  }
}

# -----------------------------------------------------------------------------
# IRSA role for External Secrets Operator (scoped ONLY to this secret + CMK)
# -----------------------------------------------------------------------------
data "aws_iam_policy_document" "eso_assume" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [var.eks_oidc_provider_arn]
    }

    condition {
      test     = "StringEquals"
      variable = "${replace(var.eks_oidc_provider_url, "https://", "")}:sub"
      values   = ["system:serviceaccount:external-secrets:external-secrets"]
    }

    condition {
      test     = "StringEquals"
      variable = "${replace(var.eks_oidc_provider_url, "https://", "")}:aud"
      values   = ["sts.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "eso" {
  name               = "${var.name_prefix}-eso-irsa"
  assume_role_policy = data.aws_iam_policy_document.eso_assume.json
}

data "aws_iam_policy_document" "eso_policy" {
  statement {
    sid    = "ReadBoutiqueSecretOnly"
    effect = "Allow"
    actions = [
      "secretsmanager:GetSecretValue",
      "secretsmanager:DescribeSecret",
    ]
    resources = [aws_secretsmanager_secret.boutique.arn]
  }

  statement {
    sid       = "DecryptDataKmsKey"
    effect    = "Allow"
    actions   = ["kms:Decrypt"]
    resources = [var.data_kms_key_arn]
  }
}

resource "aws_iam_role_policy" "eso" {
  name   = "${var.name_prefix}-eso-policy"
  role   = aws_iam_role.eso.id
  policy = data.aws_iam_policy_document.eso_policy.json
}
