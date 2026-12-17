variable "argocd_server_insecure" {
  description = <<-EOT
    Run the ArgoCD API server with TLS disabled.
    Keep false so credentials and session tokens are always encrypted.
  EOT
  type        = bool
  default     = false
}

variable "cluster_name" {
  type = string
}

variable "region" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "alb_controller_role_arn" {
  type = string
}

variable "eso_irsa_role_arn" {
  type = string
}

variable "data_kms_key_arn" {
  type = string
}
