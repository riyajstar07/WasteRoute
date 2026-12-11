package com.wasteroute.controller;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) { this.auth = auth; }

    @PostMapping("/login")
    public Views.AuthResponse login(@Valid @RequestBody Requests.Login req) { return auth.login(req); }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Views.AuthResponse register(@Valid @RequestBody Requests.Register req) { return auth.register(req); }

    @GetMapping("/me")
    public Views.UserView me(@AuthenticationPrincipal AuthUser au) { return auth.me(au); }

    @PutMapping("/password")
    public Map<String, Object> password(@AuthenticationPrincipal AuthUser au, @Valid @RequestBody Requests.ChangePassword req) {
        auth.changePassword(au, req);
        return Map.of("success", true, "message", "Password changed");
    }
}
