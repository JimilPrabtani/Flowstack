output "cluster_name" {
  value = module.eks.cluster_name
}

output "cluster_endpoint" {
  value = module.eks.cluster_endpoint
}

output "ecr_urls" {
  value = module.ecr.repository_urls
}

output "vpc_id" {
  value = module.vpc.vpc_id
}

output "public_subnet_ids" {
  description = "Public subnets — ALB load balancers and NAT only"
  value       = module.vpc.public_subnet_ids
}

output "private_subnet_ids" {
  description = "Private subnets — worker nodes and RDS have no public IPs"
  value       = module.vpc.private_subnet_ids
}

output "node_security_group_id" {
  value = module.eks.node_security_group_id
}

output "oidc_provider_arn" {
  description = "OIDC provider ARN for IRSA roles"
  value       = module.eks.oidc_provider_arn
}

output "secrets_kms_key_arn" {
  description = "KMS key encrypting Kubernetes Secrets at rest"
  value       = module.eks.secrets_kms_key_arn
}

output "rds_endpoint" {
  description = "Private RDS PostgreSQL endpoint address"
  value       = module.rds.endpoint_address
}

output "secrets_manager_secret_name" {
  description = "AWS Secrets Manager secret synced by External Secrets Operator"
  value       = module.secrets.secret_name
}

output "waf_acl_arn" {
  description = "WAFv2 WebACL ARN to put into gitops/ingress.yml"
  value       = module.edge.waf_acl_arn
}

output "acm_certificate_arn" {
  description = "ACM TLS certificate ARN to put into gitops/ingress.yml"
  value       = module.edge.acm_certificate_arn
}

output "acm_dns_validation_records" {
  description = "DNS CNAME records needed to validate the ACM certificate (if not using Route 53)"
  value       = module.edge.acm_dns_validation_records
}

output "security_alerts_sns_topic_arn" {
  description = "SNS topic receiving GuardDuty, Security Hub, Inspector, Config, and CloudTrail alarms"
  value       = module.security.security_alerts_topic_arn
}

output "guardduty_detector_id" {
  value = module.security.guardduty_detector_id
}

output "aiops_lambda_name" {
  value = module.aiops.lambda_function_name
}

output "aiops_bedrock_agent_role_arn" {
  value = module.aiops.bedrock_agent_role_arn
}

output "api_endpoint_access" {
  description = "Reminder of who can reach the Kubernetes API"
  value = {
    public_enabled = var.endpoint_public_access
    allowed_cidrs  = var.public_access_cidrs
  }
}
