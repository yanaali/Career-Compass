package com.careercompass;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.client.RestClient;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ContactControllerTest {
    private MockMvc mvc;
    private MockRestServiceServer provider;
    private RestClient client;
    private static final String BODY = """
        {"name":"Ada Lovelace","email":"ada@example.com","message":"I'd love a new study feature."}
        """;

    @BeforeEach void setup() {
        var builder = RestClient.builder().baseUrl("https://api.resend.com");
        provider = MockRestServiceServer.bindTo(builder).build();
        client = builder.build();
        mvc = MockMvcBuilders.standaloneSetup(new ContactController(client, "test-key", "hello@example.com", "owner@example.com")).build();
    }

    @Test void sendsPlainTextWithConfiguredSenderAndRecipient() throws Exception {
        provider.expect(requestTo("https://api.resend.com/emails"))
            .andExpect(header("Authorization", "Bearer test-key"))
            .andExpect(content().json("""
                {"from":"hello@example.com","to":["owner@example.com"],"reply_to":"ada@example.com",
                 "subject":"Career Compass message from Ada Lovelace",
                 "text":"I'd love a new study feature.\\n\\nFrom: Ada Lovelace\\nReply to: ada@example.com"}
                """))
            .andRespond(withSuccess("{\"id\":\"message-id\"}", MediaType.APPLICATION_JSON));
        mvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(BODY))
            .andExpect(status().isOk()).andExpect(jsonPath("$.message").isNotEmpty());
        provider.verify();
    }

    @Test void rejectsInvalidMessagesWithoutCallingProvider() throws Exception {
        mvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(BODY.replace("ada@example.com", "invalid")))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").isNotEmpty());
        provider.verify();
    }

    @Test void doesNotPretendToSendWithoutConfiguration() throws Exception {
        mvc = MockMvcBuilders.standaloneSetup(new ContactController(client, "", "", "")).build();
        mvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(BODY))
            .andExpect(status().isServiceUnavailable());
        provider.verify();
    }

    @Test void discardsHoneypotWithoutCallingProvider() throws Exception {
        mvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON)
            .content(BODY.replace("{", "{\"website\":\"spam\",")))
            .andExpect(status().isOk());
        provider.verify();
    }

    @Test void providerFailureReturnsSafeMessage() throws Exception {
        provider.expect(requestTo("https://api.resend.com/emails")).andRespond(withServerError());
        mvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(BODY))
            .andExpect(status().isBadGateway()).andExpect(jsonPath("$.error").value("Your message couldn't be sent right now. Please try again shortly."));
        provider.verify();
    }
}
