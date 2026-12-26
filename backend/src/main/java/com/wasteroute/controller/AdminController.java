package com.wasteroute.controller;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.*;
import com.wasteroute.entity.Enums;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Everything under /admin, /dashboard and /reports needs the ADMIN role (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1")
public class AdminController {
    private final PointService points;
    private final AdminService admin;
    private final ComplaintService complaints;
    private final ReservationService reservations;
    private final DumpService dumps;
    private final DashboardService dashboard;

    public AdminController(PointService points, AdminService admin, ComplaintService complaints,
                           ReservationService reservations, DumpService dumps, DashboardService dashboard) {
        this.points = points;
        this.admin = admin;
        this.complaints = complaints;
        this.reservations = reservations;
        this.dumps = dumps;
        this.dashboard = dashboard;
    }

    // ----- points -----
    @GetMapping("/admin/points")
    public List<PointView> points() { return points.adminList(); }

    @PostMapping("/admin/points")
    @ResponseStatus(HttpStatus.CREATED)
    public PointView createPoint(@Valid @RequestBody Requests.Point r) { return points.create(r); }

    @PutMapping("/admin/points/{id}")
    public PointView updatePoint(@PathVariable Long id, @Valid @RequestBody Requests.Point r) { return points.update(id, r); }

    @PatchMapping("/admin/points/{id}/status")
    public PointView pointStatus(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        return points.setActive(id, Boolean.TRUE.equals(body.get("active")));
    }

    @PostMapping("/admin/points/{id}/qr/regenerate")
    public PointView regenerate(@PathVariable Long id) { return points.regenerateQr(id); }

    // ----- zones, vehicles, users -----
    @GetMapping("/admin/zones")
    public List<Map<String, Object>> zones() { return admin.zones(); }

    @PostMapping("/admin/zones")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createZone(@Valid @RequestBody Requests.Zone r) { return admin.createZone(r); }

    @GetMapping("/admin/vehicles")
    public List<VehicleView> vehicles() { return admin.vehicles(); }

    @PostMapping("/admin/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public VehicleView createVehicle(@Valid @RequestBody Requests.Vehicle r) { return admin.saveVehicle(null, r); }

    @PutMapping("/admin/vehicles/{id}")
    public VehicleView updateVehicle(@PathVariable Long id, @Valid @RequestBody Requests.Vehicle r) { return admin.saveVehicle(id, r); }

    @PatchMapping("/admin/vehicles/{id}/status")
    public VehicleView vehicleStatus(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        return admin.setVehicleActive(id, Boolean.TRUE.equals(body.get("active")));
    }

    @GetMapping("/admin/users")
    public List<UserView> users() { return admin.users(); }

    @PostMapping("/admin/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserView createUser(@Valid @RequestBody Requests.CreateUser r) { return admin.createUser(r); }

    @PatchMapping("/admin/users/{id}/status")
    public UserView userStatus(@AuthenticationPrincipal AuthUser au, @PathVariable Long id, @Valid @RequestBody Requests.UserStatus r) {
        return admin.setUserStatus(id, r.status(), au.id());
    }

    // ----- complaints, logs -----
    @GetMapping("/admin/complaints")
    public List<ComplaintView> complaints(@RequestParam(required = false) Enums.ComplaintStatus status) { return complaints.all(status); }

    @PatchMapping("/admin/complaints/{id}")
    public ComplaintView updateComplaint(@PathVariable Long id, @RequestBody Requests.ComplaintUpdate r) { return complaints.update(id, r); }

    @PostMapping("/admin/complaints/{id}/reject")
    public ComplaintView rejectComplaint(@PathVariable Long id) { return complaints.reject(id); }

    @GetMapping("/admin/reservations")
    public List<ReservationView> reservations() { return reservations.recent(); }

    @GetMapping("/admin/dumps")
    public List<DumpLogView> dumps() { return dumps.recent(); }

    // ----- dashboard and reports -----
    @GetMapping("/dashboard/summary")
    public Map<String, Object> summary() { return dashboard.summary(); }

    @GetMapping("/dashboard/daily-waste")
    public List<Map<String, Object>> daily(@RequestParam(defaultValue = "14") int days) {
        return dashboard.dailyWaste(Math.max(1, Math.min(days, 90)));
    }

    @GetMapping("/dashboard/busiest-points")
    public List<Map<String, Object>> busiest() { return dashboard.busiestPoints(); }

    @GetMapping("/reports/export")
    public ResponseEntity<String> export() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=wasteroute-dumps.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(dashboard.exportCsv());
    }
}
