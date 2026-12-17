# =============================================================================
# VPC — Multi-tier network with Flow Logs, VPC Endpoints, and DNS Firewall
# =============================================================================

resource "aws_vpc" "vpc" {
  cidr_block           = var.cidr_block
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = var.vpc_name
  }
}

resource "aws_internet_gateway" "igw" {
  vpc_id = aws_vpc.vpc.id

  tags = {
    Name = "${var.vpc_name}-igw"
  }
}

# -----------------------------------------------------------------------------
# Public subnets — internet-facing ALB load balancers and NAT gateways ONLY
# -----------------------------------------------------------------------------
resource "aws_subnet" "public" {
  count = length(var.subnet_cidrs)

  vpc_id            = aws_vpc.vpc.id
  cidr_block        = var.subnet_cidrs[count.index]
  availability_zone = var.availability_zones[count.index]

  # Do not auto-assign public IPs to instances launched here; ALBs allocate ENIs explicitly.
  map_public_ip_on_launch = false

  tags = {
    Name                                        = "${var.vpc_name}-public-${count.index + 1}"
    "kubernetes.io/role/elb"                    = "1"
    "kubernetes.io/cluster/${var.cluster_name}" = "shared"
  }
}

# -----------------------------------------------------------------------------
# Private subnets — EKS worker nodes and RDS PostgreSQL (no public IPs)
# -----------------------------------------------------------------------------
resource "aws_subnet" "private" {
  count = length(var.private_subnet_cidrs)

  vpc_id            = aws_vpc.vpc.id
  cidr_block        = var.private_subnet_cidrs[count.index]
  availability_zone = var.availability_zones[count.index]

  map_public_ip_on_launch = false

  tags = {
    Name                                        = "${var.vpc_name}-private-${count.index + 1}"
    "kubernetes.io/role/internal-elb"           = "1"
    "kubernetes.io/cluster/${var.cluster_name}" = "shared"
  }
}

# -----------------------------------------------------------------------------
# NAT gateway — outbound internet for private subnets
# -----------------------------------------------------------------------------
locals {
  nat_count = var.enable_nat_gateway ? (var.single_nat_gateway ? 1 : length(aws_subnet.private)) : 0

  interface_endpoints = var.enable_vpc_endpoints ? toset([
    "ecr.api",
    "ecr.dkr",
    "sts",
    "logs",
    "secretsmanager",
    "ssm",
    "ssmmessages",
    "ec2messages",
    "kms",
    "monitoring",
  ]) : toset([])
}

resource "aws_eip" "nat" {
  count  = local.nat_count
  domain = "vpc"

  tags = {
    Name = "${var.vpc_name}-nat-eip-${count.index + 1}"
  }

  depends_on = [aws_internet_gateway.igw]
}

resource "aws_nat_gateway" "nat" {
  count = local.nat_count

  allocation_id = aws_eip.nat[count.index].id
  subnet_id     = aws_subnet.public[count.index].id

  tags = {
    Name = "${var.vpc_name}-nat-${count.index + 1}"
  }

  depends_on = [aws_internet_gateway.igw]
}

# -----------------------------------------------------------------------------
# Routing
# -----------------------------------------------------------------------------
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.vpc.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.igw.id
  }

  tags = {
    Name = "${var.vpc_name}-public-rt"
  }
}

resource "aws_route_table_association" "public" {
  count = length(aws_subnet.public)

  subnet_id      = aws_subnet.public[count.index].id
  route_table_id = aws_route_table.public.id
}

resource "aws_route_table" "private" {
  count = length(aws_subnet.private)

  vpc_id = aws_vpc.vpc.id

  tags = {
    Name = "${var.vpc_name}-private-rt-${count.index + 1}"
  }
}

resource "aws_route" "private_nat" {
  count = var.enable_nat_gateway ? length(aws_route_table.private) : 0

  route_table_id         = aws_route_table.private[count.index].id
  destination_cidr_block = "0.0.0.0/0"
  nat_gateway_id         = aws_nat_gateway.nat[var.single_nat_gateway ? 0 : count.index].id
}

resource "aws_route_table_association" "private" {
  count = length(aws_subnet.private)

  subnet_id      = aws_subnet.private[count.index].id
  route_table_id = aws_route_table.private[count.index].id
}

# -----------------------------------------------------------------------------
# VPC Endpoints — keep AWS API, ECR, Secrets Manager, and SSM traffic inside AWS
# -----------------------------------------------------------------------------
resource "aws_vpc_endpoint" "s3" {
  count = var.enable_vpc_endpoints ? 1 : 0

  vpc_id            = aws_vpc.vpc.id
  service_name      = "com.amazonaws.${var.region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = concat([aws_route_table.public.id], aws_route_table.private[*].id)

  tags = {
    Name = "${var.vpc_name}-s3-endpoint"
  }
}

resource "aws_security_group" "vpc_endpoints" {
  count = var.enable_vpc_endpoints ? 1 : 0

  name        = "${var.vpc_name}-vpce-sg"
  description = "Allow HTTPS from inside the VPC to AWS Interface VPC Endpoints"
  vpc_id      = aws_vpc.vpc.id

  ingress {
    description = "HTTPS from VPC CIDR"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = [var.cidr_block]
  }

  tags = {
    Name = "${var.vpc_name}-vpce-sg"
  }
}

