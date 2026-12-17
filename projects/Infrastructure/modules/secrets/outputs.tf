output "secret_arn" {
  value = aws_secretsmanager_secret.boutique.arn
}

output "secret_name" {
  value = aws_secretsmanager_secret.boutique.name
}

output "eso_irsa_role_arn" {
  value = aws_iam_role.eso.arn
}
