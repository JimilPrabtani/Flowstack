# AIOps Assistant — Kira

Kira is a read-only Bedrock assistant for investigating AWS workload and security incidents. It checks CloudWatch logs and metrics, EKS cluster health, GuardDuty and Security Hub findings, and CloudTrail events.

---

## Architecture

```
Streamlit UI (app.py)
      │
      ▼
Bedrock Agent (Kira)
      │
      ├── fetch_logs              → CloudWatch Logs
      ├── fetch_metrics           → CloudWatch and Container Insights
      ├── fetch_service_health    → EKS and namespace pod telemetry
      ├── fetch_security_findings → GuardDuty and Security Hub
      └── fetch_cloudtrail_events → CloudTrail
```

## Prerequisites

- Deploy the infrastructure in [the root AWS runbook](../../README.md). Terraform creates the Lambda and its IAM role, plus the Bedrock execution role.
- Enable access to the default Bedrock model or set `BEDROCK_MODEL_ID` to an available model or inference profile.
- Use an AWS CLI profile with permission to deploy the agent and invoke its test alias.
- Use Python 3.10+ and install the dependencies with `python -m pip install -r requirements.txt`.

Kira uses AWS API calls for telemetry. Prometheus stays on its private Kubernetes service and serves Grafana.

## Deploy the Bedrock agent

Run the deploy script. It will:
- Verify the Lambda functions and IAM role exist
- Create or update `aiops-assistant` with the Kira system prompt.
- Create or update all five action groups with their OpenAPI schemas.
- Wait for the agent to be prepared.

```bash
chmod +x deploy.sh
./deploy.sh
```

At the end, the script prints your **Agent ID** — keep it for the next step.

---

## Generate sample data (optional)

Populate CloudWatch Logs with realistic error scenarios to test Kira:

```bash
python3 scripts/generate_sample_data.py --region us-east-1
```

This writes synthetic incident logs to `/app/production`. The deployed Lambda role reads the Flowstack infrastructure log groups defined in Terraform.

---

## Run the Streamlit UI

```bash
cp .env.example .env
```

Edit `.env` and fill in your values:

```env
AWS_REGION=us-east-1
BEDROCK_AGENT_ID=<YOUR_AGENT_ID>
BEDROCK_AGENT_ALIAS_ID=TSTALIASID

# Optional — omit to use your AWS CLI profile / SSO / IAM role:
# AWS_ACCESS_KEY_ID=<YOUR_ACCESS_KEY>
# AWS_SECRET_ACCESS_KEY=<YOUR_SECRET_KEY>
# AWS_SESSION_TOKEN=<YOUR_SESSION_TOKEN>
```

Install dependencies and start the UI:

```bash
pip install -r requirements.txt
streamlit run app.py
```

Open **http://localhost:8501** in your browser.

---

## Project Structure

```
aiops-assistant/
├── app.py                  # Streamlit chat UI
├── deploy.sh               # Bedrock Agent deployment script
├── setup-iam.sh            # IAM roles and policies setup
├── requirements.txt        # Python dependencies
├── .env.example            # Environment variable template
├── lambda/
│   └── handler.py          # Five read-only tools routed by apiPath
├── schemas/
│   ├── fetch_logs.json     # OpenAPI schema for fetch_logs
│   ├── fetch_metrics.json  # OpenAPI schema for fetch_metrics
│   └── fetch_health.json   # OpenAPI schema for fetch_health
└── scripts/
    └── generate_sample_data.py  # Seed CloudWatch with test errors
```

---

## Sample Questions to Ask Kira

- Why are we seeing 503 errors in the last hour?
- Is CPU usage high across the boutique services?
- Check database connections and latency
- Is the EKS control plane active, and how many pods are running in boutique?
- What are the most frequent errors in the last 2 hours?

---

## Potential Issues

### Bedrock model access not enabled
The deploy script will fail at agent creation if model access hasn't been requested. Go to **AWS Console → Bedrock → Model access** and enable access for the model used in `deploy.sh` before running the script.

### Agent stuck in PREPARING state
After running `deploy.sh`, the agent status shows `PREPARING`. This is normal and takes 30–60 seconds. If it stays in this state, check the Bedrock console for validation errors — usually caused by a malformed OpenAPI schema or a Lambda ARN that doesn't exist.

### Streamlit shows "NOT CONFIGURED"
The app requires `BEDROCK_AGENT_ID` and `BEDROCK_AGENT_ALIAS_ID` to be set in `.env`. If you started Streamlit before populating `.env`, stop it and restart — `load_dotenv()` only reads the file at startup.

```bash
# Stop and restart
pkill -f "streamlit run app.py"
streamlit run app.py
```

### fetch_logs returns no results
The default application group is `/aws/containerinsights/<cluster>/application`. Confirm the add-on is running with `kubectl get pods -n amazon-cloudwatch` and confirm that your workloads are writing logs.

### AWS credentials not resolving in Streamlit
If `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` are left blank in `.env`, boto3 falls back to the default credential chain (`~/.aws/credentials`, environment variables, IAM role). If none of those are configured, Bedrock calls will fail with an auth error. Start Streamlit from a terminal with a valid AWS profile, SSO session, or IAM role.
