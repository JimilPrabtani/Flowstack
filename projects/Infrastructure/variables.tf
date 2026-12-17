variable "region" {
  description = "AWS region to deploy into"
  type        = string
}

variable "environment" {
  description = "Environment tag (e.g. prod, staging, dev)"
  type        = string
  default     = "prod"
}

variable "name_prefix" {
  description = "Short prefix for AWS security, RDS, Secrets Manager, and WAF resources"
  type        = string
  default     = "flowstack"
}

variable "vpc_name" {
  description = "VPC name"
  type        = string
}

variable "vpc_cidr" {
  description = "VPC CIDR Value"
  type        = string
}

variable "subnets" {
  description = "PUBLIC subnets — internet-facing ALB load balancers and NAT gateways"
  type = list(object({
    name              = string
    cidr_block        = string
    availability_zone = string
  }))
}

variable "private_subnets" {
  description = "PRIVATE subnets — where EKS worker nodes and RDS PostgreSQL run (no public IPs)"
  type = list(object({
    name              = string
    cidr_block        = string
    availability_zone = string
  }))
}

variable "cluster_name" {
  description = "The name of the Kubernetes Cluster"
  type        = string
}

variable "node_group_name" {
  type        = string
  description = "EKS node group name"
}

variable "instance_types" {
  type        = list(string)
  description = "Instance types for worker nodes"
}

variable "capacity_type" {
  type        = string
  description = "ON_DEMAND or SPOT"
  default     = "ON_DEMAND"
}

variable "desired_size" {
  type        = number
  description = "Desired number of worker nodes"
}

variable "min_size" {
  type        = number
  description = "Minimum number of worker nodes"
}

variable "max_size" {
  type        = number
  description = "Maximum number of worker nodes"
}

variable "disk_size" {
  type = number
}

variable "repositories" {
  type = list(string)
}

# -----------------------------------------------------------------------------
# Security & Identity
# -----------------------------------------------------------------------------
variable "public_access_cidrs" {
  description = <<-EOT
    CIDRs allowed to reach the EKS public API endpoint.
    Find your IP with: curl -s https://checkip.amazonaws.com
    Terraform rejects 0.0.0.0/0 and empty lists.
  EOT
  type        = list(string)

  validation {
    condition     = length(var.public_access_cidrs) > 0 && !contains(var.public_access_cidrs, "0.0.0.0/0")
    error_message = "Set public_access_cidrs to your admin IP/32 (never empty or 0.0.0.0/0)."
  }
}

variable "endpoint_public_access" {
  description = "Expose the Kubernetes API publicly (restricted by public_access_cidrs)"
  type        = bool
  default     = true
}

variable "enable_secrets_encryption" {
  description = "Envelope-encrypt Kubernetes Secrets in etcd with a customer-managed KMS key"
  type        = bool
  default     = true
}

variable "readonly_auditor_role_arns" {
  description = "Optional list of IAM/SSO role ARNs granted read-only Kubernetes view permissions on EKS"
  type        = list(string)
  default     = []
}

variable "enable_nat_gateway" {
  description = "NAT gateway for private subnets"
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "One NAT for all AZs (cheaper) vs one per AZ (resilient)"
  type        = bool
  default     = false
}

variable "enable_flow_logs" {
  description = "Record VPC flow logs to CloudWatch"
  type        = bool
  default     = true
}

variable "enable_vpc_endpoints" {
  description = "Provision S3 Gateway and AWS Interface VPC Endpoints"
  type        = bool
  default     = true
}

variable "enable_dns_security" {
  description = "Enable Route 53 Resolver DNS Query Logging and DNS Firewall"
  type        = bool
  default     = true
}

variable "argocd_server_insecure" {
  description = "Run ArgoCD without TLS (keep false)"
  type        = bool
  default     = false
}

# -----------------------------------------------------------------------------
# AWS Security Monitoring & Detection Services (all enabled by default)
# -----------------------------------------------------------------------------
variable "security_alert_email" {
  description = "Email address to receive SNS security alerts (leave empty to skip)"
  type        = string
  default     = ""
}

variable "log_retention_days" {
  description = "Retention in days for security, VPC, EKS, RDS, and WAF CloudWatch logs"
  type        = number
  default     = 365
}

variable "enable_guardduty" {
  type    = bool
  default = true
}

variable "enable_guardduty_eks_runtime" {
  type    = bool
  default = true
}

variable "enable_security_hub" {
  type    = bool
  default = true
}

variable "enable_aws_config" {
  type    = bool
  default = true
}

variable "enable_inspector" {
  type    = bool
  default = true
}

variable "enable_detective" {
  type    = bool
  default = true
}

variable "enable_access_analyzer" {
  type    = bool
  default = true
}

variable "enable_aws_backup" {
  type    = bool
  default = true
}

# -----------------------------------------------------------------------------
# Amazon RDS PostgreSQL & AWS Secrets Manager (user-supplied credentials)
# -----------------------------------------------------------------------------
variable "db_name" {
  type    = string
  default = "postgres"
}

variable "db_username" {
  description = "PostgreSQL admin username (set in terraform.tfvars — never commit)"
  type        = string
  sensitive   = true

  validation {
    condition     = length(trimspace(var.db_username)) >= 3
    error_message = "db_username must be set (at least 3 characters) in terraform.tfvars."
  }
}

variable "db_password" {
  description = "PostgreSQL admin password (min 16 chars, set in terraform.tfvars — never commit)"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.db_password) >= 16 && !can(regex("CHANGE_ME|REPLACE_WITH", var.db_password))
    error_message = "db_password must be at least 16 characters and not a placeholder."
  }
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "db_allocated_storage" {
  type    = number
  default = 20
}

variable "db_multi_az" {
  type    = bool
  default = true
}

variable "db_deletion_protection" {
  type    = bool
  default = true
}

variable "jwt_access_secret" {
  description = "JWT access signing secret (min 32 chars, set in terraform.tfvars — never commit)"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.jwt_access_secret) >= 32 && !can(regex("CHANGE_ME|REPLACE_WITH", var.jwt_access_secret))
    error_message = "jwt_access_secret must be at least 32 characters and not a placeholder."
  }
}

variable "jwt_refresh_secret" {
  description = "JWT refresh signing secret (min 32 chars, different from access secret)"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.jwt_refresh_secret) >= 32 && !can(regex("CHANGE_ME|REPLACE_WITH", var.jwt_refresh_secret))
    error_message = "jwt_refresh_secret must be at least 32 characters and not a placeholder."
  }
}

# -----------------------------------------------------------------------------
# Public Storefront Edge (ALB + ACM TLS + AWS WAFv2)
# -----------------------------------------------------------------------------
variable "domain_name" {
  description = "Public storefront domain name (e.g. shop.example.com). Leave empty if you do not have a domain yet."
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "Optional pre-existing ACM certificate ARN for HTTPS on the storefront ALB"
  type        = string
  default     = ""
}

variable "route53_zone_id" {
  description = "Optional Route 53 Hosted Zone ID for automatic ACM validation"
  type        = string
  default     = ""
}

variable "waf_rate_limit" {
  description = "Max requests per 5 minutes from a single IP before WAF rate-limits"
  type        = number
  default     = 2000
}
