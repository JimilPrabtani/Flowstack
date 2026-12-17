output "vpc_id" {
  value = aws_vpc.vpc.id
}

output "vpc_cidr_block" {
  value = aws_vpc.vpc.cidr_block
}

output "public_subnet_ids" {
  description = "Public subnets — internet-facing ALB load balancers and NAT gateways only"
  value       = aws_subnet.public[*].id
}

output "private_subnet_ids" {
  description = "Private subnets — where EKS worker nodes and RDS live"
  value       = aws_subnet.private[*].id
}

output "all_subnet_ids" {
  value = concat(aws_subnet.public[*].id, aws_subnet.private[*].id)
}

output "flow_log_group_name" {
  value = var.enable_flow_logs ? aws_cloudwatch_log_group.flow_logs[0].name : null
}

output "dns_log_group_name" {
  value = var.enable_dns_security ? aws_cloudwatch_log_group.dns_logs[0].name : null
}
