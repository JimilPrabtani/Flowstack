terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = ">= 2.30"
    }
    helm = {
      source  = "hashicorp/helm"
      version = "~> 3.0"
    }
    tls = {
      source  = "hashicorp/tls"
      version = "~> 4.0"
    }
  }

  # ---------------------------------------------------------------------------
  # REMOTE STATE — strongly recommended before deploying to AWS.
  #
  # Bootstrap an encrypted S3 bucket once (replace <YOUR_TF_STATE_BUCKET>
  # and <YOUR_STATE_KMS_KEY_ARN> with your own values):
  #
  #   aws s3api create-bucket --bucket <YOUR_TF_STATE_BUCKET> --region us-east-1
  #   aws s3api put-bucket-versioning --bucket <YOUR_TF_STATE_BUCKET> \
  #     --versioning-configuration Status=Enabled
  #   aws s3api put-bucket-encryption --bucket <YOUR_TF_STATE_BUCKET> \
  #     --server-side-encryption-configuration \
  #     '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"aws:kms","KMSMasterKeyID":"<YOUR_STATE_KMS_KEY_ARN>"},"BucketKeyEnabled":true}]}'
  #   aws s3api put-public-access-block --bucket <YOUR_TF_STATE_BUCKET> \
  #     --public-access-block-configuration \
  #     BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
  #
  # Then uncomment the backend block below (leaving no real account IDs in Git)
  # and run `terraform init -migrate-state`.
  # ---------------------------------------------------------------------------
  # backend "s3" {
  #   bucket       = "<YOUR_TF_STATE_BUCKET>"
  #   key          = "flowstack/infrastructure.tfstate"
  #   region       = "us-east-1"
  #   encrypt      = true
  #   kms_key_id   = "<YOUR_STATE_KMS_KEY_ARN>"
  #   use_lockfile = true
  # }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project            = "flowstack"
      ManagedBy          = "terraform"
      Environment        = var.environment
      DataClassification = "internal"
    }
  }
}
