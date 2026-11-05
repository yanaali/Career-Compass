# Contact email

The contact form sends through Resend from a server endpoint. It works with the local Express server, the Spring Boot API behind AWS/nginx, and the `api/contact.js` Vercel function. It does not expose the API key to the browser or open a mail application.

Set these server-only variables in `.env` for local development:

```dotenv
RESEND_API_KEY=
CONTACT_FROM_EMAIL=
CONTACT_TO_EMAIL=
```

- `RESEND_API_KEY`: a Resend key with permission to send from your chosen domain.
- `CONTACT_FROM_EMAIL`: a sender on your verified Resend domain, such as `Career Compass <hello@your-domain.com>`.
- `CONTACT_TO_EMAIL`: the inbox where you want contact messages delivered.

Fill real values only in `.env` or the hosting provider's environment/secret settings. Keep `.env.example` empty for these values and never prefix them with `VITE_`. Restart the local Express server after changing `.env`; recreate the local API container when changing Compose environment variables.

For Vercel, add all three to the project's server environment settings and redeploy. The Vercel function is included in this repository.

For AWS, the existing `career-compass/contact` Secrets Manager JSON secret contains `resend_api_key`. Set **only its full ARN** as `contact_secret_arn` in `infra/aws/terraform.tfvars`; do not copy the key into Terraform. The ARN must include Secrets Manager's six-character suffix. Terraform grants the ECS execution role `secretsmanager:GetSecretValue` on that ARN and injects `${contact_secret_arn}:resend_api_key::` into the Java API container as `RESEND_API_KEY` at task startup. The web and Python containers do not receive this key. This assumes the default Secrets Manager KMS key, matching the existing AI-secret setup. If the contact secret uses a customer-managed KMS key, its key policy and narrowly scoped decryption permission need separate review before deployment.

The nonsecret Terraform defaults are `contact_from_email = "contact@aaliyanm.dev"` and `contact_to_email = "amuham45@uwo.ca"`, matching the Spring endpoint's expected values. The sender domain still needs verification in Resend. These addresses and the secret ARN appear in Terraform state; the Resend key does not. The configuration never reads `secret_string` and does not manage a secret version. Google credentials are also excluded from Terraform.

You can obtain the ARN without fetching the secret value using `aws secretsmanager describe-secret --secret-id career-compass/contact --region ca-central-1 --query ARN --output text`. This update could not look up the ARN because the local AWS CLI session has no credentials, so the private `terraform.tfvars` still needs `contact_secret_arn` set. Do not substitute the secret name or a JSON-key selector for the ARN.

Deploying the implemented UI/API changes requires rebuilding both web and API images; the Python image is unchanged. Merely changing environment/secret references later requires a new ECS task revision/restart, not an image rebuild. Running containers do not automatically reload rotated secrets. No deployment or AWS changes were performed by this update. See [AWS's secret injection documentation](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/secrets-envvar-secrets-manager.html).

A key from another project can work if its permission and domain restrictions allow the configured sender. Keys are not restricted to the origin of the website calling your backend. A separate sending-only key for Career Compass makes independent revocation and rotation easier; creating one does not require replacing the portfolio's key. See [Resend key permissions](https://resend.com/changelog/new-api-key-permissions).

The visitor's email is used as `reply_to`; the recipient and sender always come from server configuration. Messages are plain text. Validation, a honeypot field, timeouts, and a bounded in-memory rate limit help limit accidental or automated abuse. The rate limit applies per running server/function instance and resets on restart; it is not a distributed abuse-prevention system. Provider failures return a safe error, and the UI should show success only after the provider accepts the message.

Tests mock Resend and do not deliver real emails:

```sh
npm test -- server/contact.test.js
mvn -f backend/pom.xml -Dtest=ContactControllerTest test
```
