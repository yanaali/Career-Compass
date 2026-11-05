package com.careercompass;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.savedrequest.NullRequestCache;

@Configuration
class AccountSecurityConfig {
    @Bean
    @Order(1)
    SecurityFilterChain personalAccountSecurity(HttpSecurity http) throws Exception {
        var contexts = new HttpSessionSecurityContextRepository();
        contexts.setSpringSecurityContextKey(PersonalAccounts.SECURITY_CONTEXT);
        http.securityMatcher("/api/account/**")
            .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
            .securityContext(context -> context.securityContextRepository(contexts))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
            .requestCache(cache -> cache.requestCache(new NullRequestCache()))
            .csrf(Customizer.withDefaults())
            .logout(logout -> logout.disable());
        return http.build();
    }
}
