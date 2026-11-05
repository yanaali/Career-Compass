package com.careercompass;

import java.nio.charset.StandardCharsets;
import java.util.Map;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/account")
class AccountController {
    private final PersonalAccounts accounts;
    private final JdbcClient db;
    private final ObjectMapper json;
    private final boolean googleEnabled;

    AccountController(PersonalAccounts accounts, JdbcClient db, ObjectMapper json,
            @Value("${app.auth-mode:basic}") String authMode) {
        this.accounts = accounts;
        this.db = db;
        this.json = json;
        this.googleEnabled = authMode.equals("oidc");
    }

    record Session(PersonalAccounts.User user, boolean googleEnabled) {}
    record Register(@NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 80) String displayName, @NotBlank @Size(min = 10, max = 72) String password) {}
    record Login(@NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(max = 72) String password) {}
    record Workspace(@NotNull JsonNode data, @Min(0) long revision) {}

    // Do not let the default validation logger print rejected password values.
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String, String> invalidAccountRequest() {
        return Map.of("error", "Check the account details and try again.");
    }

    @GetMapping("/session")
    Session session(HttpServletRequest request) {
        var session = request.getSession(false);
        var id = session == null ? null : session.getAttribute(PersonalAccounts.SESSION_ACCOUNT);
        return new Session(id instanceof java.util.UUID uuid ? accounts.find(uuid) : null, googleEnabled);
    }

    @GetMapping("/csrf")
    Map<String, String> csrf(CsrfToken token) { return Map.of("headerName", token.getHeaderName(), "token", token.getToken()); }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    PersonalAccounts.User register(@Valid @RequestBody Register body, HttpServletRequest request) {
        accounts.checkAttempt(request);
        var user = accounts.register(body.email(), body.displayName(), body.password());
        accounts.signIn(request, user);
        return user;
    }

    @PostMapping("/login")
    PersonalAccounts.User login(@Valid @RequestBody Login body, HttpServletRequest request) {
        accounts.checkAttempt(request);
        var user = accounts.login(body.email(), body.password());
        accounts.signIn(request, user);
        return user;
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) {
            session.removeAttribute(PersonalAccounts.SESSION_ACCOUNT);
            session.removeAttribute(PersonalAccounts.SECURITY_CONTEXT);
        }
    }

    @GetMapping("/workspace")
    Workspace workspace(HttpServletRequest request) {
        var id = accounts.requireAccount(request);
        return db.sql("SELECT data::text AS data, revision FROM personal_workspaces WHERE account_id = :id")
            .param("id", id).query((rs, index) -> {
                try { return new Workspace(json.readTree(rs.getString("data")), rs.getLong("revision")); }
                catch (java.io.IOException error) { throw new IllegalStateException("Invalid saved workspace", error); }
            }).optional().orElseGet(() -> new Workspace(json.createObjectNode(), 0));
    }

    @PutMapping("/workspace")
    Workspace saveWorkspace(@Valid @RequestBody Workspace body, HttpServletRequest request) {
        var id = accounts.requireAccount(request);
        if (!body.data().isObject()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Workspace must be an object.");
        var text = body.data().toString();
        if (text.getBytes(StandardCharsets.UTF_8).length > 262144)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Workspace exceeds 256 KB.");
        int changed;
        if (body.revision() == 0) {
            changed = db.sql("""
            INSERT INTO personal_workspaces (account_id, data, revision)
            VALUES (:id, CAST(:data AS jsonb), 1) ON CONFLICT (account_id) DO NOTHING
            """).param("id", id).param("data", text).update();
        } else {
            changed = db.sql("""
                UPDATE personal_workspaces SET data = CAST(:data AS jsonb), revision = revision + 1,
                    updated_at = CURRENT_TIMESTAMP WHERE account_id = :id AND revision = :revision
                """).param("id", id).param("data", text).param("revision", body.revision()).update();
        }
        if (changed == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Workspace changed elsewhere. Reload before saving.");
        return new Workspace(body.data(), body.revision() + 1);
    }
}
