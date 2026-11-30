variable "region" {
  type    = string
  default = "ca-central-1"
}
variable "name" {
  type    = string
  default = "career-compass"
  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,19}$", var.name))
    error_message = "Use 3-20 lowercase letters, numbers, and hyphens; start with a letter."
  }
}
variable "domain_name" {
  type        = string
  description = "Public app hostname, e.g. compass.example.com."
}
variable "certificate_arn" {
  type        = string
  description = "Validated ACM certificate in this region covering domain_name."
}
variable "app_database_endpoint" {
  type        = string
  nullable    = false
  description = "Existing RDS hostname used by ECS, without a scheme, port, or database name. Required explicitly so a recovery cutover cannot fall back to aws_db_instance.main."
  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9.-]*[.]rds[.]amazonaws[.]com$", var.app_database_endpoint))
    error_message = "Supply an RDS endpoint hostname only, without a URL scheme, port, or path."
  }
}
variable "app_database_secret_arn" {
  type        = string
  nullable    = false
  description = "Full ARN of the existing RDS-managed master secret for the application database. ARN only, without a JSON-key selector or password. Requires the default Secrets Manager KMS key unless separately authorized for a customer-managed key."
  validation {
    condition     = can(regex("^arn:aws:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@!-]+-[A-Za-z0-9]{6}$", var.app_database_secret_arn))
    error_message = "Supply a complete Secrets Manager ARN including its six-character suffix; RDS-managed rds!db names are supported. Do not include a JSON-key selector or password."
  }
}
variable "ai_secret_arn" {
  type        = string
  description = "Existing Secrets Manager secret with JSON keys openai_api_key and service_token. Use the default Secrets Manager KMS key."
}
variable "contact_secret_arn" {
  type        = string
  nullable    = false
  description = "Full ARN of the existing career-compass/contact Secrets Manager JSON secret (resend_api_key). Use the default Secrets Manager KMS key; never supply the secret value."
  validation {
    condition     = can(regex("^arn:aws:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+-[A-Za-z0-9]{6}$", var.contact_secret_arn))
    error_message = "Supply a complete Secrets Manager ARN including its six-character suffix, without a JSON-key selector or secret value."
  }
}
variable "contact_from_email" {
  type        = string
  default     = "contact@aaliyanm.dev"
  description = "Nonsecret sender address on a verified Resend domain."
  validation {
    condition     = can(regex("^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$", var.contact_from_email))
    error_message = "Use a plain sender email address."
  }
}
variable "enable_local_cognito_callback" {
  type        = bool
  default     = false
  description = "Opt in to http://localhost:5173/login/oauth2/code/cognito for local Vite/Cognito testing. Production callback is always retained."
}
variable "contact_to_email" {
  type        = string
  default     = "amuham45@uwo.ca"
  description = "Nonsecret destination inbox for contact messages."
  validation {
    condition     = can(regex("^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$", var.contact_to_email))
    error_message = "Use a plain recipient email address."
  }
}
variable "web_image" {
  type        = string
  description = "Full ECR image URI/tag or digest for Dockerfile.web."
}
variable "api_image" {
  type        = string
  description = "Full ECR image URI/tag or digest for backend/Dockerfile."
}
variable "ai_image" {
  type        = string
  description = "Full ECR image URI/tag or digest for ai-service/Dockerfile."
}
variable "enable_service" {
  type        = bool
  default     = false
  description = "Set true only after building/pushing images and configuring DNS and the AI secret."
}
variable "openai_model" {
  type    = string
  default = "gpt-4o-mini"
}
