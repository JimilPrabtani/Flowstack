<p align="center">
  <h1 align="center">Flowstack — DevOps, Cloud Security &amp; AIOps Playbook</h1>
  <p align="center">
    A DevSecOps portfolio project that ships a working demo storefront locally and provides an AWS reference deployment with EKS, RDS, Secrets Manager, WAF, and a read-only Bedrock operations assistant.
    <br />
    Demo storefront: <b>Atelier</b>, a minimal clothing store template you can rebrand in <code>projects/boutique-microservices/frontend/src/config/store.ts</code>.
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Kubernetes-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white" alt="Kubernetes" />
  <img src="https://img.shields.io/badge/Terraform-7B42BC?style=for-the-badge&logo=terraform&logoColor=white" alt="Terraform" />
  <img src="https://img.shields.io/badge/AWS_EKS-FF9900?style=for-the-badge&logo=amazon-aws&logoColor=white" alt="AWS EKS" />
  <img src="https://img.shields.io/badge/Amazon_RDS-527FFF?style=for-the-badge&logo=amazon-rds&logoColor=white" alt="Amazon RDS" />
  <img src="https://img.shields.io/badge/AWS_WAF-DD344C?style=for-the-badge&logo=amazon-aws&logoColor=white" alt="AWS WAF" />
  <img src="https://img.shields.io/badge/ArgoCD-EF7B4D?style=for-the-badge&logo=argo&logoColor=white" alt="ArgoCD" />
  <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=github-actions&logoColor=white" alt="GitHub Actions" />
  <img src="https://img.shields.io/badge/Prometheus-E6522C?style=for-the-badge&logo=prometheus&logoColor=white" alt="Prometheus" />
  <img src="https://img.shields.io/badge/Grafana-F46800?style=for-the-badge&logo=grafana&logoColor=white" alt="Grafana" />
  <img src="https://img.shields.io/badge/AWS_Bedrock-232F3E?style=for-the-badge&logo=amazon-aws&logoColor=white" alt="AWS Bedrock" />
</p>

---

<p align="center">
  <a href="./diagrams/DevSecOps Project Document.png">
    <img src="./diagrams/DevSecOps Project Document.png" alt="Flowstack AWS architecture. HTTPS requests pass through AWS WAF and the load balancer to the EKS storefront, API gateway, services, and RDS. Four panels show deployment, secrets, monitoring, and Kira." width="100%" />
  </a>
</p>

---

## Try the portfolio demo

1. [Start Atelier locally](LOCAL-RUN.md), open `http://localhost:3000`, and register a demo account.
2. Pick a product, place a demo order, and open **My orders** to see the saved order and download its summary.
3. Open Prometheus at `http://localhost:9090/targets` to see the five API scrape targets. Grafana runs at `http://localhost:3007`.
4. Run `node scripts/smoke-local.mjs` from the repo root with Node.js 22+ to repeat the storefront, API, and monitoring checks used in CI.

The demo uses seeded products and records unpaid orders for demonstration. The AWS runbook covers the separate deployment to EKS, RDS, and Kira.

## 1. What This Project Includes

- **6-service storefront app** (`frontend`, `gateway`, `auth`, `product-service`, `orders`, `user-service`) built with React, Node.js/TypeScript, and PostgreSQL.
- **Public HTTPS storefront** protected by an **AWS Application Load Balancer (ALB)**, **ACM TLS certificate**, and **AWS WAF** (blocks SQL injection, common web attacks, bad IPs, and traffic floods).
- **Managed cloud database & secrets** on **Amazon RDS for PostgreSQL** (encrypted, private network, SSL required) and **AWS Secrets Manager** synced into Kubernetes automatically by **External Secrets Operator**.
- **AWS security monitoring & detection** configured in Terraform: **CloudTrail**, **GuardDuty** (including EKS Audit + Runtime Monitoring + EBS Malware Protection), **Security Hub**, **AWS Config**, **Amazon Inspector**, **Amazon Detective**, **IAM Access Analyzer**, **Route 53 DNS Firewall**, **AWS Backup**, and real-time **CloudWatch + EventBridge + SNS** alerts.
- **GitOps & CI/CD** using **GitHub Actions (OIDC — no permanent AWS keys)**, **Trivy**, **Gitleaks**, **Semgrep**, **Checkov**, **Amazon ECR**, and **ArgoCD**.
- **AIOps + SecOps assistant (Kira)** powered by **AWS Bedrock**, able to read logs, metrics, EKS health, GuardDuty/Security Hub findings, and CloudTrail events.

