#!/usr/bin/env bash
# =============================================================================
# AIOps + SecOps Assistant (Kira) — Bedrock Agent Deployment Script
#
# Prerequisites (created automatically by Terraform in projects/Infrastructure):
#   - Lambda function: flowstack-aiops-tools
#   - IAM role:        flowstack-bedrock-agent-role
#
# Usage:
#   chmod +x deploy.sh
#   ./deploy.sh
# =============================================================================

set -euo pipefail

REGION="${AWS_REGION:-us-east-1}"
NAME_PREFIX="${NAME_PREFIX:-flowstack}"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AGENT_ROLE_NAME="${NAME_PREFIX}-bedrock-agent-role"
FUNC="${NAME_PREFIX}-aiops-tools"
AGENT_NAME="aiops-assistant"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "============================================="
echo " AIOps + SecOps — Bedrock Agent Deployment"
echo " Account : $ACCOUNT_ID"
echo " Region  : $REGION"
echo "============================================="
echo ""

echo "[0/2] Pre-flight checks..."

if ! aws lambda get-function --function-name "$FUNC" --region "$REGION" &>/dev/null; then
  echo "  ✗ Lambda '$FUNC' not found in $REGION. Run 'terraform apply' in projects/Infrastructure first."
  exit 1
fi
echo "  ✓ Lambda: $FUNC"

if ! aws iam get-role --role-name "$AGENT_ROLE_NAME" &>/dev/null; then
  echo "  ✗ IAM role '$AGENT_ROLE_NAME' not found. Run 'terraform apply' in projects/Infrastructure first."
  exit 1
fi

AGENT_ROLE_ARN="arn:aws:iam::${ACCOUNT_ID}:role/${AGENT_ROLE_NAME}"
echo "  ✓ IAM role: $AGENT_ROLE_NAME"

echo ""
echo "[1/2] Creating/locating Bedrock Agent: $AGENT_NAME..."

AGENT_INSTRUCTION="You are Kira, a senior Site Reliability and Cloud Security Engineer managing production workloads on AWS EKS, RDS, and WAF.

You are calm, methodical, and data-driven. Never guess — always query evidence first.

You have 5 tools:
- fetch_logs (CloudWatch Logs for EKS pods, control plane, CloudTrail, and WAF)
- fetch_metrics (Prometheus performance metrics)
- fetch_service_health (EKS cluster, node groups, deployments, and pod restarts)
- fetch_security_findings (Amazon GuardDuty & AWS Security Hub HIGH/CRITICAL findings)
- fetch_cloudtrail_events (AWS CloudTrail management API audit history)

When investigating an availability or security incident:
1. Understand the symptom or alert.
2. Check both workload health (logs, metrics, EKS health) and security telemetry (GuardDuty, Security Hub, CloudTrail).
3. Correlate timestamps, IAM principals, pods, and error logs.
4. Provide root cause, cited evidence, immediate containment/fix, and prevention steps."

EXISTING_AGENT_ID=$(aws bedrock-agent list-agents \
  --region "$REGION" \
  --query "agentSummaries[?agentName=='$AGENT_NAME'].agentId | [0]" \
  --output text 2>/dev/null)

if [ -n "$EXISTING_AGENT_ID" ] && [ "$EXISTING_AGENT_ID" != "None" ]; then
  AGENT_ID="$EXISTING_AGENT_ID"
  echo "  ✓ Agent already exists: $AGENT_ID"
else
  AGENT_ID=$(aws bedrock-agent create-agent \
    --agent-name "$AGENT_NAME" \
    --agent-resource-role-arn "$AGENT_ROLE_ARN" \
    --foundation-model "qwen.qwen3-32b-v1:0" \
    --instruction "$AGENT_INSTRUCTION" \
    --region "$REGION" \
    --query 'agent.agentId' --output text)
  echo "  ✓ Agent created: $AGENT_ID"
  echo "  Waiting 5s for agent to initialise..."
  sleep 5
fi

echo ""
echo "[2/2] Attaching action groups and preparing agent..."

python3 - <<PYEOF
import boto3, sys

region = "$REGION"
agent_id = "$AGENT_ID"
account_id = "$ACCOUNT_ID"
script_dir = "$SCRIPT_DIR"
func_name = "$FUNC"

client = boto3.client("bedrock-agent", region_name=region)

action_groups = [
    {
        "name": "fetch_logs",
        "schema": "fetch_logs.json",
        "desc": "Search CloudWatch Logs for application, EKS, WAF, or CloudTrail errors",
    },
    {
        "name": "fetch_metrics",
        "schema": "fetch_metrics.json",
        "desc": "Retrieve Prometheus performance metrics (CPU, memory, restarts, replicas)",
    },
    {
        "name": "fetch_service_health",
        "schema": "fetch_health.json",
        "desc": "Check live health status of EKS cluster, node groups, and crashing pods",
    },
    {
        "name": "fetch_security_findings",
        "schema": "fetch_security_findings.json",
        "desc": "Fetch active GuardDuty and Security Hub security findings",
    },
    {
        "name": "fetch_cloudtrail_events",
        "schema": "fetch_cloudtrail_events.json",
        "desc": "Inspect recent AWS CloudTrail management events for auditing",
    },
]

existing = client.list_agent_action_groups(agentId=agent_id, agentVersion="DRAFT")
existing_names = [ag["actionGroupName"] for ag in existing.get("actionGroupSummaries", [])]

for ag in action_groups:
    if ag["name"] in existing_names:
        print(f"  ✓ {ag['name']} (already exists)")
        continue
    with open(f"{script_dir}/schemas/{ag['schema']}") as f:
        schema_content = f.read()
    func_arn = f"arn:aws:lambda:{region}:{account_id}:function:{func_name}"
    try:
        client.create_agent_action_group(
            agentId=agent_id,
            agentVersion="DRAFT",
            actionGroupName=ag["name"],
            description=ag["desc"],
            actionGroupExecutor={"lambda": func_arn},
            apiSchema={"payload": schema_content},
        )
        print(f"  ✓ {ag['name']}")
    except Exception as e:
        print(f"  ✗ {ag['name']}: {e}", file=sys.stderr)
        sys.exit(1)
PYEOF

echo ""
echo "  Preparing agent..."
aws bedrock-agent prepare-agent \
  --agent-id "$AGENT_ID" \
  --region "$REGION" \
  --query 'agentStatus' --output text

echo ""
echo "Done! Agent ID: $AGENT_ID (Alias: TSTALIASID)"
