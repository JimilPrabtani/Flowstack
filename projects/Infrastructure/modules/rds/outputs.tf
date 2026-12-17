output "endpoint_address" {
  value = aws_db_instance.postgres.address
}

output "endpoint_port" {
  value = aws_db_instance.postgres.port
}

output "db_instance_arn" {
  value = aws_db_instance.postgres.arn
}

output "rds_security_group_id" {
  value = aws_security_group.rds.id
}
