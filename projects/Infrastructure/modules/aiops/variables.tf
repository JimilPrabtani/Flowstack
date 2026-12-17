variable "name_prefix" {
  type = string
}

variable "region" {
  type = string
}

variable "cluster_name" {
  type = string
}

variable "cluster_arn" {
  type = string
}

variable "logs_audit_kms_key_arn" {
  type = string
}

variable "cloudtrail_log_group_arn" {
  type = string
}

variable "eks_log_group_arn" {
  type = string
}

variable "vpc_flow_log_group_name" {
  type    = string
  default = ""
}

variable "guardduty_detector_id" {
  type    = string
  default = ""
}

variable "lambda_zip_path" {
  type = string
}

variable "log_retention_days" {
  type    = number
  default = 365
}
