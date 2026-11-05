# Contact and Cognito update: change report

This update changes local configuration and application source only. It does not deploy, run Terraform apply, read a secret value, or modify AWS resources. RDS, S3, VPC, subnet, route, security-group, load-balancer, certificate, and Cognito user-pool resource configurations are unchanged. The manually created Google IdP remains outside Terraform.

## Files changed in this update

Paths are relative to the Career Compass repository. Earlier UI/feature work and the pre-existing change in `OwnerIdentityTest.java` are not part of this update.

| File | Change |
| --- | --- |
| `infra/aws/compute.tf` | Add the contact ARN to the execution role's existing GetSecretValue policy; inject the Resend JSON key only into Java; add the two nonsecret email settings. |
| `infra/aws/data.tf` | Preserve COGNITO and Google on the existing app client; optional localhost callback, disabled by default. No RDS/S3 changes. |
| `infra/aws/variables.tf` | Validated contact ARN, sender/recipient defaults, and local callback opt-in. |
| `infra/aws/terraform.tfvars.example` | Examples containing metadata only, no secret values. |
| `infra/aws/terraform.tfvars` | Formatting only from terraform fmt; no input values were added or changed. |
| `infra/aws/tests/contact_auth.tftest.hcl` | Three plan-only tests using a mocked AWS provider, with fake identifiers. |
| `backend/src/main/java/com/careercompass/AccountSecurityConfig.java` | Remove the separate direct-Google OAuth registration. |
| `backend/src/main/java/com/careercompass/AccountController.java` | Enable the Google button when the Cognito OIDC profile is active. |
| `backend/src/main/java/com/careercompass/SecurityConfig.java` | Use the existing Cognito registration for both login entry points. |
| `backend/src/main/java/com/careercompass/CognitoAuthorizationRequestResolver.java` | Allow only the Google provider hint while keeping Spring's state, nonce, and PKCE. |
| `backend/src/main/java/com/careercompass/CognitoLoginSuccessHandler.java` | Open the personal study session after validated Cognito login; preserve the career security context. |
| `backend/src/main/java/com/careercompass/PersonalAccounts.java` | Bind accounts by issuer/subject; preserve legacy Google accounts by exact Google subject; never merge by email. |
| `backend/src/main/resources/application-oidc.yml` | Optional explicit local callback override, keeping production HTTPS-origin behavior. |
| `backend/src/main/resources/db/migration/V5__cognito_personal_identities.sql` | Add identity metadata and constraints without rewriting existing UUIDs or workspace rows. Runs on a future API startup, not against AWS during this update. |
| `backend/src/test/java/com/careercompass/AccountDatabaseTest.java` | Check identity collisions, legacy Google data preservation, callback sessions, and independent logout. |
| `backend/src/test/java/com/careercompass/AccountGoogleSecurityTest.java` | Check Cognito Google redirects, state/nonce/PKCE, and local callback. |
| `backend/src/test/java/com/careercompass/OidcCallbackConfigurationTest.java` | Check default production callback, local override, and Secure-cookie default. |
| `src/lib/accountApi.ts` | Point the Google button to Cognito and accept Cognito personal-account identities. |
| `src/pages/AccountPage.tsx` | Explain the shared Google login and show a safe account-mapping failure message. |
| `.env.example` | Replace obsolete direct-Google settings with optional local Cognito settings. |
| `compose.yaml` | Pass optional Cognito settings to the local API; HTTP cookie override stays local to Compose. |
| `docs/contact-email.md` | ARN/JSON-key setup, expected email values, key handling, and deployment requirements. |
| `docs/personal-accounts.md` | Cognito architecture, identity preservation, and exact local callback setup. |
| `docs/aws-deployment.md` | Existing Google IdP and contact-secret requirements. |
| `docs/aws-contact-auth-update.md` | This report. |

The private `.env` file was not edited. Existing direct-Google variables in it are now unused.

## Required inputs and image builds

Set `contact_secret_arn` in the private Terraform inputs to the complete ARN of `career-compass/contact`. ARN lookup was unavailable because the local AWS CLI had no credentials. The configuration assumes the default Secrets Manager KMS key. The defaults `contact@aaliyanm.dev` and `amuham45@uwo.ca` match the Java contact endpoint's sender and recipient settings; the sender domain must be verified in Resend.

Rebuild **web and API** images for the application changes. The Python AI image does not need rebuilding. A Terraform-only secret/environment update later needs a new task revision/restart, not a new image. No images were pushed or deployed here.

For local Google sign-in use Cognito OIDC, with callback `http://localhost:5173/login/oauth2/code/cognito`. The old `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` are unnecessary. See [local setup](personal-accounts.md#local-development). The localhost callback must be explicitly enabled on the Cognito client; the Terraform opt-in remains false by default.

## State and permission boundary

Only ARNs, email addresses, and identity/resource metadata enter Terraform state. The Resend key is fetched by ECS at startup using `:resend_api_key::`; Terraform does not read a secret version or `secret_string`. Google credentials stay in the existing manually managed Cognito IdP. Do not import that IdP or add its credentials to Terraform variables.

The complete execution-role secret policy remains a single allow statement, with the contact ARN added to the existing two resources:

```hcl
jsonencode({
  Version = "2012-10-17"
  Statement = [{
    Effect = "Allow"
    Action = ["secretsmanager:GetSecretValue"]
    Resource = [
      var.ai_secret_arn,
      var.contact_secret_arn,
      aws_db_instance.main.master_user_secret[0].secret_arn
    ]
  }]
})
```

This permits ECS startup to fetch the AI, contact, and RDS-managed secrets by exact ARN. Application task-role permissions are unchanged. No wildcard secret access or Google-credential access was added.

## Verification

- Terraform fmt and validate passed.
- Three mocked Terraform plan tests passed, without AWS calls or deployed state.
- All 42 backend tests passed, with zero skipped, including security, account persistence, contact, and callbacks. PostgreSQL tests used disposable Docker containers.
- All 37 JavaScript tests, TypeScript checking, and the production build passed. The build still reports the existing bundle-size and outdated Browserslist-data notices.

Live Google/Cognito sign-in and Resend delivery require configured services and were not invoked. No live Terraform plan was run, so this report does not claim an AWS change/destroy count.
