package com.wasteroute.controller;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.AiReply;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.AiService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
public class AiController {
    private final AiService ai;

    public AiController(AiService ai) { this.ai = ai; }

    @PostMapping("/command")
    public AiReply command(@AuthenticationPrincipal AuthUser au, @Valid @RequestBody Requests.AiCommand req) {
        return ai.command(au, req.text(), req.latitude(), req.longitude());
    }

    @PostMapping("/chat")
    public AiReply chat(@AuthenticationPrincipal AuthUser au, @Valid @RequestBody Requests.AiChat req) {
        return ai.chat(au, req.message(), req.latitude(), req.longitude());
    }

    @PostMapping(value = "/complaint-from-photo", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('CITIZEN')")
    public Map<String, Object> fromPhoto(@RequestParam MultipartFile photo) { return ai.complaintFromPhoto(photo); }

    @GetMapping("/admin-summary")
    @PreAuthorize("hasRole('ADMIN')")
    public AiReply summary() { return ai.adminSummary(); }
}
