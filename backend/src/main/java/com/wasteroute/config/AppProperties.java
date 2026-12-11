package com.wasteroute.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Business rules; change them in application.yml without touching code. */
@ConfigurationProperties(prefix = "wasteroute")
public record AppProperties(
        int greenMax,            // below this % = GREEN
        int redMin,              // from this % = RED, truck alerted
        int holdMinutes,         // reservation hold time
        int checkinRadiusMeters, // driver must be this close to the point
        int escalationMinutes,   // RED this long without clearing -> admin alert
        double searchRadiusKm,
        double demoLat,
        double demoLng,
        String uploadDir,
        String frontendOrigin,
        String jwtSecret,
        int jwtHours,
        String aiModel
) {}
