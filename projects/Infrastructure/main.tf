data "aws_caller_identity" "current" {}

locals {
  terraform_principal_arn = can(regex("^arn:aws:sts::[0-9]+:assumed-role/[^/]+/.+$", data.aws_caller_identity.current.arn)) ? regexreplace(data.aws_caller_identity.current.arn, "^arn:aws:sts::([0-9]+):assumed-role/([^/]+)/.+$", "arn:aws:iam::$1:role/$2") : data.aws_caller_identity.current.arn
}

# -----------------------------------------------------------------------------
# 1. AWS Account Security, KMS, CloudTrail, GuardDuty, Security Hub, Config,
#    Inspector, Detective, IAM Access Analyzer, SNS Alerting, AWS Backup
# -----------------------------------------------------------------------------
module "security" {
  source = "./modules/security"

  name_prefix                  = var.name_prefix
  region                       = var.region
  security_alert_email         = var.security_alert_email
  log_retention_days           = var.log_retention_days
  enable_guardduty             = var.enable_guardduty
  enable_guardduty_eks_runtime = var.enable_guardduty_eks_runtime
  enable_security_hub          = var.enable_security_hub
  enable_aws_config            = var.enable_aws_config
  enable_inspector             = var.enable_inspector
  enable_detective             = var.enable_detective
  enable_access_analyzer       = var.enable_access_analyzer
  enable_aws_backup            = var.enable_aws_backup
}

# -----------------------------------------------------------------------------
# 2. VPC, Subnets, VPC Endpoints, Flow Logs, DNS Query Logs + DNS Firewall
# -----------------------------------------------------------------------------
module "vpc" {
  source = "./modules/vpc"

  vpc_name               = var.vpc_name
  cidr_block             = var.vpc_cidr
  subnet_cidrs           = [for s in var.subnets : s.cidr_block]
  private_subnet_cidrs   = [for s in var.private_subnets : s.cidr_block]
  availability_zones     = [for s in var.subnets : s.availability_zone]
  cluster_name           = var.cluster_name
  region                 = var.region
  enable_nat_gateway     = var.enable_nat_gateway
  single_nat_gateway     = var.single_nat_gateway
  enable_flow_logs       = var.enable_flow_logs
  enable_vpc_endpoints   = var.enable_vpc_endpoints
  enable_dns_security    = var.enable_dns_security
  cloudwatch_kms_key_arn = module.security.logs_audit_kms_key_arn
  log_retention_days     = var.log_retention_days
}

# -----------------------------------------------------------------------------
# 3. EKS Cluster + Private Nodes + CloudWatch Observability + IRSA Roles
# -----------------------------------------------------------------------------
module "eks" {
  source = "./modules/eks"

  cluster_name    = var.cluster_name
  node_group_name = var.node_group_name
  region          = var.region

  instance_types = var.instance_types
  capacity_type  = var.capacity_type
  min_size       = var.min_size
  desired_size   = var.desired_size
  max_size       = var.max_size
  disk_size      = var.disk_size

  vpc_id          = module.vpc.vpc_id
  vpc_cidr        = var.vpc_cidr
  subnet_ids      = module.vpc.all_subnet_ids
  node_subnet_ids = module.vpc.private_subnet_ids

  endpoint_public_access    = var.endpoint_public_access
  public_access_cidrs       = var.public_access_cidrs
  enable_secrets_encryption = var.enable_secrets_encryption
  cloudwatch_kms_key_arn    = module.security.logs_audit_kms_key_arn
  log_retention_days        = var.log_retention_days

  depends_on = [module.vpc]
}

# -----------------------------------------------------------------------------
# 4. ECR Repositories (Immutable, Scan-on-Push, KMS Encrypted, TLS-only)
# -----------------------------------------------------------------------------
module "ecr" {
  source = "./modules/ecr"

  repositories = var.repositories
  kms_key_arn  = module.security.data_kms_key_arn
}

# -----------------------------------------------------------------------------
# 5. Amazon RDS for PostgreSQL (Private subnets, KMS Encrypted, Force SSL)
# -----------------------------------------------------------------------------
module "rds" {
  source = "./modules/rds"

  name_prefix                = var.name_prefix
  vpc_id                     = module.vpc.vpc_id
  private_subnet_ids         = module.vpc.private_subnet_ids
  eks_node_security_group_id = module.eks.node_security_group_id
  data_kms_key_arn           = module.security.data_kms_key_arn

  db_name                = var.db_name
  db_username            = var.db_username
  db_password            = var.db_password
  db_instance_class      = var.db_instance_class
  db_allocated_storage   = var.db_allocated_storage
  db_multi_az            = var.db_multi_az
  db_deletion_protection = var.db_deletion_protection
  log_retention_days     = var.log_retention_days
}

# -----------------------------------------------------------------------------
# 6. AWS Secrets Manager + External Secrets Operator IRSA Role
# -----------------------------------------------------------------------------
module "secrets" {
  source = "./modules/secrets"

