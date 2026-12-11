package com.wasteroute.controller;

import com.wasteroute.config.AppProperties;
import com.wasteroute.service.AiService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Settings the frontend needs before login (map centre, rules, whether AI is on). */
@RestController
@RequestMapping("/api/v1/public")
public class PublicController {
    private final AppProperties props;
    private final AiService ai;

    public PublicController(AppProperties props, AiService ai) {
        this.props = props;
        this.ai = ai;
    }

    @GetMapping("/config")
    public Map<String, Object> config() {
        return Map.of("demoLat", props.demoLat(), "demoLng", props.demoLng(), "greenMax", props.greenMax(),
                "redMin", props.redMin(), "holdMinutes", props.holdMinutes(), "checkinRadiusMeters", props.checkinRadiusMeters(),
                "escalationMinutes", props.escalationMinutes(), "aiEnabled", ai.aiEnabled());
    }
}
