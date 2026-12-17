output "waf_acl_arn" {
  description = "Attach this ARN to gitops/ingress.yml via alb.ingress.kubernetes.io/wafv2-acl-arn"
  value       = aws_wafv2_web_acl.storefront.arn
}

output "waf_log_group_name" {
  value = aws_cloudwatch_log_group.waf.name
}

output "acm_certificate_arn" {
  description = "Attach this ARN to gitops/ingress.yml via alb.ingress.kubernetes.io/certificate-arn"
  value       = var.acm_certificate_arn != "" ? var.acm_certificate_arn : (var.domain_name != "" ? aws_acm_certificate.storefront[0].arn : null)
}

output "acm_dns_validation_records" {
  description = "If not using Route 53, add these CNAME records at your DNS provider to validate the ACM TLS certificate"
  value       = var.domain_name != "" && var.acm_certificate_arn == "" ? aws_acm_certificate.storefront[0].domain_validation_options : []
}