  name_prefix           = var.name_prefix
  data_kms_key_arn      = module.security.data_kms_key_arn
  db_host               = module.rds.endpoint_address
  db_port               = module.rds.endpoint_port
  db_name               = var.db_name
  db_username           = var.db_username
  db_password           = var.db_password
  jwt_access_secret     = var.jwt_access_secret
  jwt_refresh_secret    = var.jwt_refresh_secret
  eks_oidc_provider_arn = module.eks.oidc_provider_arn
  eks_oidc_provider_url = module.eks.oidc_provider_url
}

# -----------------------------------------------------------------------------
# 7. Public Storefront Edge (AWS WAFv2 + WAF Logs + ACM TLS Certificate)
# -----------------------------------------------------------------------------
module "edge" {
  source = "./modules/edge"

  name_prefix            = var.name_prefix
  logs_audit_kms_key_arn = module.security.logs_audit_kms_key_arn
  log_retention_days     = var.log_retention_days
  domain_name            = var.domain_name
  acm_certificate_arn    = var.acm_certificate_arn
  route53_zone_id        = var.route53_zone_id
  waf_rate_limit         = var.waf_rate_limit
}

# -----------------------------------------------------------------------------
# 8. EKS Access Entries (Separation of Duties: Admin vs Read-Only Auditors)
# -----------------------------------------------------------------------------
resource "aws_eks_access_entry" "terraform_admin" {
  cluster_name  = module.eks.cluster_name
  principal_arn = local.terraform_principal_arn
  type          = "STANDARD"
}

resource "aws_eks_access_policy_association" "terraform_admin" {
  cluster_name  = module.eks.cluster_name
  principal_arn = local.terraform_principal_arn
  policy_arn    = "arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy"

  access_scope {
    type = "cluster"
  }

  depends_on = [aws_eks_access_entry.terraform_admin]
}

resource "aws_eks_access_entry" "readonly_auditor" {
  for_each = toset(var.readonly_auditor_role_arns)

  cluster_name  = module.eks.cluster_name
  principal_arn = each.value
  type          = "STANDARD"
}

resource "aws_eks_access_policy_association" "readonly_auditor" {
  for_each = toset(var.readonly_auditor_role_arns)

  cluster_name  = module.eks.cluster_name
  principal_arn = each.value
  policy_arn    = "arn:aws:eks::aws:cluster-access-policy/AmazonEKSViewPolicy"

  access_scope {
    type = "cluster"
  }

  depends_on = [aws_eks_access_entry.readonly_auditor]
}

# -----------------------------------------------------------------------------
# 9. In-Cluster Platform Controllers (ArgoCD, Prometheus/Grafana, AWS LBC, ESO)
# -----------------------------------------------------------------------------
data "aws_eks_cluster_auth" "eks" {
  name = module.eks.cluster_name
}

provider "kubernetes" {
  alias                  = "eks"
  host                   = module.eks.cluster_endpoint
  cluster_ca_certificate = base64decode(module.eks.cluster_certificate_authority_data)
  token                  = data.aws_eks_cluster_auth.eks.token
}

provider "helm" {
  alias = "eks"

  kubernetes = {
    host                   = module.eks.cluster_endpoint
    cluster_ca_certificate = base64decode(module.eks.cluster_certificate_authority_data)
    token                  = data.aws_eks_cluster_auth.eks.token
  }
}

module "argocd" {
  source = "./modules/argocd"

  argocd_server_insecure  = var.argocd_server_insecure
  cluster_name            = module.eks.cluster_name
  region                  = var.region
  vpc_id                  = module.vpc.vpc_id
  alb_controller_role_arn = module.eks.alb_controller_role_arn
  eso_irsa_role_arn       = module.secrets.eso_irsa_role_arn
  data_kms_key_arn        = module.security.data_kms_key_arn

  providers = {
    kubernetes = kubernetes.eks
    helm       = helm.eks
  }

  depends_on = [module.eks, module.secrets, aws_eks_access_policy_association.terraform_admin]
}

# -----------------------------------------------------------------------------
# 10. AIOps / SecOps Assistant (Scoped Lambda + Bedrock IAM Role)
# -----------------------------------------------------------------------------
module "aiops" {
  source = "./modules/aiops"

  name_prefix              = var.name_prefix
  region                   = var.region
  cluster_name             = module.eks.cluster_name
  cluster_arn              = module.eks.cluster_arn
  logs_audit_kms_key_arn   = module.security.logs_audit_kms_key_arn
  cloudtrail_log_group_arn = module.security.cloudtrail_log_group_arn
  eks_log_group_arn        = module.eks.cluster_log_group_arn
  guardduty_detector_id    = coalesce(module.security.guardduty_detector_id, "")
  lambda_zip_path          = "${path.module}/../aiops-assistant/lambda/aiops-tools.zip"
  log_retention_days       = var.log_retention_days
}
