package com.wasteroute;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class WasteRouteApplication {
    public static void main(String[] args) {
        SpringApplication.run(WasteRouteApplication.class, args);
    }
}
