package com.wasteroute.controller;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.DumpLogView;
import com.wasteroute.dto.Views.DumpView;
import com.wasteroute.dto.Views.ReservationView;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.DumpService;
import com.wasteroute.service.ReservationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@PreAuthorize("hasRole('DRIVER')")
public class DriverController {
    private final ReservationService reservations;
    private final DumpService dumps;

    public DriverController(ReservationService reservations, DumpService dumps) {
        this.reservations = reservations;
        this.dumps = dumps;
    }

    @PostMapping("/reservations")
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationView reserve(@AuthenticationPrincipal AuthUser au, @Valid @RequestBody Requests.Reserve req) {
        return reservations.reserve(au, req.pointId());
    }

    @GetMapping("/reservations/my-active")
    public ResponseEntity<ReservationView> myActive(@AuthenticationPrincipal AuthUser au) {
        return reservations.myActive(au).map(ResponseEntity::ok).orElse(ResponseEntity.noContent().build());
    }

    @DeleteMapping("/reservations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@AuthenticationPrincipal AuthUser au, @PathVariable Long id) {
        reservations.cancel(au, id);
    }

    @PostMapping("/dumps")
    @ResponseStatus(HttpStatus.CREATED)
    public DumpView checkIn(@AuthenticationPrincipal AuthUser au, @Valid @RequestBody Requests.Dump req) {
        return dumps.checkIn(au, req);
    }

    @GetMapping("/dumps/my")
    public List<DumpLogView> myTrips(@AuthenticationPrincipal AuthUser au,
                                     @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return dumps.myTrips(au, page, size);
    }
}
