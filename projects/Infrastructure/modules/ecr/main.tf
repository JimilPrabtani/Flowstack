variable "repositories" {
  type = list(string)
}

resource "aws_ecr_repository" "repos" {
  for_each = toset(var.repositories)

  name = each.value
  # Teardown-friendly demo: allow destroy with images still present.
  force_delete = true
  # IMMUTABLE prevents an existing tag from being overwritten. CI pushes tags
  # derived from the commit SHA and ArgoCD deploys whatever that tag points
  # at; with MUTABLE tags anyone with push access could swap the image behind
  # an already-reviewed SHA with no Git commit to show for it.
  image_tag_mutability = "IMMUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  # Images are encrypted at rest by default with AES256; stated explicitly so
  # the intent survives future edits.
  encryption_configuration {
    encryption_type = "AES256"
  }
}

# Keep the registry from growing without bound — untagged layers accumulate on
# every rebuild and are billed monthly.
resource "aws_ecr_lifecycle_policy" "cleanup" {
  for_each = aws_ecr_repository.repos

  repository = each.value.name

  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Expire untagged images"
        selection = {
          tagStatus   = "untagged"
          countType   = "sinceImagePushed"
          countUnit   = "days"
          countNumber = 7
        }
        action = { type = "expire" }
      },
      {
        rulePriority = 2
        description  = "Keep only the 30 most recent images"
        selection = {
          tagStatus   = "any"
          countType   = "imageCountMoreThan"
          countNumber = 30
        }
        action = { type = "expire" }
      },
    ]
  })
}

# Deny pulls over unencrypted transport.
resource "aws_ecr_repository_policy" "require_tls" {
  for_each = aws_ecr_repository.repos

  repository = each.value.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "DenyInsecureTransport"
        Effect    = "Deny"
        Principal = "*"
        Action    = "ecr:*"
        Condition = {
          Bool = { "aws:SecureTransport" = "false" }
        }
      }
    ]
  })
}