resource "aws_vpc_endpoint" "interface" {
  for_each = local.interface_endpoints

  vpc_id              = aws_vpc.vpc.id
  service_name        = "com.amazonaws.${var.region}.${each.value}"
  vpc_endpoint_type   = "Interface"
  subnet_ids          = aws_subnet.private[*].id
  security_group_ids  = [aws_security_group.vpc_endpoints[0].id]
  private_dns_enabled = true

  tags = {
    Name = "${var.vpc_name}-${replace(each.value, ".", "-")}-endpoint"
  }
}

# -----------------------------------------------------------------------------
# VPC Flow Logs (KMS encrypted)
# -----------------------------------------------------------------------------
resource "aws_cloudwatch_log_group" "flow_logs" {
  count = var.enable_flow_logs ? 1 : 0

  name              = "/aws/vpc/${var.vpc_name}/flow-logs"
  retention_in_days = var.log_retention_days
  kms_key_id        = var.cloudwatch_kms_key_arn
}

data "aws_iam_policy_document" "flow_logs_assume" {
  count = var.enable_flow_logs ? 1 : 0

  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["vpc-flow-logs.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "flow_logs" {
  count = var.enable_flow_logs ? 1 : 0

  name               = "${var.vpc_name}-flow-logs-role"
  assume_role_policy = data.aws_iam_policy_document.flow_logs_assume[0].json
}

data "aws_iam_policy_document" "flow_logs" {
  count = var.enable_flow_logs ? 1 : 0

  statement {
    actions = [
      "logs:CreateLogStream",
      "logs:PutLogEvents",
      "logs:DescribeLogGroups",
      "logs:DescribeLogStreams",
    ]
    resources = ["${aws_cloudwatch_log_group.flow_logs[0].arn}:*"]
  }
}

resource "aws_iam_role_policy" "flow_logs" {
  count = var.enable_flow_logs ? 1 : 0

  name   = "${var.vpc_name}-flow-logs-policy"
  role   = aws_iam_role.flow_logs[0].id
  policy = data.aws_iam_policy_document.flow_logs[0].json
}

resource "aws_flow_log" "vpc" {
  count = var.enable_flow_logs ? 1 : 0

  iam_role_arn    = aws_iam_role.flow_logs[0].arn
  log_destination = aws_cloudwatch_log_group.flow_logs[0].arn
  traffic_type    = "ALL"
  vpc_id          = aws_vpc.vpc.id
}

# -----------------------------------------------------------------------------
# Route 53 Resolver DNS Query Logging & DNS Firewall
# -----------------------------------------------------------------------------
resource "aws_cloudwatch_log_group" "dns_logs" {
  count = var.enable_dns_security ? 1 : 0

  name              = "/aws/vpc/${var.vpc_name}/dns-query-logs"
  retention_in_days = var.log_retention_days
  kms_key_id        = var.cloudwatch_kms_key_arn
}

resource "aws_route53_resolver_query_log_config" "dns" {
  count = var.enable_dns_security ? 1 : 0

  name            = "${var.vpc_name}-dns-query-logs"
  destination_arn = aws_cloudwatch_log_group.dns_logs[0].arn
}

resource "aws_route53_resolver_query_log_config_association" "dns" {
  count = var.enable_dns_security ? 1 : 0

  resolver_query_log_config_id = aws_route53_resolver_query_log_config.dns[0].id
  resource_id                  = aws_vpc.vpc.id
}

resource "aws_route53_resolver_firewall_domain_list" "custom_blocklist" {
  count = var.enable_dns_security ? 1 : 0

  name = "${var.vpc_name}-custom-blocklist"
  domains = [
    "pool.minexmr.com.",
    "xmr.pool.minergate.com.",
    "coinhive.com.",
  ]
}

resource "aws_route53_resolver_firewall_rule_group" "dns" {
  count = var.enable_dns_security ? 1 : 0

  name = "${var.vpc_name}-dns-firewall"
}

resource "aws_route53_resolver_firewall_rule" "block_custom" {
  count = var.enable_dns_security ? 1 : 0

  name                    = "block-custom-threat-domains"
  action                  = "BLOCK"
  block_response          = "NODATA"
  firewall_domain_list_id = aws_route53_resolver_firewall_domain_list.custom_blocklist[0].id
  firewall_rule_group_id  = aws_route53_resolver_firewall_rule_group.dns[0].id
  priority                = 100
}

resource "aws_route53_resolver_firewall_rule" "block_managed" {
  count = var.enable_dns_security && var.dns_firewall_managed_domain_list_id != "" ? 1 : 0

  name                    = "block-aws-managed-domains"
  action                  = "BLOCK"
  block_response          = "NODATA"
  firewall_domain_list_id = var.dns_firewall_managed_domain_list_id
  firewall_rule_group_id  = aws_route53_resolver_firewall_rule_group.dns[0].id
  priority                = 200
}

resource "aws_route53_resolver_firewall_rule_group_association" "dns" {
  count = var.enable_dns_security ? 1 : 0

  name                   = "${var.vpc_name}-dns-firewall-assoc"
  firewall_rule_group_id = aws_route53_resolver_firewall_rule_group.dns[0].id
  priority               = 101
  vpc_id                 = aws_vpc.vpc.id
}

# -----------------------------------------------------------------------------
# Default security group lockdown
# -----------------------------------------------------------------------------
resource "aws_default_security_group" "default" {
  vpc_id = aws_vpc.vpc.id

  tags = {
    Name = "${var.vpc_name}-default-DO-NOT-USE"
  }
}
