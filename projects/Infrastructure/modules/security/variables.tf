variable "name_prefix" {
  description = "Prefix applied to security resources (e.g. flowstack)"
  type        = string
}

variable "region" {
  description = "AWS region"
  type        = string
}

variable "security_alert_email" {
  description = "Optional email address subscribed to the security alerts SNS topic (leave empty to skip email subscription)"
  type        = string
  default     = ""
}

variable "log_retention_days" {
  description = "Retention in days for CloudTrail and security CloudWatch log groups"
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
