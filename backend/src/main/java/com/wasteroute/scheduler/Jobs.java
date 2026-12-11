package com.wasteroute.scheduler;

import com.wasteroute.config.AppProperties;
import com.wasteroute.entity.DumpPoint;
import com.wasteroute.entity.Enums;
import com.wasteroute.repository.DumpLogRepository;
import com.wasteroute.repository.DumpPointRepository;
import com.wasteroute.service.AlertService;
import com.wasteroute.service.ReservationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

/** Background jobs. Each one only touches rows that still match its condition, so re-running is safe. */
@Component
public class Jobs {
    private static final Logger log = LoggerFactory.getLogger(Jobs.class);
    private final ReservationService reservations;
    private final DumpPointRepository points;
    private final DumpLogRepository logs;
    private final AlertService alerts;
    private final AppProperties props;

    public Jobs(ReservationService reservations, DumpPointRepository points, DumpLogRepository logs,
                AlertService alerts, AppProperties props) {
        this.reservations = reservations;
        this.points = points;
        this.logs = logs;
        this.alerts = alerts;
        this.props = props;
    }

    /** Every 30 s: reservations past their time become EXPIRED and their space is free again. */
    @Scheduled(fixedDelay = 30_000, initialDelay = 5_000)
    public void expireReservations() {
        int n = reservations.expireOverdue();
        if (n > 0) log.info("Expired {} reservation(s)", n);
    }

    /** Every 5 min: fill rate over the last 24 h -> expected "full by" time. */
    @Scheduled(fixedDelay = 300_000, initialDelay = 15_000)
    @Transactional
    public void predict() {
        LocalDateTime now = LocalDateTime.now();
        for (DumpPoint p : points.findByActiveTrue()) {
            double ratePerHour = logs.sumSince(p.getId(), now.minusHours(24)) / 24.0;
            double free = p.getCapacityTons() - p.getCurrentLoadTons();
            if (free <= 0) {
                p.setExpectedFullAt(now);
            } else if (ratePerHour < 0.01) {
                p.setExpectedFullAt(null);
            } else {
                long minutes = Math.round(free / ratePerHour * 60);
                p.setExpectedFullAt(minutes > 7 * 24 * 60 ? null : now.plusMinutes(minutes).withSecond(0).withNano(0));
            }
        }
    }

    /** Every minute: a point RED for too long without clearing is escalated to the admin, once. */
    @Scheduled(fixedDelay = 60_000, initialDelay = 8_000)
    @Transactional
    public void escalate() {
        LocalDateTime before = LocalDateTime.now().minusMinutes(props.escalationMinutes());
        for (DumpPoint p : points.findToEscalate(before)) {
            long hours = Duration.between(p.getRedSince(), LocalDateTime.now()).toMinutes();
            String zone = p.getZone() == null ? "" : " (" + p.getZone().getName() + ")";
            alerts.notifyAdmins(Enums.NotificationType.ESCALATION, "ESCALATION: " + p.getName() + zone
                    + " has been RED for " + (hours / 60) + " h " + (hours % 60) + " min and is not cleared.");
            alerts.notifyTrucks(p, Enums.NotificationType.URGENT_ALERT, "Reminder: " + p.getName() + " is still not cleared. Admin has been alerted.");
            p.setEscalated(true);
        }
    }
}
