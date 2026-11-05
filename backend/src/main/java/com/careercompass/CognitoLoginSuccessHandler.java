package com.careercompass;

import java.io.IOException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

@Component
class CognitoLoginSuccessHandler implements AuthenticationSuccessHandler {
    private final PersonalAccounts accounts;
    CognitoLoginSuccessHandler(PersonalAccounts accounts) { this.accounts = accounts; }

    @Override public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) throws IOException {
        request.getSession().removeAttribute(PersonalAccounts.SESSION_ACCOUNT);
        try {
            if (!(authentication instanceof OAuth2AuthenticationToken oauth)
                    || !"cognito".equals(oauth.getAuthorizedClientRegistrationId())
                    || !(oauth.getPrincipal() instanceof OidcUser identity)) {
                throw new IllegalStateException("Expected the configured Cognito identity");
            }
            accounts.signIn(request, accounts.cognito(identity));
            response.sendRedirect("/dashboard");
        } catch (RuntimeException error) {
            // Career authentication remains valid; never expose claims, tokens or database errors.
            response.sendRedirect("/account?error=cognito");
        }
    }
}
