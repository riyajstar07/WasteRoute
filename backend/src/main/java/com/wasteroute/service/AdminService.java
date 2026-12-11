package com.wasteroute.service;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.UserView;
import com.wasteroute.dto.Views.VehicleView;
import com.wasteroute.entity.*;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.UserRepository;
import com.wasteroute.repository.VehicleRepository;
import com.wasteroute.repository.ZoneRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

/** Master data: zones, vehicles and staff accounts. */
@Service
public class AdminService {
    private final ZoneRepository zones;
    private final VehicleRepository vehicles;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuthService auth;

    public AdminService(ZoneRepository zones, VehicleRepository vehicles, UserRepository users, PasswordEncoder encoder, AuthService auth) {
        this.zones = zones;
        this.vehicles = vehicles;
        this.users = users;
        this.encoder = encoder;
        this.auth = auth;
    }

    public List<Map<String, Object>> zones() {
        return zones.findAll().stream().map(z -> Map.<String, Object>of("id", z.getId(), "name", z.getName())).toList();
    }

    @Transactional
    public Map<String, Object> createZone(Requests.Zone r) {
        if (zones.existsByName(r.name().trim())) throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_ZONE", "Zone already exists");
        Zone z = zones.save(new Zone(r.name().trim()));
        return Map.of("id", z.getId(), "name", z.getName());
    }

    @Transactional(readOnly = true)
    public List<VehicleView> vehicles() {
        return vehicles.findAll().stream().sorted(Comparator.comparing(Vehicle::getId)).map(VehicleView::of).toList();
    }

    @Transactional
    public VehicleView saveVehicle(Long id, Requests.Vehicle r) {
        Vehicle v = id == null ? new Vehicle() : vehicles.findById(id).orElseThrow(() -> ApiException.notFound("Vehicle"));
        if (id == null && vehicles.existsByRegNumber(r.regNumber().trim().toUpperCase())) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_VEHICLE", "This vehicle number already exists");
        }
        v.setRegNumber(r.regNumber().trim().toUpperCase());
        v.setType(r.type());
        v.setCapacityTons(r.capacityTons());
        v.setZone(r.zoneId() == null ? null : zones.findById(r.zoneId()).orElseThrow(() -> ApiException.notFound("Zone")));
        if (r.driverId() != null) {
            User d = users.findById(r.driverId()).orElseThrow(() -> ApiException.notFound("Driver"));
            Enums.Role need = r.type() == Enums.VehicleType.VAN ? Enums.Role.DRIVER : Enums.Role.TRUCK;
            if (d.getRole() != need) {
                throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "WRONG_ROLE", "A " + r.type() + " needs a " + need + " user");
            }
            vehicles.findFirstByDriverIdAndActiveTrue(d.getId())
                    .filter(other -> !other.getId().equals(v.getId()))
                    .ifPresent(other -> { throw new ApiException(HttpStatus.CONFLICT, "DRIVER_BUSY",
                            d.getName() + " already drives " + other.getRegNumber()); });
            v.setDriver(d);
        } else {
            v.setDriver(null);
        }
        return VehicleView.of(vehicles.save(v));
    }

    @Transactional
    public VehicleView setVehicleActive(Long id, boolean active) {
        Vehicle v = vehicles.findById(id).orElseThrow(() -> ApiException.notFound("Vehicle"));
        v.setActive(active);
        return VehicleView.of(v);
    }

    @Transactional(readOnly = true)
    public List<UserView> users() {
        return users.findAll().stream().sorted(Comparator.comparing(User::getId)).map(auth::view).toList();
    }

    @Transactional
    public UserView createUser(Requests.CreateUser r) {
        if (users.existsByPhone(r.phone())) throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PHONE", "Phone already registered");
        User u = new User();
        u.setName(r.name().trim());
        u.setPhone(r.phone());
        u.setPasswordHash(encoder.encode(r.password()));
        u.setRole(r.role());
        u.setZone(r.zoneId() == null ? null : zones.findById(r.zoneId()).orElseThrow(() -> ApiException.notFound("Zone")));
        return auth.view(users.save(u));
    }

    @Transactional
    public UserView setUserStatus(Long id, Enums.UserStatus status, Long currentAdminId) {
        if (id.equals(currentAdminId)) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "SELF_BLOCK", "You cannot block yourself");
        User u = users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
        u.setStatus(status);
        return auth.view(u);
    }
}
