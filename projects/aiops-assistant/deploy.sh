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
MODEL_ID="${BEDROCK_MODEL_ID:-qwen.qwen3-32b-v1:0}"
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
- fetch_metrics (CloudWatch performance metrics and EKS Container Insights)
- fetch_service_health (EKS cluster, node groups, and namespace running pod count)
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
  aws bedrock-agent update-agent \
    --agent-id "$AGENT_ID" --agent-name "$AGENT_NAME" \
    --agent-resource-role-arn "$AGENT_ROLE_ARN" --foundation-model "$MODEL_ID" \
    --instruction "$AGENT_INSTRUCTION" --region "$REGION" >/dev/null
else
  AGENT_ID=$(aws bedrock-agent create-agent \
    --agent-name "$AGENT_NAME" \
    --agent-resource-role-arn "$AGENT_ROLE_ARN" \
    --foundation-model "$MODEL_ID" \
    --instruction "$AGENT_INSTRUCTION" \
    --region "$REGION" \
    --query 'agent.agentId' --output text)
  echo "  ✓ Agent created: $AGENT_ID"
fi

echo ""
echo "[2/2] Attaching action groups and preparing agent..."

wait_for_status() {
  local expected="$1" status
  for ((attempt=0; attempt<30; attempt++)); do
    status=$(aws bedrock-agent get-agent --agent-id "$AGENT_ID" --region "$REGION" --query agent.agentStatus --output text)
    case "$status" in
      "$expected") return 0 ;;
      FAILED|DELETING) echo "Agent entered $status. Check aws bedrock-agent get-agent for details." >&2; return 1 ;;
    esac
    sleep 5
  done
  echo "Agent timed out waiting for $expected; last status was $status." >&2
  return 1
}

wait_for_status NOT_PREPARED
python3 - "$REGION" "$AGENT_ID" "$ACCOUNT_ID" "$SCRIPT_DIR" "$FUNC" <<'PYEOF'
import boto3
import sys
from pathlib import Path

region, agent_id, account_id, script_dir, func_name = sys.argv[1:]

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
        "desc": "Retrieve CloudWatch and Container Insights metrics",
    },
    {
        "name": "fetch_service_health",
        "schema": "fetch_health.json",
        "desc": "Check EKS cluster health, node groups, and namespace running pod telemetry",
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

groups = client.get_paginator("list_agent_action_groups").paginate(agentId=agent_id, agentVersion="DRAFT")
existing = {group["actionGroupName"]: group["actionGroupId"]
            for page in groups for group in page["actionGroupSummaries"]}
func_arn = f"arn:aws:lambda:{region}:{account_id}:function:{func_name}"

for group in action_groups:
    name = group["name"]
    config = {
        "agentId": agent_id,
        "agentVersion": "DRAFT",
        "actionGroupName": name,
        "description": group["desc"],
        "actionGroupState": "ENABLED",
        "actionGroupExecutor": {"lambda": func_arn},
        "apiSchema": {"payload": (Path(script_dir) / "schemas" / group["schema"]).read_text(encoding="utf-8")},
    }
    if name in existing:
        client.update_agent_action_group(actionGroupId=existing[name], **config)
    else:
        client.create_agent_action_group(**config)
    print(f"  Ready: {name}")
PYEOF

echo ""
echo "  Preparing agent..."
aws bedrock-agent prepare-agent \
  --agent-id "$AGENT_ID" \
  --region "$REGION" \
  --query 'agentStatus' --output text
wait_for_status PREPARED

echo ""
echo "Done! Agent ID: $AGENT_ID (Alias: TSTALIASID)"
