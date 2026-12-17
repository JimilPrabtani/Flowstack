output "lambda_function_name" {
  value = aws_lambda_function.aiops_tools.function_name
}

output "lambda_function_arn" {
  value = aws_lambda_function.aiops_tools.arn
}

output "bedrock_agent_role_arn" {
  value = aws_iam_role.bedrock_agent.arn
}
