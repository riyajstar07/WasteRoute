package com.wasteroute.service;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.AuthResponse;
import com.wasteroute.dto.Views.UserView;
import com.wasteroute.entity.Enums;
import com.wasteroute.entity.User;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.UserRepository;
import com.wasteroute.repository.VehicleRepository;
import com.wasteroute.security.AuthUser;
import com.wasteroute.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository users;
    private final VehicleRepository vehicles;
    private final PasswordEncoder encoder;
    private final JwtUtil jwt;

    public AuthService(UserRepository users, VehicleRepository vehicles, PasswordEncoder encoder, JwtUtil jwt) {
        this.users = users;
        this.vehicles = vehicles;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @Transactional(readOnly = true)
    public AuthResponse login(Requests.Login req) {
        User u = users.findByPhone(req.phone().trim())
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Wrong phone number or password"));
        if (u.getStatus() == Enums.UserStatus.BLOCKED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "USER_BLOCKED", "Your account is blocked. Contact the admin.");
        }
        return new AuthResponse(jwt.generate(u), view(u));
    }

    @Transactional
    public AuthResponse register(Requests.Register req) {
        if (users.existsByPhone(req.phone())) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PHONE", "This phone number is already registered");
        }
        User u = new User();
        u.setName(req.name().trim());
        u.setPhone(req.phone());
        u.setEmail(req.email());
        u.setPasswordHash(encoder.encode(req.password()));
        u.setRole(Enums.Role.CITIZEN);
        users.save(u);
        return new AuthResponse(jwt.generate(u), view(u));
    }

    @Transactional(readOnly = true)
    public UserView me(AuthUser au) {
        return view(users.findById(au.id()).orElseThrow(() -> ApiException.notFound("User")));
    }

    @Transactional
    public void changePassword(AuthUser au, Requests.ChangePassword req) {
        User u = users.findById(au.id()).orElseThrow(() -> ApiException.notFound("User"));
        if (!encoder.matches(req.oldPassword(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "WRONG_PASSWORD", "Old password is wrong");
        }
        u.setPasswordHash(encoder.encode(req.newPassword()));
    }

    public UserView view(User u) {
        return UserView.of(u, vehicles.findFirstByDriverIdAndActiveTrue(u.getId()).orElse(null));
    }
}
