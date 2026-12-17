# Incident Response Playbooks — Flowstack

This guide defines step-by-step response actions when AWS security alerts fire (via Amazon GuardDuty, AWS Security Hub, CloudTrail alarms, Amazon Inspector, or AWS WAF).

---

## 1. Alert Routing Flow

```
GuardDuty / Security Hub / Inspector / Config / CloudTrail Alarms
                         │
                         ▼
               Amazon EventBridge / CloudWatch
                         │
                         ▼
           SNS Topic (flowstack-security-alerts)
                         │
            ┌────────────┴────────────┐
            ▼                         ▼
   Security Email Alert      Kira (AIOps + SecOps Agent)
```

---

## 2. Playbook A — Suspected Pod Compromise or Container Escape

**Triggers:** GuardDuty `Execution:Runtime/*`, `PrivilegeEscalation:Runtime/*`, or `Kubernetes:Execution/*`.

1. **Contain immediately (keep people away from data, isolate blast radius):**
   - Identify the affected pod and node from the GuardDuty finding.
   - Cordon the node so no new pods land on it:
     ```bash
     kubectl cordon <NODE_NAME>
     ```
   - Apply a temporary deny-all label or delete the compromised pod only **after** capturing logs/evidence.
2. **Collect evidence:**
   - Ask **Kira** (`projects/aiops-assistant`) to correlate `fetch_security_findings`, `fetch_cloudtrail_events`, and `fetch_logs`.
   - Snapshot any attached EBS volume before terminating the node (`aws ec2 create-snapshot`).
   - Export pod logs from CloudWatch Logs (`/eks/boutique/pods`).
3. **Eradicate & recover:**
   - Rotate `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `db_password` in `terraform.tfvars` and run `terraform apply` (External Secrets Operator automatically updates `boutique-secrets`).
   - Terminate the tainted EC2 worker node (`aws ec2 terminate-instances`); the EKS Auto Scaling Group replaces it cleanly.

---

## 3. Playbook B — Unauthorized AWS API Calls or Credential Leak

**Triggers:** CloudWatch alarm `flowstack-root_usage`, `flowstack-iam_policy_changes`, `flowstack-cloudtrail_changes`, or `flowstack-unauthorized_api_calls`.

1. **Contain:**
   - Revoke active temporary sessions on the suspected IAM role by attaching an inline `DenyAllBeforeDate` policy (`aws:TokenIssueTime`).
   - If a GitHub Actions OIDC workflow was abused, disable the workflow or tighten the trust policy `sub` claim in IAM.
2. **Investigate:**
   - Use **Amazon Detective** or `fetch_cloudtrail_events` in Kira to inspect `sourceIPAddress`, `userAgent`, and every API action performed.
3. **Recover:**
   - Revert unauthorized IAM/KMS/SG changes via `terraform apply` and verify compliance in **AWS Config** and **Security Hub**.

---

## 4. Playbook C — Storefront Flood or SQL Injection Attempt

**Triggers:** AWS WAFv2 `RateLimitPerIP` or `AWSManagedRulesSQLiRuleSet` blocks in `aws-waf-logs-flowstack-storefront`.

1. **Inspect WAF logs in CloudWatch Logs Insights:**
   ```sql
   fields @timestamp, httpRequest.clientIp, httpRequest.uri, action, terminatingRuleId
   | filter action = "BLOCK"
   | stats count() as blocks by httpRequest.clientIp, terminatingRuleId
   | sort blocks desc
   | limit 20
   ```
2. **Tighten if needed:** Lower `waf_rate_limit` in `terraform.tfvars` and run `terraform apply`, or add IP-set blocks in `projects/Infrastructure/modules/edge/main.tf`.

---

## 5. Testing Detection End-to-End (Security GameDay)

Run GuardDuty sample findings in a non-live environment to confirm EventBridge -> SNS -> Email delivery works:

```bash
DETECTOR_ID=$(terraform -chdir=projects/Infrastructure output -raw guardduty_detector_id)
aws guardduty create-sample-findings \
  --detector-id "$DETECTOR_ID" \
  --finding-types "UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration.InsideAWS" "Execution:Kubernetes/ExecInPod"
```

Confirm you receive the SNS email notification and that Kira returns the findings via `fetch_security_findings`.
