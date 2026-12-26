package com.wasteroute.service;

import com.wasteroute.config.AppProperties;
import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.DumpLogView;
import com.wasteroute.dto.Views.DumpView;
import com.wasteroute.entity.*;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.DumpLogRepository;
import com.wasteroute.repository.DumpPointRepository;
import com.wasteroute.security.AuthUser;
import com.wasteroute.util.GeoUtil;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class DumpService {
    private final DumpPointRepository points;
    private final DumpLogRepository logs;
    private final PointService pointService;
    private final ReservationService reservationService;
    private final CurrentUserService current;
    private final AlertService alerts;
    private final AppProperties props;
    private final RewardService rewards;
    private final PickupService pickups;

    public DumpService(DumpPointRepository points, DumpLogRepository logs, PointService pointService,
                       ReservationService reservationService, CurrentUserService current, AlertService alerts, AppProperties props,
                       RewardService rewards, PickupService pickups) {
        this.points = points;
        this.logs = logs;
        this.pointService = pointService;
        this.reservationService = reservationService;
        this.current = current;
        this.alerts = alerts;
        this.props = props;
        this.rewards = rewards;
        this.pickups = pickups;
    }

    /** QR check-in: verifies QR, distance, capacity; adds the load; raises truck alerts. One transaction. */
    @Transactional
    public DumpView checkIn(AuthUser au, Requests.Dump req) {
        DumpPoint found = points.findByQrToken(req.qrToken().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "INVALID_QR", "This QR code does not belong to any dumping point"));
        if (!found.isActive()) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "POINT_INACTIVE", "This point is closed");

        double meters = GeoUtil.km(req.latitude(), req.longitude(), found.getLatitude(), found.getLongitude()) * 1000;
        if (meters > props.checkinRadiusMeters()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "TOO_FAR",
                    "You are " + Math.round(meters) + " m away. Come within " + props.checkinRadiusMeters() + " m of the point.");
        }
        Vehicle van = current.vehicle(au, Enums.VehicleType.VAN);
        double load = req.loadTons() == null ? van.getCapacityTons() : req.loadTons();
        if (load > van.getCapacityTons()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "LOAD_EXCEEDS_CAPACITY",
                    "Load cannot be more than your van capacity (" + van.getCapacityTons() + " t)");
        }

        DumpPoint p = points.lockById(found.getId()).orElseThrow();
        Optional<Reservation> res = reservationService.activeFor(van);
        boolean ownHere = res.isPresent() && res.get().getPoint().getId().equals(p.getId());
        double free = p.getCapacityTons() - p.getCurrentLoadTons() - pointService.reserved(p)
                + (ownHere ? res.get().getLoadTons() : 0);
        if (load > free + 1e-9) {
            throw new ApiException(HttpStatus.CONFLICT, "NO_SPACE",
                    p.getName() + " has only " + GeoUtil.round2(Math.max(0, free)) + " t free",
                    pointService.nearestAvailable(p.getLatitude(), p.getLongitude(), load, 3, p.getId()));
        }

        double before = p.fillPercent();
        p.setCurrentLoadTons(p.getCurrentLoadTons() + load);
        double after = p.fillPercent();

        DumpLog log = new DumpLog();
        log.setPoint(p);
        log.setVehicle(van);
        log.setDriver(van.getDriver());
        log.setLoadTons(load);
        log.setLatitude(req.latitude());
        log.setLongitude(req.longitude());
        logs.save(log);

        // reservation here is now used; one at another point is cancelled (the van unloaded elsewhere)
        res.ifPresent(r -> r.setStatus(ownHere ? Enums.ReservationStatus.USED : Enums.ReservationStatus.CANCELLED));

        if (after >= props.redMin() && p.getRedSince() == null) p.setRedSince(LocalDateTime.now());
        if (before < 100 && after >= 100) {
            alerts.notifyTrucks(p, Enums.NotificationType.URGENT_ALERT, "URGENT: " + p.getName() + " is 100% full. Clear it now.");
        } else if (before < props.redMin() && after >= props.redMin()) {
            alerts.notifyTrucks(p, Enums.NotificationType.TRUCK_ALERT,
                    p.getName() + " is " + Math.round(after) + "% full. Please plan clearing.");
        }

        return new DumpView(log.getId(), p.getId(), p.getName(), load, GeoUtil.round2(p.getCurrentLoadTons()),
                (int) Math.round(after), pointService.colour(after), ownHere,
                "Unloaded " + load + " t at " + p.getName(), log.getDumpedAt(), rewards.forCheckIn(log), pickups.delivered(log));
    }

    @Transactional(readOnly = true)
    public List<DumpLogView> myTrips(AuthUser au, int page, int size) {
        return logs.findByDriverIdOrderByDumpedAtDesc(au.id(), PageRequest.of(page, Math.min(size, 100)))
                .map(DumpLogView::of).getContent();
    }

    @Transactional(readOnly = true)
    public List<DumpLogView> recent() {
        return logs.findTop200ByOrderByDumpedAtDesc().stream().map(DumpLogView::of).toList();
    }
}
