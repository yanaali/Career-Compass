package com.careercompass;

import org.junit.jupiter.api.Test;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mock.env.MockEnvironment;
import static org.assertj.core.api.Assertions.assertThat;

class OidcCallbackConfigurationTest {
    @Test void productionUsesForwardedOriginAndLocalCallbackCanBeExplicitlyOverridden() throws Exception {
        var environment = new MockEnvironment();
        environment.getPropertySources().addLast(new YamlPropertySourceLoader()
            .load("oidc", new ClassPathResource("application-oidc.yml")).getFirst());
        var key = "spring.security.oauth2.client.registration.cognito.redirect-uri";
        assertThat(environment.getProperty(key)).isEqualTo("{baseUrl}/login/oauth2/code/cognito");
        assertThat(environment.getProperty("server.servlet.session.cookie.secure")).isEqualTo("true");
        environment.setProperty("OIDC_REDIRECT_URI", "http://localhost:5173/login/oauth2/code/cognito");
        assertThat(environment.getProperty(key)).isEqualTo("http://localhost:5173/login/oauth2/code/cognito");
    }
}
