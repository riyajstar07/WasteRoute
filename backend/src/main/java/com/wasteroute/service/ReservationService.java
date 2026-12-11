package com.wasteroute.service;

import com.wasteroute.config.AppProperties;
import com.wasteroute.dto.Views.ReservationView;
import com.wasteroute.entity.*;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.DumpPointRepository;
import com.wasteroute.repository.ReservationRepository;
import com.wasteroute.security.AuthUser;
import com.wasteroute.util.GeoUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ReservationService {
    private final ReservationRepository reservations;
    private final DumpPointRepository points;
    private final PointService pointService;
    private final CurrentUserService current;
    private final AppProperties props;

    public ReservationService(ReservationRepository reservations, DumpPointRepository points, PointService pointService,
                              CurrentUserService current, AppProperties props) {
        this.reservations = reservations;
        this.points = points;
        this.pointService = pointService;
        this.current = current;
        this.props = props;
    }

    /** Reserve space equal to the van's capacity. The point row is locked so two vans cannot take the same space. */
    @Transactional
    public ReservationView reserve(AuthUser au, Long pointId) {
        Vehicle van = current.vehicle(au, Enums.VehicleType.VAN);
        Optional<Reservation> existing = activeFor(van);
        if (existing.isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_RESERVED",
                    "You already have a reservation at " + existing.get().getPoint().getName() + ". Cancel it first.");
        }
        DumpPoint p = points.lockById(pointId).orElseThrow(() -> ApiException.notFound("Dumping point"));
        if (!p.isActive()) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "POINT_INACTIVE", "This point is closed");
        double free = p.getCapacityTons() - p.getCurrentLoadTons() - pointService.reserved(p);
        if (free < van.getCapacityTons()) {
            var alternatives = pointService.nearestAvailable(p.getLatitude(), p.getLongitude(), van.getCapacityTons(), 3, p.getId());
            throw new ApiException(HttpStatus.CONFLICT, "NO_SPACE",
                    p.getName() + " has only " + GeoUtil.round2(Math.max(0, free)) + " t free; your van needs "
                            + van.getCapacityTons() + " t", alternatives);
        }
        Reservation r = new Reservation();
        r.setPoint(p);
        r.setVehicle(van);
        r.setLoadTons(van.getCapacityTons());
        r.setExpiresAt(LocalDateTime.now().plusMinutes(props.holdMinutes()));
        return ReservationView.of(reservations.save(r));
    }

    @Transactional
    public Optional<ReservationView> myActive(AuthUser au) {
        Vehicle van = current.vehicle(au, Enums.VehicleType.VAN);
        return activeFor(van).map(ReservationView::of);
    }

    @Transactional
    public void cancel(AuthUser au, Long id) {
        Reservation r = reservations.findById(id).orElseThrow(() -> ApiException.notFound("Reservation"));
        if (r.getVehicle().getDriver() == null || !r.getVehicle().getDriver().getId().equals(au.id())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "This is not your reservation");
        }
        if (r.getStatus() != Enums.ReservationStatus.ACTIVE) {
            throw new ApiException(HttpStatus.CONFLICT, "RESERVATION_NOT_ACTIVE", "This reservation is already " + r.getStatus());
        }
        r.setStatus(Enums.ReservationStatus.CANCELLED);
    }

    /** Active reservation of a vehicle; an overdue one is expired on the spot. */
    @Transactional
    public Optional<Reservation> activeFor(Vehicle v) {
        Optional<Reservation> r = reservations.findFirstByVehicleIdAndStatusOrderByCreatedAtDesc(v.getId(), Enums.ReservationStatus.ACTIVE);
        if (r.isPresent() && r.get().getExpiresAt().isBefore(LocalDateTime.now())) {
            r.get().setStatus(Enums.ReservationStatus.EXPIRED);
            return Optional.empty();
        }
        return r;
    }

    /** Called by the scheduler: releases space from reservations that ran out. */
    @Transactional
    public int expireOverdue() {
        List<Reservation> overdue = reservations.findByStatusAndExpiresAtBefore(Enums.ReservationStatus.ACTIVE, LocalDateTime.now());
        overdue.forEach(r -> r.setStatus(Enums.ReservationStatus.EXPIRED));
        return overdue.size();
    }

    @Transactional(readOnly = true)
    public List<ReservationView> recent() {
        return reservations.findTop100ByOrderByCreatedAtDesc().stream().map(ReservationView::of).toList();
    }
}
