variable "name_prefix" {
  type = string
}

variable "logs_audit_kms_key_arn" {
  type = string
}

variable "log_retention_days" {
  type    = number
  default = 365
}

variable "domain_name" {
  description = "Public storefront domain name (e.g. shop.example.com). Leave empty until you have a domain to request an ACM TLS certificate."
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "Optional existing ACM certificate ARN if you already issued one outside Terraform."
  type        = string
  default     = ""
}

variable "route53_zone_id" {
  description = "Optional Route 53 Hosted Zone ID for automatic ACM DNS validation and alias records."
  type        = string
  default     = ""
}

variable "waf_rate_limit" {
  description = "Maximum requests allowed per 5-minute window from a single IP before WAF blocks"
  type        = number
  default     = 2000
}
