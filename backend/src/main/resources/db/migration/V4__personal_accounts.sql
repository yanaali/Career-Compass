CREATE TABLE personal_accounts (
    id UUID PRIMARY KEY,
    email VARCHAR(254) NOT NULL,
    display_name VARCHAR(80) NOT NULL,
    provider VARCHAR(10) NOT NULL CHECK (provider IN ('password', 'google')),
    password_hash VARCHAR(100),
    google_subject VARCHAR(255) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (email, provider),
    CHECK ((provider = 'password' AND password_hash IS NOT NULL AND google_subject IS NULL)
        OR (provider = 'google' AND password_hash IS NULL AND google_subject IS NOT NULL))
);

CREATE TABLE personal_workspaces (
    account_id UUID PRIMARY KEY REFERENCES personal_accounts(id) ON DELETE CASCADE,
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    revision BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
