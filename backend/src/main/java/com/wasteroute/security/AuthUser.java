package com.wasteroute.security;

import com.wasteroute.entity.Enums;

/** The signed-in user, taken from the JWT. */
public record AuthUser(Long id, String name, Enums.Role role) {}
