###############################################################################
# Omega Integrity Fabric — canonical evidence store (DECLARED, NOT APPLIED)
#
# This file is infrastructure code only. It was never planned, applied or
# imported against an AWS account: no credentials exist in this workspace.
# `terraform plan` requires the operator's own state backend and credentials.
#
# Note the honesty constraint in the KMS block: AWS does not offer an ML-DSA
# signing key spec, so the key is RSA-4096 today and the ML-DSA signatures in
# this repository are produced in-process by @noble/post-quantum.
###############################################################################

terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.60"
    }
  }
}

variable "region" {
  type    = string
  default = "us-east-1"
}

variable "evidence_retention_days" {
  type    = number
  default = 3650
}

provider "aws" {
  region = var.region
}

resource "aws_s3_bucket" "canonical_evidence" {
  bucket              = "integrity-canonical-evidence-worm"
  object_lock_enabled = true

  tags = {
    workload      = "omega-integrity-fabric"
    control       = "NIST-SP-800-53-AU-9"
    retention     = "21-CFR-Part-11"
    managed_by    = "terraform"
  }
}

resource "aws_s3_bucket_versioning" "canonical_evidence" {
  bucket = aws_s3_bucket.canonical_evidence.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_object_lock_configuration" "evidence_lock" {
  bucket = aws_s3_bucket.canonical_evidence.id

  rule {
    default_retention {
      mode = "COMPLIANCE" # cannot be bypassed, including by the root account
      days = var.evidence_retention_days
    }
  }
}

resource "aws_s3_bucket_public_access_block" "canonical_evidence" {
  bucket                  = aws_s3_bucket.canonical_evidence.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "canonical_evidence" {
  bucket = aws_s3_bucket.canonical_evidence.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.seal_signing.arn
    }
    bucket_key_enabled = true
  }
}

# Transition to cold storage while the COMPLIANCE lock keeps running.
resource "aws_s3_bucket_lifecycle_configuration" "canonical_evidence" {
  bucket = aws_s3_bucket.canonical_evidence.id

  rule {
    id     = "cold-after-one-year"
    status = "Enabled"

    filter {}

    transition {
      days          = 365
      storage_class = "GLACIER_IR"
    }

    expiration {
      days = var.evidence_retention_days
    }
  }
}

resource "aws_kms_key" "seal_signing" {
  description              = "Seal signing + envelope key for canonical evidence (RSA-4096 until AWS ships ML-DSA)"
  key_usage                = "SIGN_VERIFY"
  customer_master_key_spec = "RSA_4096"
  enable_key_rotation      = true
  deletion_window_in_days  = 30
}

resource "aws_kms_alias" "seal_signing" {
  name          = "alias/omega-seal-signing"
  target_key_id = aws_kms_key.seal_signing.key_id
}

resource "aws_msk_cluster" "evidence_bus" {
  cluster_name           = "omega-evidence-bus"
  kafka_version          = "3.7.x"
  number_of_broker_nodes = 3

  broker_node_group_info {
    instance_type   = "kafka.m5.large"
    client_subnets  = []
    security_groups = []
  }

  encryption_info {
    encryption_in_transit {
      client_broker = "TLS"
      in_cluster    = true
    }
  }

  tags = {
    workload = "omega-integrity-fabric"
  }
}

# The strict schema and dead-letter topics the gateway and processor expect.
resource "aws_msk_configuration" "evidence_topics" {
  name           = "omega-evidence-topics"
  kafka_versions = ["3.7.x"]

  server_properties = <<-EOT
    auto.create.topics.enable=false
    default.replication.factor=3
    min.insync.replicas=2
  EOT
}

output "evidence_bucket" {
  value       = aws_s3_bucket.canonical_evidence.bucket
  description = "Object Lock bucket for canonical sealed segments."
}

output "seal_key_arn" {
  value       = aws_kms_key.seal_signing.arn
  description = "Signing key for envelope signatures (RSA-4096, not ML-DSA)."
}
