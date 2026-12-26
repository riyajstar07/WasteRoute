package com.wasteroute.scheduler;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;

/**
 * Render's free plan stops a server after 15 minutes without a request, and the next visitor waits while it starts.
 * This calls our own public address every 10 minutes so that does not happen.
 * Render sets RENDER_EXTERNAL_URL by itself; anywhere else it is empty and nothing runs.
 */
@Component
public class KeepAwake {
    private static final Logger log = LoggerFactory.getLogger(KeepAwake.class);
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final String url;

    public KeepAwake(@Value("${RENDER_EXTERNAL_URL:}") String url) { this.url = url; }

    @Scheduled(fixedDelay = 600_000, initialDelay = 60_000)
    public void ping() {
        // Free hours are 750 a month and 31 full days need 744, so rest on the 31st to never run out.
        if (url.isBlank() || LocalDate.now().getDayOfMonth() == 31) return;
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(url + "/api/v1/public/config")).timeout(Duration.ofSeconds(30)).build();
            int status = http.send(req, HttpResponse.BodyHandlers.discarding()).statusCode();
            if (status != 200) log.warn("Keep-awake call returned {}", status);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            log.warn("Keep-awake call failed: {}", e.toString());
        }
    }
}
