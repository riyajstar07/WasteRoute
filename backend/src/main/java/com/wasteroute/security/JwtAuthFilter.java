package com.wasteroute.security;

import com.wasteroute.entity.Enums;
import com.wasteroute.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtUtil jwt;
    private final UserRepository users;

    public JwtAuthFilter(JwtUtil jwt, UserRepository users) {
        this.jwt = jwt;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            try {
                AuthUser au = jwt.parse(header.substring(7));
                // a blocked user loses access immediately, even with a valid token
                boolean active = users.findById(au.id()).map(u -> u.getStatus() == Enums.UserStatus.ACTIVE).orElse(false);
                if (active) {
                    var auth = new UsernamePasswordAuthenticationToken(au, null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + au.role().name())));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            } catch (Exception ignored) {
                // invalid or expired token: request continues unauthenticated and gets 401 if protected
            }
        }
        chain.doFilter(req, res);
    }
}
