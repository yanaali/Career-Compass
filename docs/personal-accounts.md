# Personal accounts and Cognito Google sign-in

The `/account` page offers personal email/password accounts and **Continue with Google**. Google now uses the existing Cognito OIDC registration and user pool, with the authorization code flow, PKCE, state, and nonce. There is no separate direct-Google OAuth registration in Spring. Google client credentials stay in the manually configured Cognito Google identity provider; do not put them in Terraform, the Java container, or the frontend.

## Workspaces and existing identities

Personal accounts save tasks, flashcard sets, completed focus sessions, and the daily goal through `/api/account/workspace`. Revision checks reject conflicting saves. Pending changes have a per-account browser cache; **Load account version** explicitly discards a conflicting local copy. **Import guest study data** copies guest data without replacing matching account records. Signing out restores guest data and account changes pause the timer.

Career applications/documents retain the existing Cognito `issuer|subject` owner key. Study data retains its personal-account UUID. Cognito login opens both sessions; the two workspaces and their logout controls remain separate. A personal email/password login does not grant career-document access or automatically merge with a Cognito account having the same email.

A native Cognito login and a Google login can have different Cognito subjects even with the same email. Existing native users can continue using their original login to reach their original career workspace. This change does not automatically link separate Cognito users by email.

Flyway V5 adds issuer/subject bindings to personal accounts, keeping existing UUIDs, password hashes, and workspace rows. An existing direct-Google personal account is linked only when the validated Cognito ID token contains its exact original Google subject in the `identities` claim. Matching email addresses are never used to transfer ownership. Conflicting bindings fail without reassigning workspaces. Existing Cognito users, their career data, and the manually configured Google provider are not recreated. If two identities already have independent study accounts, this feature does not merge their data automatically.

## Local development

**You no longer need `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, or `GOOGLE_REDIRECT_URI`.** Existing values in your private `.env` can be removed; the application no longer reads them.

For ordinary local work, leave `SPRING_PROFILES_ACTIVE` empty: personal email/password accounts and the existing Basic-auth career connection work without Cognito. The Google button stays visible and enabled on the sign-in and create-account forms; completing Google login requires the OIDC configuration below.

To test Google locally through Cognito, set these values in `.env` for Docker Compose:

```dotenv
SPRING_PROFILES_ACTIVE=oidc
OIDC_ISSUER_URI=https://cognito-idp.ca-central-1.amazonaws.com/YOUR_USER_POOL_ID
OIDC_CLIENT_ID=YOUR_EXISTING_COGNITO_APP_CLIENT_ID
OIDC_REDIRECT_URI=http://localhost:5173/login/oauth2/code/cognito
```

Use the Cognito issuer URI, not its hosted-login domain. The existing app client is public (`generate_secret=false`) and does not need a Cognito client secret. Rebuild/recreate the local API container after changing these settings, and run Vite at **http://localhost:5173**. Use `localhost` consistently, rather than switching to `127.0.0.1`.

The exact local callback is **`http://localhost:5173/login/oauth2/code/cognito`**. Cognito must allow it on the app client. Terraform now has an opt-in `enable_local_cognito_callback = true` setting, defaulting to false, which adds this URL while retaining the production HTTPS callback. It has not been enabled or applied by this update. Registering the local callback is a separate AWS configuration change to review before deployment.

Compose passes the OIDC settings to Java and disables the Secure cookie flag only for its local HTTP server. AWS still uses Secure, HTTP-only, SameSite=Lax cookies. When running Java directly instead of Compose, export the variables in the shell (Spring does not read `.env`) and set `SERVER_SERVLET_SESSION_COOKIE_SECURE=false` only for local HTTP. Never use that override on production.

## Two different callback URLs

| Connection | Callback |
| --- | --- |
| Cognito back to local Career Compass | `http://localhost:5173/login/oauth2/code/cognito` |
| Cognito back to production Career Compass | `https://YOUR_APP_HOST/login/oauth2/code/cognito` |
| Google back to Cognito (configured in Google Cloud) | `https://YOUR_COGNITO_DOMAIN/oauth2/idpresponse` |

Do not replace Google's Cognito callback with a localhost callback. See [AWS's Google provider guide](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-social-idp-google.html). The app button starts `/oauth2/authorization/cognito?identity_provider=Google`; Spring adds the allowlisted provider hint while retaining its generated state, nonce and PKCE. Ordinary career login still opens Cognito's provider chooser.

## Production and security

Terraform preserves `supported_identity_providers = ["COGNITO", "Google"]`. The manually configured Google IdP is intentionally not imported into Terraform, and no Google credential variables are injected into ECS. AWS continues to set `SPRING_PROFILES_ACTIVE=oidc`, `OIDC_ISSUER_URI`, and `OIDC_CLIENT_ID`. Its callback is derived from the existing forwarded HTTPS origin.

Deploying these changes requires rebuilt **web and API images**. The API applies V5 at startup. Existing career-resource schema, S3 objects, and ownership are unchanged. This update does not deploy or run migrations against AWS.

Personal passwords are BCrypt-hashed, credential attempts are rate limited, mutations require CSRF tokens, and session IDs rotate on login. Personal email/password accounts do not yet offer email verification or password recovery; Google/Cognito manages recovery for its own identities. No password or OAuth token is saved by frontend code. Cognito can retain an SSO session after an application logout.

Vercel's contact function is independent. Personal and career accounts still require the Java backend with same-origin routing for `/api`, `/oauth2`, and `/login`; a static Vercel frontend alone cannot provide them.

## Checks

`npm test`, `npx tsc --noEmit`, and `npm run build` check the frontend. `mvn -f backend/pom.xml test` covers Cognito redirects/PKCE, account persistence, preservation of existing Google study data, email-collision isolation, logout separation, and contact behavior. Database tests use disposable Docker PostgreSQL containers. Tests do not call Google, Cognito, or Resend.

`terraform -chdir=infra/aws test` uses a mocked AWS provider and plan-only test runs; it does not use deployed state or create AWS resources. Use Terraform 1.12.2+ for these mock tests.
