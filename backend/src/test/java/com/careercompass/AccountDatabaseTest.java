package com.careercompass;

import java.util.UUID;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"app.username=compass", "app.password=test-password", "spring.datasource.password=unused"})
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class AccountDatabaseTest {
    @Container @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>(DockerImageName.parse("pgvector/pgvector:pg16").asCompatibleSubstituteFor("postgres"));
    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired PersonalAccounts accounts;
    @Autowired ObjectMapper json;

    @BeforeEach void clear() { db.sql("DELETE FROM personal_accounts").update(); }

    private MockHttpSession register(String email) throws Exception {
        var result = mvc.perform(post("/api/account/register").with(csrf()).contentType("application/json")
            .content("""
                {"displayName":"Ali","email":"%s","password":"a-long-test-password"}
                """.formatted(email))).andExpect(status().isCreated())
            .andExpect(jsonPath("$.displayName").value("Ali"))
            .andExpect(jsonPath("$.password").doesNotExist()).andReturn();
        return (MockHttpSession) result.getRequest().getSession();
    }

    @Test void registersHashesPasswordsAndSignsInAgain() throws Exception {
        var session = register("Ali@example.com");
        var hash = db.sql("SELECT password_hash FROM personal_accounts").query(String.class).single();
        assertThat(hash).doesNotContain("a-long-test-password");
        assertThat(new BCryptPasswordEncoder().matches("a-long-test-password", hash)).isTrue();
        mvc.perform(get("/api/account/session").session(session)).andExpect(status().isOk())
            .andExpect(jsonPath("$.user.email").value("ali@example.com"));
        mvc.perform(post("/api/account/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/account/workspace").session(session)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/account/login").session(session).with(csrf()).contentType("application/json")
            .content("{\"email\":\"ALI@example.com\",\"password\":\"a-long-test-password\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.email").value("ali@example.com"));
    }

    @Test void requiresCsrfAndKeepsCareerAuthenticationSeparate() throws Exception {
        mvc.perform(post("/api/account/register").contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
        var session = register("study@example.com");
        mvc.perform(get("/api/applications").session(session)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/account/workspace").with(httpBasic("compass", "test-password")))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/account/session").session(session))
            .andExpect(jsonPath("$.user.email").value("study@example.com"));
    }

    @Test void workspacesAreOwnedAndConcurrentWritesAreRejected() throws Exception {
        var first = register("first@example.com");
        var second = register("second@example.com");
        mvc.perform(put("/api/account/workspace").session(first).with(csrf()).contentType("application/json")
            .content("{\"data\":{\"tasks\":[\"study biology\"]},\"revision\":0}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.revision").value(1));
        mvc.perform(get("/api/account/workspace").session(second)).andExpect(status().isOk())
            .andExpect(jsonPath("$.data.tasks").doesNotExist()).andExpect(jsonPath("$.revision").value(0));
        mvc.perform(put("/api/account/workspace").session(first).with(csrf()).contentType("application/json")
            .content("{\"data\":{\"tasks\":[]},\"revision\":0}"))
            .andExpect(status().isConflict());
        mvc.perform(get("/api/account/workspace").session(first))
            .andExpect(jsonPath("$.data.tasks[0]").value("study biology"));
        mvc.perform(put("/api/account/workspace").session(first).with(csrf()).contentType("application/json")
            .content("{\"data\":{\"tasks\":[\"study chemistry\"]},\"revision\":1}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.revision").value(2));
    }

    @Test void wrongCredentialsAndWeakPasswordsDoNotCreateSessions() throws Exception {
        register("login@example.com");
        mvc.perform(post("/api/account/login").with(csrf()).contentType("application/json")
            .content("{\"email\":\"login@example.com\",\"password\":\"wrong-password\"}"))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/account/register").with(csrf()).contentType("application/json")
            .content("{\"displayName\":\"Ali\",\"email\":\"weak@example.com\",\"password\":\"short\"}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error").value("Check the account details and try again."))
            .andExpect(jsonPath("$.password").doesNotExist());
        assertThat(db.sql("SELECT count(*) FROM personal_accounts").query(Long.class).single()).isEqualTo(1);
    }

    @Test void cognitoDoesNotClaimLegacyGoogleAccountByMatchingEmail() {
        var legacyId = UUID.randomUUID();
        db.sql("INSERT INTO personal_accounts (id, email, display_name, provider, google_subject) VALUES (:id, 'same@example.com', 'Original', 'google', 'original-google-sub')")
            .param("id", legacyId).update();
        var user = accounts.cognito(cognitoIdentity("new-cognito-sub", "same@example.com", "different-google-sub"));
        assertThat(user.id()).isNotEqualTo(legacyId);
        assertThat(accounts.find(legacyId).displayName()).isEqualTo("Original");
    }

    @Test void limitsRepeatedCredentialAttempts() {
        var request = new MockHttpServletRequest();
        request.setRemoteAddr("rate-limit-test");
        for (int attempt = 0; attempt < 20; attempt++) accounts.checkAttempt(request);
        assertThatThrownBy(() -> accounts.checkAttempt(request)).isInstanceOf(ResponseStatusException.class)
            .extracting(error -> ((ResponseStatusException) error).getStatusCode().value()).isEqualTo(429);
    }

    private org.springframework.security.oauth2.core.oidc.user.OidcUser cognitoIdentity(String subject, String email, String googleSubject) {
        var claims = new java.util.HashMap<String, Object>();
        claims.put("sub", subject);
        claims.put("iss", "https://cognito-idp.ca-central-1.amazonaws.com/ca-central-1_test");
        claims.put("email", email);
        claims.put("name", "Cognito learner");
        if (googleSubject != null) claims.put("identities", java.util.List.of(java.util.Map.of(
            "providerName", "Google", "providerType", "Google", "userId", googleSubject)));
        var token = new org.springframework.security.oauth2.core.oidc.OidcIdToken("test", java.time.Instant.now(),
            java.time.Instant.now().plusSeconds(60), claims);
        return new org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser(java.util.List.of(), token);
    }

    @Test void cognitoUsesSubjectAndDoesNotMergeEqualEmailsOrPasswordAccounts() {
        var password = accounts.register("same@example.com", "Ali", "a-long-test-password");
        var first = accounts.cognito(cognitoIdentity("cognito-one", "same@example.com", null));
        var second = accounts.cognito(cognitoIdentity("cognito-two", "same@example.com", null));
        assertThat(first.id()).isNotEqualTo(password.id()).isNotEqualTo(second.id());
        assertThat(accounts.cognito(cognitoIdentity("cognito-one", "changed@example.com", null)).id()).isEqualTo(first.id());
        assertThat(accounts.login("same@example.com", "a-long-test-password").id()).isEqualTo(password.id());
    }

    @Test void cognitoPreservesLegacyGoogleUuidAndWorkspaceByGoogleSubject() throws Exception {
        var legacyId = UUID.randomUUID();
        db.sql("INSERT INTO personal_accounts (id, email, display_name, provider, google_subject) VALUES (:id, 'old@example.com', 'Original', 'google', 'original-google-sub')")
            .param("id", legacyId).update();
        db.sql("INSERT INTO personal_workspaces (account_id, data, revision) VALUES (:id, '{\"tasks\":[\"preserve my study work\"]}'::jsonb, 3)")
            .param("id", legacyId).update();
        var identity = cognitoIdentity("federated-sub", "new@example.com", "original-google-sub");
        var account = accounts.cognito(identity);
        assertThat(account.id()).isEqualTo(legacyId);
        assertThat(accounts.cognito(identity).id()).isEqualTo(legacyId);
        var request = new MockHttpServletRequest(); accounts.signIn(request, account);
        mvc.perform(get("/api/account/workspace").session((MockHttpSession) request.getSession()))
            .andExpect(jsonPath("$.data.tasks[0]").value("preserve my study work"))
            .andExpect(jsonPath("$.revision").value(3));
        assertThatThrownBy(() -> accounts.cognito(cognitoIdentity("different-cognito-sub", "new@example.com", "original-google-sub")))
            .isInstanceOf(ResponseStatusException.class);
        assertThat(accounts.find(legacyId).id()).isEqualTo(legacyId);
    }

    @Test void cognitoCallbackOpensStudySessionAndPreservesCareerContext() throws Exception {
        var identity = cognitoIdentity("callback-sub", "callback@example.com", null);
        var auth = new org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken(identity,
            java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER")), "cognito");
        var request = new MockHttpServletRequest();
        request.getSession().setAttribute("SPRING_SECURITY_CONTEXT", new org.springframework.security.core.context.SecurityContextImpl(auth));
        var response = new org.springframework.mock.web.MockHttpServletResponse();
        new CognitoLoginSuccessHandler(accounts).onAuthenticationSuccess(request, response, auth);
        assertThat(response.getRedirectedUrl()).isEqualTo("/dashboard");
        var session = (MockHttpSession) request.getSession();
        mvc.perform(get("/api/account/session").session(session)).andExpect(jsonPath("$.user.provider").value("cognito"));
        mvc.perform(post("/api/account/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        assertThat(session.getAttribute("SPRING_SECURITY_CONTEXT")).isNotNull();
        mvc.perform(get("/api/account/workspace").session(session)).andExpect(status().isUnauthorized());
    }

    @Test void failedCognitoAccountMappingClearsPreviousPersonalSession() throws Exception {
        var request = new MockHttpServletRequest();
        request.getSession().setAttribute(PersonalAccounts.SESSION_ACCOUNT, UUID.randomUUID());
        var identity = cognitoIdentity("callback-sub", "callback@example.com", null);
        var auth = new org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken(identity,
            java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER")), "untrusted");
        var response = new org.springframework.mock.web.MockHttpServletResponse();
        new CognitoLoginSuccessHandler(accounts).onAuthenticationSuccess(request, response, auth);
        assertThat(response.getRedirectedUrl()).isEqualTo("/account?error=cognito");
        assertThat(request.getSession().getAttribute(PersonalAccounts.SESSION_ACCOUNT)).isNull();
    }
}
