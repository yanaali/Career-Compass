# Isolated mock plans: no AWS calls and no use of the deployed Terraform state.
mock_provider "aws" {
  override_during = plan
  mock_data "aws_availability_zones" { defaults = { names = ["ca-central-1a", "ca-central-1b"] } }
  mock_data "aws_caller_identity" { defaults = { account_id = "123456789012" } }
  mock_resource "aws_s3_bucket" { defaults = { id = "test-documents" } }
  mock_resource "aws_cognito_user_pool" { defaults = { id = "ca-central-1_test" } }
  mock_resource "aws_cognito_user_pool_client" { defaults = { id = "test-client" } }
  mock_resource "aws_db_instance" {
    defaults = {
      master_user_secret = [{ secret_arn = "arn:aws:secretsmanager:ca-central-1:123456789012:secret:test-db-AbCdEf", kms_key_id = "test", secret_status = "active" }]
    }
  }
}

variables {
  region             = "ca-central-1"
  name               = "career-compass"
  domain_name        = "compass.example.com"
  certificate_arn    = "arn:aws:acm:ca-central-1:123456789012:certificate/test"
  ai_secret_arn      = "arn:aws:secretsmanager:ca-central-1:123456789012:secret:test-ai-AbCdEf"
  contact_secret_arn = "arn:aws:secretsmanager:ca-central-1:123456789012:secret:career-compass/contact-AbCdEf"
  web_image          = "test/web:test"
  api_image          = "test/api:test"
  ai_image           = "test/ai:test"
  enable_service     = false
}

run "contact_and_cognito_configuration" {
  command = plan
  assert {
    condition     = toset(aws_cognito_user_pool_client.web.supported_identity_providers) == toset(["COGNITO", "Google"])
    error_message = "Keep the manually configured Google provider alongside COGNITO."
  }
  assert {
    condition     = toset(aws_cognito_user_pool_client.web.callback_urls) == toset(["https://compass.example.com/login/oauth2/code/cognito"])
    error_message = "The production callback must stay unchanged by default."
  }
  assert {
    condition     = contains(jsondecode(aws_iam_role_policy.secrets.policy).Statement[0].Resource, var.contact_secret_arn)
    error_message = "The execution role must be able to fetch the contact secret."
  }
  assert {
    condition     = one([for container in jsondecode(aws_ecs_task_definition.main.container_definitions) : one([for secret in container.secrets : secret.valueFrom if secret.name == "RESEND_API_KEY"]) if container.name == "api"]) == "${var.contact_secret_arn}:resend_api_key::"
    error_message = "The API must receive the Resend JSON key via a secret reference."
  }
  assert {
    condition     = one([for container in jsondecode(aws_ecs_task_definition.main.container_definitions) : { for item in container.environment : item.name => item.value } if container.name == "api"])["CONTACT_FROM_EMAIL"] == "contact@aaliyanm.dev"
    error_message = "Use the configured nonsecret contact sender."
  }
  assert {
    condition     = one([for container in jsondecode(aws_ecs_task_definition.main.container_definitions) : { for item in container.environment : item.name => item.value } if container.name == "api"])["CONTACT_TO_EMAIL"] == "amuham45@uwo.ca"
    error_message = "Use the configured nonsecret contact recipient."
  }
  assert {
    condition     = !strcontains(aws_ecs_task_definition.main.container_definitions, "GOOGLE_CLIENT_SECRET") && !aws_db_instance.main.publicly_accessible
    error_message = "Google credentials must stay in Cognito and RDS must stay private."
  }
}

run "reject_secret_value_instead_of_arn" {
  command = plan
  variables { contact_secret_arn = "not-an-arn" }
  expect_failures = [var.contact_secret_arn]
}

run "optional_local_callback_preserves_production" {
  command = plan
  variables { enable_local_cognito_callback = true }
  assert {
    condition = toset(aws_cognito_user_pool_client.web.callback_urls) == toset([
      "https://compass.example.com/login/oauth2/code/cognito", "http://localhost:5173/login/oauth2/code/cognito"
    ])
    error_message = "Local login must use the Cognito callback without replacing production."
  }
}