---

## 2. Prerequisites Checklist (Complete Before Any Deployment)

Finish these steps before running Terraform or deploying to AWS. Leave all credential and account placeholders empty in Git—only fill them inside your local `.env`, `terraform.tfvars`, and GitHub settings.

### A. Accounts & Domain

1. **AWS Account (single account):**
   - Sign in using **AWS IAM Identity Center (SSO)** or an admin IAM Role. Avoid using the AWS root account for daily work.
   - Confirm billing alerts are set up in AWS Billing so you do not get surprise charges.
2. **GitHub Account:**
   - Fork or import this repository into your own GitHub account (`https://github.com/<YOUR_GITHUB_USER>/<YOUR_REPO>`).
3. **Custom Domain Name (required to serve customers publicly over HTTPS):**
   - Buy or bring a domain (for example, `shop.yourdomain.com`) from Route 53, Cloudflare, Namecheap, or GoDaddy.
   - If using Route 53, note your **Hosted Zone ID** so Terraform can verify your HTTPS certificate automatically.

### B. Software Installed on Your Computer

- **For running locally only:**
  - [Docker Desktop](https://www.docker.com/products/docker-desktop/) (installed and running)
  - [Git](https://git-scm.com/downloads)
- **Additional tools needed for AWS cloud deployment:**
  - [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/install-cliv2.html) — log in via `aws sso login` or `aws configure` and verify with `aws sts get-caller-identity`
  - [Terraform >= 1.5](https://developer.hashicorp.com/terraform/install)
  - [kubectl](https://kubernetes.io/docs/tasks/tools/)
  - [OpenSSL](https://www.openssl.org/) (or PowerShell) to generate random passwords and JWT secrets
  - Python 3.10+ (only needed if you run the Kira Streamlit UI locally)

### C. One-Time AWS Pre-Deployment Setup

1. **Create an encrypted S3 bucket for Terraform state** (recommended so your infrastructure state is not stored unencrypted on your laptop):
   - Replace `<YOUR_TF_STATE_BUCKET>` with a globally unique bucket name, then run:
     ```bash
     aws s3api create-bucket --bucket <YOUR_TF_STATE_BUCKET> --region us-east-1
     aws s3api put-bucket-versioning --bucket <YOUR_TF_STATE_BUCKET> \
       --versioning-configuration Status=Enabled
     aws s3api put-bucket-encryption --bucket <YOUR_TF_STATE_BUCKET> \
       --server-side-encryption-configuration \
       '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
     aws s3api put-public-access-block --bucket <YOUR_TF_STATE_BUCKET> \
       --public-access-block-configuration \
       BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
     ```
   - Open `projects/Infrastructure/provider.tf`, uncomment the `backend "s3"` block, and enter `<YOUR_TF_STATE_BUCKET>` (if you create a dedicated state KMS key later, also set `kms_key_id`).
2. **Create a GitHub OIDC Role in AWS** (lets GitHub Actions push Docker images to ECR without permanent `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` secrets):
   - In AWS IAM, add an Identity Provider for `https://token.actions.githubusercontent.com` (audience: `sts.amazonaws.com`).
   - Create an IAM role trusting your GitHub repo (`repo:<YOUR_GITHUB_USER>/<YOUR_REPO>:*`) with permission to push images to ECR:
     ```json
     {
       "Version": "2012-10-17",
       "Statement": [{
         "Effect": "Allow",
         "Principal": {
           "Federated": "arn:aws:iam::<YOUR_AWS_ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com"
         },
         "Action": "sts:AssumeRoleWithWebIdentity",
         "Condition": {
           "StringEquals": {
             "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
           },
           "StringLike": {
             "token.actions.githubusercontent.com:sub": "repo:<YOUR_GITHUB_USER>/<YOUR_REPO>:*"
           }
         }
       }]
     }
     ```
   - In your GitHub repository go to **Settings → Secrets and variables → Actions → Variables** and add:
     - `AWS_ROLE_ARN` = `arn:aws:iam::<YOUR_AWS_ACCOUNT_ID>:role/<YOUR_GITHUB_CI_ROLE>`
     - `AWS_REGION` = `us-east-1`
   - Make sure no permanent `AWS_ACCESS_KEY_ID` or `AWS_SECRET_ACCESS_KEY` secrets exist in GitHub.
3. **Enable AWS Bedrock Model Access (if using Kira):**
   - In the AWS Console, open **Amazon Bedrock → Model access** in your region (`us-east-1`) and enable access for the model used in `projects/aiops-assistant/deploy.sh` (`qwen.qwen3-32b-v1:0`, or change it to your preferred model).
4. **Update your GitOps repository URL:**
   - In `gitops/argo-cd.yml`, replace `https://github.com/<YOUR_GITHUB_USER>/<YOUR_REPO>.git` with your forked repository URL.

---

## 3. Security Principles Mapped to AWS Services

Every AWS security control in this repository follows the **7 AWS Well-Architected Security Principles**:

| Security Principle | What It Means in Plain English | AWS &amp; Kubernetes Services Used Here | Where It Lives |
|---|---|---|---|
| **1. Strong Identity Foundation** | Give each person and service only the exact permissions it needs, using temporary tokens instead of static passwords. | **IAM Roles for Service Accounts (IRSA)**, **GitHub Actions OIDC**, **EKS Access Entries** (separate admin vs. read-only auditor roles), **IAM Access Analyzer** | `projects/Infrastructure/main.tf`, `modules/eks/`, `modules/secrets/`, `.github/workflows/ci.yml` |
| **2. Maintain Traceability** | Record every change and login, and send real-time alerts when something suspicious happens. | **AWS CloudTrail** (account-wide), **Amazon GuardDuty** (EKS Audit + Runtime + Malware + RDS + S3), **AWS Security Hub**, **Amazon Detective**, **VPC Flow Logs**, **Route 53 DNS Query Logs**, **CloudWatch Alarms + EventBridge + SNS**, **CloudWatch Observability Add-on** | `projects/Infrastructure/modules/security/`, `modules/vpc/`, `modules/eks/` |
| **3. Security at All Layers** | Protect the cloud account, internet edge, private network, servers, containers, and app code at every step. | **AWS WAFv2** + **ACM HTTPS**, **AWS Config** rules, **VPC Endpoints** + **DNS Firewall**, **Private Subnets**, **Amazon Inspector v2** (EC2 + ECR + Lambda), **Kubernetes NetworkPolicies** + **Pod Security Admission (`restricted`)**, **Trivy / Semgrep / Checkov / Gitleaks** | `modules/edge/`, `modules/vpc/`, `gitops/ingress.yml`, `gitops/network-policies.yml`, `gitops/namespace.yml`, `.github/workflows/` |
| **4. Automate Security Best Practices** | Define all security rules as code in Terraform and Git so nothing is configured manually or forgotten. | **Terraform modules** (`security`, `vpc`, `eks`, `rds`, `secrets`, `edge`, `aiops`), **ArgoCD auto-sync &amp; self-heal**, blocking **CI security gates** | `projects/Infrastructure/`, `.github/workflows/`, `gitops/` |
| **5. Protect Data in Transit &amp; at Rest** | Encrypt data on disk and while moving over the network, and tag sensitive resources. | **Customer-managed KMS keys** (for RDS, EBS, Secrets Manager, CloudWatch Logs, CloudTrail, ECR, EKS etcd secrets), **RDS `force_ssl=1` + RDS CA bundle**, **ALB HTTPS (`TLS 1.3`)**, **Secure cookies** | `modules/security/kms.tf`, `modules/rds/`, `modules/ecr/`, `backend/shared/db.ts`, `gitops/k8s/config.yml` |
| **6. Keep People Away From Data** | Stop engineers from storing raw secrets on laptops or logging directly into servers and databases. | **AWS Secrets Manager + External Secrets Operator** (no `.env` push scripts in cloud), **Private RDS** (no public IP), **SSM Session Manager** (no SSH keys), **Kira AIOps/SecOps read-only assistant** | `modules/secrets/`, `modules/rds/`, `gitops/external-secrets.yml`, `projects/aiops-assistant/` |
| **7. Prepare for Security Events** | Have clear steps, backups, and investigation tools ready before an attack happens. | **AWS Backup** (daily encrypted snapshots of RDS &amp; EBS), **Amazon Detective**, **Kira SecOps tools** (`fetch_security_findings`, `fetch_cloudtrail_events`), **Incident Response Playbooks** | `modules/security/config_and_backup.tf`, `projects/aiops-assistant/`, `docs/incident-response-playbooks.md` |

---

## 4. Run Locally (Docker — Free, No AWS Needed)

Everything runs on your laptop for testing and customization.

**Windows quick start:** double-click `start-local.bat` in the repo root (or run `.\scripts\start-local.ps1 -OpenBrowser`). Stop with `stop-local.bat`. Full notes: [LOCAL-RUN.md](LOCAL-RUN.md). Run the same launcher after changing frontend or API code.

### Step 1 — Clone your repository

```bash
git clone https://github.com/<YOUR_GITHUB_USER>/<YOUR_REPO>.git
cd devops-ai-playbook
```

### Step 2 — Create your local `.env` file

Every password and secret comes from `.env` (which is gitignored). Services refuse to start without it.

**Windows (PowerShell):**
```powershell
./scripts/setup-local-env.ps1
```

**macOS / Linux:**
```bash
cp projects/boutique-microservices/.env.example projects/boutique-microservices/.env

# Run this four times. Set each value independently in .env.
# POSTGRES_PASSWORD, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, GRAFANA_ADMIN_PASSWORD
openssl rand -hex 32
```

> `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must be different values and at least 32 characters long.

### Step 3 — Start the local stack

```bash
cd projects/boutique-microservices
docker compose up --build --wait
```

### Step 4 — Verify local services

```bash
docker compose ps
curl http://localhost:3001/healthz     # gateway  -> {"status":"ok"}
curl http://localhost:3000/healthz     # frontend -> {"status":"ok"}
```

### Step 5 — Open local URLs

| URL | What It Is |
|-----|------------|
| **http://localhost:3000** | Storefront home &amp; shop |
| http://localhost:3000/register | Create a store account (passwords require 12+ characters) |
| http://localhost:3007 | Grafana (`admin` / password from `.env`) |
| http://localhost:9090 | Prometheus metrics |

### Local troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `required variable POSTGRES_PASSWORD is missing` | `.env` not created | Run Step 2 above |
| `JWT_ACCESS_SECRET must be at least 32 characters` | Placeholder left in `.env` | Re-run `./scripts/setup-local-env.ps1 -Force` |
| 500 error on login/register | Database setup or credentials | Check `docker compose logs postgres auth`. The reset in [LOCAL-RUN.md](LOCAL-RUN.md) erases demo data. |
| Blank page at `localhost:3000` | Frontend build or gateway error | Run `docker compose up --build --wait` and check `docker compose logs frontend gateway`. |

---

## 5. Deploy to AWS (Terraform + EKS + RDS + Public Storefront)

> **Cost note:** Running all production and paid AWS security services (EKS control plane, 2 worker nodes, Multi-AZ RDS, NAT gateways, VPC Endpoints, GuardDuty + Runtime Monitoring, Security Hub, Config, Inspector, Detective, WAF) incurs ongoing AWS charges. Follow Section 7 (**Teardown**) when finished testing.

> **Order matters:** Push container images to ECR with GitHub Actions **before** applying `gitops/argo-cd.yml`, otherwise pods wait with `ImagePullBackOff`.

### Step 1 — Fill in your private `terraform.tfvars`

```bash
cd projects/Infrastructure
cp terraform.tfvars.example terraform.tfvars
```

Find your current public IP address so only you can reach the Kubernetes API endpoint:
```bash
curl -s https://checkip.amazonaws.com
```

Edit `projects/Infrastructure/terraform.tfvars` and fill in the empty placeholders (never commit this file):
```hcl
public_access_cidrs  = ["<YOUR_PUBLIC_IP>/32"]

# Generate unique strong values with: openssl rand -base64 48
db_username          = "<YOUR_DB_USERNAME>"
db_password          = "<YOUR_STRONG_DB_PASSWORD>"
jwt_access_secret    = "<YOUR_32+_CHAR_ACCESS_SECRET>"
jwt_refresh_secret   = "<YOUR_DIFFERENT_32+_CHAR_REFRESH_SECRET>"

# Storefront public domain and alert email
domain_name          = "<YOUR_STORE_DOMAIN>"        # e.g. shop.yourdomain.com
route53_zone_id      = "<YOUR_ROUTE53_ZONE_ID>"     # optional; leave "" if DNS is elsewhere
security_alert_email = "<YOUR_SECURITY_EMAIL>"      # optional; receives SNS security alerts
```

### Step 2 — Package the AIOps Lambda &amp; provision AWS infrastructure

Package `projects/aiops-assistant/lambda/handler.py` into `aiops-tools.zip` (needed if you modified `handler.py`):
```bash
cd ../aiops-assistant/lambda
python3 -m zipfile -c aiops-tools.zip handler.py
cd ../../Infrastructure
```

Initialize, inspect, and deploy with Terraform (~20–25 minutes):
```bash
terraform init
terraform plan
terraform apply
```

This creates:
- **Security &amp; Audit:** KMS CMKs, CloudTrail, GuardDuty (EKS Audit + Runtime + Malware), Security Hub, AWS Config, Inspector v2, Detective, IAM Access Analyzer, EventBridge + SNS alerts, AWS Backup.
- **Network:** VPC (3 public + 3 private subnets), NAT gateways, VPC Flow Logs, VPC Endpoints, Route 53 DNS Query Logging &amp; Firewall.
- **Compute &amp; Data:** EKS 1.34 cluster + private nodes + CloudWatch Observability addon, ECR repositories, Amazon RDS PostgreSQL (Multi-AZ, KMS encrypted, SSL enforced), AWS Secrets Manager secret.
- **Platform &amp; Edge:** ArgoCD (TLS enabled), Prometheus + Grafana, AWS Load Balancer Controller, External Secrets Operator, AWS WAFv2 WebACL, ACM TLS certificate.

If you are **not** using Route 53 for DNS, check the CNAME records printed by Terraform and add them to your DNS provider so AWS issues your HTTPS certificate:
```bash
terraform output acm_dns_validation_records
```

### Step 3 — Connect `kubectl` and confirm SNS alerts

```bash
aws eks update-kubeconfig --region us-east-1 --name eks-cluster
kubectl get nodes
```

If you provided `security_alert_email`, open your inbox and click **Confirm subscription** on the AWS SNS email.

### Step 4 — Build and push container images (CI)

1. Push your updated repo to `main` (or go to **GitHub → Actions → Boutique CI Pipeline → Run workflow**).
2. GitHub Actions authenticates with AWS via OIDC, runs Gitleaks and Trivy security scans, builds all 6 images, scans them before pushing to ECR, and commits the updated image tags to `gitops/k8s/`.
3. Pull the updated tags locally. The workflow runs the Docker smoke test and validates Terraform and Kustomize before publishing.
   ```bash
   git pull
   ```

### Step 5 — Configure your public domain, WAF, and TLS in GitOps

Read the outputs from Terraform:
```bash
cd projects/Infrastructure
terraform output -raw acm_certificate_arn
terraform output -raw waf_acl_arn
```

Update these two files in Git and commit + push them:
1. `gitops/ingress.yml` — replace `<YOUR_ACM_CERTIFICATE_ARN>`, `<YOUR_WAF_ACL_ARN>`, and `<YOUR_STORE_DOMAIN>`.
2. `gitops/k8s/config.yml` — replace `<YOUR_STORE_DOMAIN>` in `CORS_ALLOWED_ORIGINS` (keep `COOKIE_SECURE: "true"`).

### Step 6 — Deploy the storefront via ArgoCD

```bash
kubectl apply -f gitops/argo-cd.yml
kubectl get pods -n boutique -w
```

External Secrets Operator will automatically sync `boutique-secrets` from AWS Secrets Manager into the `boutique` namespace. Wait until `kubectl get externalsecret -n boutique` shows `SecretSynced`.

### Step 7 — Initialize the Amazon RDS database schema

Run the one-time Kubernetes Job that connects to your private RDS PostgreSQL instance over TLS (`PGSSLMODE=require`) and creates `auth_db`, `products_db`, `orders_db`, and `users_db`:

```bash
kubectl apply -f gitops/k8s/database/restore-job.yml
kubectl wait -n boutique --for=condition=complete job/boutique-db-restore --timeout=300s
kubectl logs -n boutique job/boutique-db-restore
```

### Step 8 — Point your domain DNS to the public ALB

Get the public load balancer address created by AWS Load Balancer Controller:
```bash
kubectl get ingress boutique-storefront -n boutique
```

Create a `CNAME` (or Route 53 `ALIAS`) record for `<YOUR_STORE_DOMAIN>` pointing to the `ADDRESS` value printed above. Customers can now browse and shop at **`https://<YOUR_STORE_DOMAIN>`** protected by HTTPS and AWS WAF.

### Step 9 — Access internal admin dashboards safely (not public)

Grafana, Prometheus, and ArgoCD stay private inside the cluster. Access them through an encrypted `kubectl port-forward` tunnel:

```bash
kubectl port-forward svc/kube-prometheus-stack-grafana 8080:80 -n monitoring &
kubectl port-forward svc/kube-prometheus-stack-prometheus 9090:9090 -n monitoring &
kubectl port-forward svc/argocd-server 8443:443 -n argocd &
```

Fetch initial admin passwords:
```bash
# Grafana (username: admin)
kubectl get secret kube-prometheus-stack-grafana -n monitoring \
  -o jsonpath="{.data.admin-password}" | base64 --decode

# ArgoCD (username: admin)
kubectl -n argocd get secret argocd-initial-admin-secret \
  -o jsonpath="{.data.password}" | base64 -d
```

---

## 6. Deploy Kira (AIOps + SecOps Assistant)

Terraform already created the `flowstack-aiops-tools` Lambda function and scoped IAM roles. To create the Bedrock Agent and start the Streamlit chat UI:

```bash
cd projects/aiops-assistant
chmod +x deploy.sh
./deploy.sh
```

Then configure and run the local UI:
```bash
cp .env.example .env
# Add BEDROCK_AGENT_ID=<printed by deploy.sh> into .env
pip install -r requirements.txt
streamlit run app.py
```

Open **http://localhost:8501** and ask Kira SRE or security questions such as:
- *"Are there any active GuardDuty or Security Hub findings?"*
- *"Show recent CloudTrail IAM or KMS changes in the last 6 hours."*
- *"Why are we seeing 503 errors in the boutique namespace?"*

---

## 7. Teardown — Stop Billing

> Delete the Kubernetes Ingress and namespace **first** so AWS deletes the Application Load Balancer and releases EBS volumes cleanly before `terraform destroy`. Also set `db_deletion_protection = false` in `terraform.tfvars` and run `terraform apply` first if deletion protection is enabled.

```bash
# 1. Remove ArgoCD app and boutique namespace (deletes ALB and PVCs)
kubectl delete -f gitops/argo-cd.yml --ignore-not-found
kubectl delete namespace boutique --ignore-not-found

# 2. Destroy all Terraform-managed AWS infrastructure
cd projects/Infrastructure
terraform destroy
```

Verify no load balancers, EC2 instances, NAT gateways, or RDS instances remain running in your AWS account.

---

## 8. Architecture &amp; Repository Map

### Request flow (Public Storefront)

```
Customer Browser (HTTPS)
  │
  ▼
AWS WAFv2 (OWASP, SQLi, IP Reputation, Rate Limit) + ACM TLS 1.3
  │
  ▼
Application Load Balancer (Public Subnets)
  │
  ▼
Frontend Pod (nginx :8080, Private Subnets) ── strips client X-User-* headers
  │  /api/*
  ▼
Gateway Pod (:3001) ── verifies JWT + strips X-User-* headers
  │
  ▼
Microservices (auth, product-service, orders, user-service) ── re-verify JWT
  │  TLS (rds.force_ssl = 1)
  ▼
Amazon RDS for PostgreSQL (Multi-AZ, Private Subnets, KMS Encrypted)
```

### Repository structure

```
devops-ai-playbook/
├── README.md                              # Complete setup, security, and cloud deployment guide
├── LOCAL-RUN.md                           # Quick local Docker guide
├── SECURITY-REMEDIATION.md                # Application security audit &amp; fixes
├── CLAUDE.md                              # Safe execution instructions
├── scripts/
│   ├── setup-local-env.ps1                # Generate local .env with random secrets (Windows)
│   └── bootstrap-secrets.sh               # Legacy local/manual K8s Secret helper
├── docs/
│   ├── incident-response-playbooks.md     # SecOps runbooks &amp; GameDay testing
│   ├── part1-system-design.md             # System design foundations
│   ├── part1-beginner-concepts.md         # Beginner DevOps concepts
│   ├── part2-workflow.md                  # End-to-end workflow walkthrough
│   └── claude-setup.md                    # Claude Code + MCP setup
├── projects/
│   ├── boutique-microservices/            # React storefront + 5 Node.js microservices
│   ├── Infrastructure/                    # Terraform modules:
│   │   └── modules/{security,vpc,eks,ecr,rds,secrets,edge,argocd,aiops}/
│   └── aiops-assistant/                   # Kira Bedrock SRE + SecOps assistant
├── gitops/                                # ArgoCD manifests (Ingress, ESO, NetworkPolicies, K8s)
└── .github/workflows/                     # CI/CD + Gitleaks, Trivy, Semgrep, Checkov, Kube-linter
```

---

## 9. Further Reading &amp; Security Audits

- [Incident Response Playbooks](docs/incident-response-playbooks.md) — Containment, investigation, recovery, and GuardDuty GameDay testing
- [Application Security Remediation Report](SECURITY-REMEDIATION.md) — Detailed breakdown of application auth, JWT, and secret fixes
- [System Design Foundations](docs/part1-system-design.md) &amp; [Beginner Concepts](docs/part1-beginner-concepts.md)
- [License](LICENSE) — MIT
