variable "vpc_name" {
  type = string
}

variable "cidr_block" {
  type = string
}

variable "availability_zones" {
  type = list(string)
}

variable "subnet_cidrs" {
  description = "CIDRs for the PUBLIC subnets (ALB load balancers and NAT only)"
  type        = list(string)
}

variable "private_subnet_cidrs" {
  description = "CIDRs for the PRIVATE subnets where EKS worker nodes and RDS run"
  type        = list(string)
}

variable "cluster_name" {
  description = "EKS cluster name for subnet tagging"
  type        = string
}

variable "region" {
  description = "AWS region for VPC endpoints"
  type        = string
}

variable "enable_nat_gateway" {
  description = <<-EOT
    Provision a NAT gateway so nodes in private subnets can reach external services.
    Disabling this saves ~$32/month but private nodes still need VPC endpoints for AWS APIs.
  EOT
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "Use one NAT gateway for all AZs (cheaper) instead of one per AZ (resilient)"
  type        = bool
  default     = false
}

variable "enable_flow_logs" {
  description = "Record VPC flow logs to CloudWatch for incident investigation"
  type        = bool
  default     = true
}

variable "enable_vpc_endpoints" {
  description = "Provision S3 Gateway and AWS service Interface VPC Endpoints to keep AWS API traffic off the public internet"
  type        = bool
  default     = true
}

variable "enable_dns_security" {
  description = "Enable Route 53 Resolver DNS Query Logging and DNS Firewall"
  type        = bool
  default     = true
}

variable "dns_firewall_managed_domain_list_id" {
  description = "Optional regional AWSManagedDomainsMalwareDomainList ID (find via `aws route53resolver list-firewall-domain-lists`). If empty, a baseline custom threat blocklist is still enforced."
  type        = string
  default     = ""
}

variable "cloudwatch_kms_key_arn" {
  description = "Customer-managed KMS key ARN used to encrypt VPC Flow Logs and DNS query logs"
  type        = string
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days (365 satisfies Checkov/CIS audit standards)"
  type        = number
  default     = 365
}
