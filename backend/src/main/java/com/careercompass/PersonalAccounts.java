package com.careercompass;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class PersonalAccounts {
    static final String SESSION_ACCOUNT = "COMPASS_PERSONAL_ACCOUNT";
    static final String SECURITY_CONTEXT = "COMPASS_PERSONAL_SECURITY_CONTEXT";
    private final JdbcClient db;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    private final String dummyHash = passwords.encode(UUID.randomUUID().toString());
    private final Map<String, Attempts> attempts = new LinkedHashMap<>();
    private record Attempts(Instant started, int count) {}
    record User(UUID id, String email, String displayName, String provider) {}

    PersonalAccounts(JdbcClient db) { this.db = db; }

    // A bounded per-process limit suits the existing single-task deployment.
    synchronized void checkAttempt(HttpServletRequest request) {
        var now = Instant.now();
        attempts.entrySet().removeIf(entry -> entry.getValue().started().isBefore(now.minusSeconds(900)));
        var key = request.getRemoteAddr();
        var previous = attempts.getOrDefault(key, new Attempts(now, 0));
        if (previous.count() >= 20 || (!attempts.containsKey(key) && attempts.size() >= 10000))
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait before trying again.");
        attempts.put(key, new Attempts(previous.started(), previous.count() + 1));
    }

    User register(String email, String displayName, String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at most 72 UTF-8 bytes.");
        var id = UUID.randomUUID();
        try {
            db.sql("INSERT INTO personal_accounts (id, email, display_name, provider, password_hash) VALUES (:id, :email, :name, 'password', :hash)")
                .param("id", id).param("email", normalizeEmail(email)).param("name", displayName.trim())
                .param("hash", passwords.encode(password)).update();
        } catch (DuplicateKeyException error) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Unable to create this account. Try signing in.");
        }
        return find(id);
    }

    User login(String email, String password) {
        var matches = db.sql("SELECT id, password_hash FROM personal_accounts WHERE email = :email AND provider = 'password'")
            .param("email", normalizeEmail(email)).query().listOfRows();
        var hash = matches.isEmpty() ? dummyHash : (String) matches.getFirst().get("password_hash");
        boolean valid = password.getBytes(StandardCharsets.UTF_8).length <= 72 && passwords.matches(password, hash);
        if (matches.isEmpty() || !valid)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
        return find((UUID) matches.getFirst().get("id"));
    }

    @Transactional
    public User cognito(OidcUser identity) {
        // Called only after Spring validates the configured Cognito registration's ID token.
        var issuer = identity.getIssuer().toString();
        var subject = identity.getSubject();
        var existing = db.sql("SELECT id FROM personal_accounts WHERE oidc_issuer = :issuer AND oidc_subject = :subject")
            .param("issuer", issuer).param("subject", subject).query(UUID.class).optional();
        if (existing.isPresent()) return find(existing.get());

        // Cognito's signed identities claim contains the original Google subject. This
        // preserves the UUID and workspace of an earlier direct-Google account, without
        // trusting a matching email or changing any career-workspace ownership key.
        Object identities = identity.getIdToken().getClaim("identities");
        if (identities instanceof java.util.List<?> providers) {
            for (Object provider : providers) {
                if (!(provider instanceof Map<?, ?> details) || !"Google".equals(details.get("providerName"))
                        || !"Google".equals(details.get("providerType"))
                        || !(details.get("userId") instanceof String googleSubject) || googleSubject.isBlank()) continue;
                var legacy = db.sql("SELECT id, oidc_issuer, oidc_subject FROM personal_accounts WHERE provider = 'google' AND google_subject = :subject FOR UPDATE")
                    .param("subject", googleSubject).query().listOfRows();
                if (legacy.isEmpty()) continue;
                var row = legacy.getFirst();
                if (row.get("oidc_issuer") != null
                        && (!issuer.equals(row.get("oidc_issuer")) || !subject.equals(row.get("oidc_subject"))))
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "This identity already has an account binding.");
                var id = (UUID) row.get("id");
                db.sql("UPDATE personal_accounts SET oidc_issuer = :issuer, oidc_subject = :subject WHERE id = :id")
                    .param("issuer", issuer).param("subject", subject).param("id", id).update();
                return find(id);
            }
        }

        var email = identity.getEmail();
        if (email == null || email.isBlank() || email.length() > 254)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The identity provider must supply an email address.");
        var name = identity.getFullName();
        if (name == null || name.isBlank()) name = "Compass learner";
        name = name.substring(0, Math.min(name.length(), 80));
        var id = db.sql("""
            INSERT INTO personal_accounts (id, email, display_name, provider, oidc_issuer, oidc_subject)
            VALUES (:id, :email, :name, 'cognito', :issuer, :subject)
            ON CONFLICT (oidc_issuer, oidc_subject) DO UPDATE SET oidc_subject = EXCLUDED.oidc_subject
            RETURNING id
            """).param("id", UUID.randomUUID()).param("email", normalizeEmail(email)).param("name", name)
            .param("issuer", issuer).param("subject", subject).query(UUID.class).single();
        return find(id);
    }

    User find(UUID id) {
        return db.sql("SELECT id, email, display_name, provider FROM personal_accounts WHERE id = :id")
            .param("id", id).query((rs, index) -> new User(rs.getObject("id", UUID.class), rs.getString("email"),
                rs.getString("display_name"), rs.getString("provider"))).optional().orElse(null);
    }

    void signIn(HttpServletRequest request, User user) {
        request.getSession(true);
        request.changeSessionId();
        request.getSession().setAttribute(SESSION_ACCOUNT, user.id());
    }

    UUID requireAccount(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session == null || !(session.getAttribute(SESSION_ACCOUNT) instanceof UUID id))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to your personal account.");
        return id;
    }

    private String normalizeEmail(String email) { return email.trim().toLowerCase(Locale.ROOT); }
}
