package com.careercompass;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(value = AccountController.class, properties = "app.auth-mode=oidc")
@Import({SecurityConfig.class, AccountSecurityConfig.class, OidcSecurityTest.Clients.class})
class AccountGoogleSecurityTest {
    @Autowired MockMvc mvc;
    @MockitoBean PersonalAccounts accounts;
    @MockitoBean JdbcClient db;

    @Test void googleUsesCognitoAndRetainsStateNonceAndPkceWithoutGoogleSecrets() throws Exception {
        mvc.perform(get("/api/account/session")).andExpect(status().isOk())
            .andExpect(jsonPath("$.googleEnabled").value(true)).andExpect(jsonPath("$.user").isEmpty());
        mvc.perform(get("/oauth2/authorization/cognito").param("identity_provider", "Google"))
            .andExpect(status().is3xxRedirection())
            .andExpect(header().string("Location", containsString("https://issuer.example/authorize")))
            .andExpect(header().string("Location", containsString("identity_provider=Google")))
            .andExpect(header().string("Location", containsString("redirect_uri=http://localhost/login/oauth2/code/cognito")))
            .andExpect(header().string("Location", containsString("response_type=code")))
            .andExpect(header().string("Location", containsString("state=")))
            .andExpect(header().string("Location", containsString("nonce=")))
            .andExpect(header().string("Location", containsString("code_challenge_method=S256")))
            .andExpect(header().string("Location", containsString("code_challenge=")));
    }

    @Test void ordinaryLoginKeepsCognitoProviderChoiceAndIgnoresArbitraryHints() throws Exception {
        mvc.perform(get("/oauth2/authorization/cognito").param("identity_provider", "untrusted"))
            .andExpect(status().is3xxRedirection())
            .andExpect(header().string("Location", org.hamcrest.Matchers.not(containsString("identity_provider="))));
    }

    @Test void localViteOriginUsesTheCognitoCallback() throws Exception {
        mvc.perform(get("http://localhost:5173/oauth2/authorization/cognito").param("identity_provider", "Google"))
            .andExpect(status().is3xxRedirection())
            .andExpect(header().string("Location", containsString("redirect_uri=http://localhost:5173/login/oauth2/code/cognito")));
    }
}
