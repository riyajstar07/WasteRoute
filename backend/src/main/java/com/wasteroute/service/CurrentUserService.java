package com.wasteroute.service;

import com.wasteroute.entity.Enums;
import com.wasteroute.entity.User;
import com.wasteroute.entity.Vehicle;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.UserRepository;
import com.wasteroute.repository.VehicleRepository;
import com.wasteroute.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {
    private final UserRepository users;
    private final VehicleRepository vehicles;

    public CurrentUserService(UserRepository users, VehicleRepository vehicles) {
        this.users = users;
        this.vehicles = vehicles;
    }

    public User user(AuthUser au) {
        return users.findById(au.id()).orElseThrow(() -> ApiException.notFound("User"));
    }

    /** The van or truck assigned to this driver / truck user. */
    public Vehicle vehicle(AuthUser au, Enums.VehicleType expected) {
        Vehicle v = vehicles.findFirstByDriverIdAndActiveTrue(au.id())
                .orElseThrow(() -> new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "VEHICLE_NOT_ASSIGNED",
                        "No vehicle is assigned to you. Please contact the admin."));
        if (v.getType() != expected) {
            throw new ApiException(HttpStatus.FORBIDDEN, "VEHICLE_NOT_OWNED", "Your vehicle type cannot do this");
        }
        return v;
    }
}
