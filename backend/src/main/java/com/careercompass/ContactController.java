package com.careercompass;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@RestController
class ContactController {
    private static final long WINDOW_MS = 10 * 60 * 1000;
    private static final Map<String, String> SUCCESS = Map.of("message", "Thanks for reaching out! Your message has been sent.");
    private final RestClient client;
    private final String apiKey;
    private final String from;
    private final String to;
    private final Map<String, Attempt> attempts = new HashMap<>();
    private record Attempt(int count, long expires) {}

    @Autowired
    ContactController(@Value("${RESEND_API_KEY:}") String apiKey,
                      @Value("${CONTACT_FROM_EMAIL:}") String from,
                      @Value("${CONTACT_TO_EMAIL:}") String to) {
        this(emailClient(), apiKey, from, to);
    }

    ContactController(RestClient client, String apiKey, String from, String to) {
        this.client = client;
        this.apiKey = apiKey.trim();
        this.from = from.trim();
        this.to = to.trim();
    }

    private static RestClient emailClient() {
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        factory.setReadTimeout(Duration.ofSeconds(10));
        return RestClient.builder().baseUrl("https://api.resend.com").requestFactory(factory).build();
    }

    record ContactRequest(
        @NotBlank @Size(min = 2, max = 100) @Pattern(regexp = "[^\\r\\n]+") String name,
        @NotBlank @Size(max = 254) @Pattern(regexp = "[^\\s@]+@[^\\s@]+\\.[^\\s@]+") String email,
        @NotBlank @Size(min = 10, max = 5000) String message,
        @Size(max = 200) String website
    ) {
        ContactRequest {
            name = name == null ? null : name.trim();
            email = email == null ? null : email.trim();
            message = message == null ? null : message.trim();
        }
    }

    @PostMapping(value = "/api/contact", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Map<String, String>> send(@Valid @RequestBody ContactRequest contact, HttpServletRequest request) {
        if (contact.website() != null && !contact.website().isBlank()) return ResponseEntity.ok(SUCCESS);
        if (apiKey.isBlank() || from.isBlank() || to.isBlank()) {
            return failure(503, "The contact form is temporarily unavailable. Please try again later.");
        }
        if (!allow(request.getRemoteAddr())) {
            return ResponseEntity.status(429).header("Retry-After", "600")
                .body(Map.of("error", "You've sent a few messages recently. Please wait a little before trying again."));
        }
        try {
            client.post().uri("/emails").header("Authorization", "Bearer " + apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("from", from, "to", List.of(to), "reply_to", contact.email(),
                    "subject", "Career Compass message from " + contact.name(),
                    "text", contact.message() + "\n\nFrom: " + contact.name() + "\nReply to: " + contact.email()))
                .retrieve().toBodilessEntity();
            return ResponseEntity.ok(SUCCESS);
        } catch (RestClientException error) {
            // Keep credentials, provider responses, and visitor messages out of responses/logs.
            return failure(502, "Your message couldn't be sent right now. Please try again shortly.");
        }
    }

    private synchronized boolean allow(String ip) {
        long now = System.currentTimeMillis();
        attempts.entrySet().removeIf(entry -> now >= entry.getValue().expires());
        var attempt = attempts.getOrDefault(ip, new Attempt(0, now + WINDOW_MS));
        if (attempt.count() >= 5 || (!attempts.containsKey(ip) && attempts.size() >= 1000)) return false;
        attempts.put(ip, new Attempt(attempt.count() + 1, attempt.expires()));
        return true;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, String>> invalidInput() {
        return failure(400, "Enter your name, a valid email, and a message between 10 and 5,000 characters.");
    }

    private ResponseEntity<Map<String, String>> failure(int status, String error) {
        return ResponseEntity.status(status).body(Map.of("error", error));
    }
}
