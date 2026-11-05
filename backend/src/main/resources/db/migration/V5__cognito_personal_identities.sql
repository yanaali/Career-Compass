-- Add Cognito identity bindings without changing any existing account UUID or workspace.
ALTER TABLE personal_accounts ADD COLUMN oidc_issuer VARCHAR(512);
ALTER TABLE personal_accounts ADD COLUMN oidc_subject VARCHAR(255);
ALTER TABLE personal_accounts ADD CONSTRAINT personal_accounts_oidc_identity_key UNIQUE (oidc_issuer, oidc_subject);
ALTER TABLE personal_accounts ADD CONSTRAINT personal_accounts_oidc_pair_check
    CHECK ((oidc_issuer IS NULL) = (oidc_subject IS NULL));

ALTER TABLE personal_accounts DROP CONSTRAINT personal_accounts_provider_check;
ALTER TABLE personal_accounts ADD CONSTRAINT personal_accounts_provider_check
    CHECK (provider IN ('password', 'google', 'cognito'));
ALTER TABLE personal_accounts DROP CONSTRAINT personal_accounts_check;
ALTER TABLE personal_accounts ADD CONSTRAINT personal_accounts_check
    CHECK ((provider = 'password' AND password_hash IS NOT NULL AND google_subject IS NULL)
        OR (provider = 'google' AND password_hash IS NULL AND google_subject IS NOT NULL)
        OR (provider = 'cognito' AND password_hash IS NULL AND google_subject IS NULL
            AND oidc_issuer IS NOT NULL AND oidc_subject IS NOT NULL));

-- Email is a login name only for password accounts, never an OIDC ownership key.
ALTER TABLE personal_accounts DROP CONSTRAINT personal_accounts_email_provider_key;
CREATE UNIQUE INDEX personal_accounts_password_email_key ON personal_accounts (email) WHERE provider = 'password';
