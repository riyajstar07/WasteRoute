package com.wasteroute.service;

import com.wasteroute.config.AppProperties;
import com.wasteroute.dto.Views.ClearingView;
import com.wasteroute.dto.Views.PointView;
import com.wasteroute.entity.*;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.ClearingRepository;
import com.wasteroute.repository.DumpPointRepository;
import com.wasteroute.security.AuthUser;
import com.wasteroute.util.GeoUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Comparator;
import java.util.List;

@Service
public class ClearingService {
    private final DumpPointRepository points;
    private final ClearingRepository clearings;
    private final PointService pointService;
    private final CurrentUserService current;
    private final StorageService storage;
    private final AppProperties props;
    private final RewardService rewards;

    public ClearingService(DumpPointRepository points, ClearingRepository clearings, PointService pointService,
                           CurrentUserService current, StorageService storage, AppProperties props,
                           RewardService rewards) {
        this.points = points;
        this.clearings = clearings;
        this.pointService = pointService;
        this.current = current;
        this.storage = storage;
        this.props = props;
        this.rewards = rewards;
    }

    /** Yellow and red points in the truck's zone: red first, then nearest. */
    @Transactional(readOnly = true)
    public List<PointView> pending(AuthUser au, Double lat, Double lng) {
        Vehicle truck = current.vehicle(au, Enums.VehicleType.TRUCK);
        Long zoneId = truck.getZone() == null ? null : truck.getZone().getId();
        return points.findByActiveTrue().stream()
                .filter(p -> zoneId == null || p.getZone() == null || zoneId.equals(p.getZone().getId()))
                .filter(p -> p.fillPercent() >= props.greenMax())
                .map(p -> pointService.view(p, lat, lng, false))
                .sorted(Comparator.comparing((PointView v) -> v.colour() != Enums.Colour.RED)
                        .thenComparing(v -> v.distanceKm() == null ? 0 : v.distanceKm()))
                .toList();
    }

    @Transactional
    public ClearingView clear(AuthUser au, Long pointId, Double clearedTons, MultipartFile photo) {
        Vehicle truck = current.vehicle(au, Enums.VehicleType.TRUCK);
        DumpPoint p = points.lockById(pointId).orElseThrow(() -> ApiException.notFound("Dumping point"));
        if (truck.getZone() != null && p.getZone() != null && !truck.getZone().getId().equals(p.getZone().getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "OUT_OF_ZONE", "This point is not in your zone");
        }
        if (p.getCurrentLoadTons() <= 0) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_EMPTY", "This point is already empty");
        }
        String photoUrl = storage.save(photo);
        double amount = clearedTons == null ? p.getCurrentLoadTons() : Math.min(clearedTons, p.getCurrentLoadTons());
        if (amount <= 0) throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Cleared amount must be more than 0");

        Clearing c = new Clearing();
        c.setPoint(p);
        c.setTruck(truck);
        c.setClearedBy(truck.getDriver());
        c.setClearedTons(amount);
        c.setPhotoUrl(photoUrl);
        c.setRedSince(p.getRedSince());
        clearings.save(c);

        p.setCurrentLoadTons(Math.max(0, p.getCurrentLoadTons() - amount));
        if (p.fillPercent() < props.redMin()) {
            p.setRedSince(null);
            p.setEscalated(false);
        }
        p.setExpectedFullAt(null);
        double fill = p.fillPercent();
        return new ClearingView(c.getId(), p.getId(), p.getName(), GeoUtil.round2(amount), GeoUtil.round2(p.getCurrentLoadTons()),
                pointService.colour(fill), photoUrl, c.getClearedAt(),
                rewards.forClearing(c, fill >= props.redMin()));
    }

    @Transactional(readOnly = true)
    public List<ClearingView> mine(AuthUser au) {
        return clearings.findByClearedByIdOrderByClearedAtDesc(au.id()).stream()
                .map(c -> new ClearingView(c.getId(), c.getPoint().getId(), c.getPoint().getName(), c.getClearedTons(), 0,
                        null, c.getPhotoUrl(), c.getClearedAt(), 0))
                .toList();
    }
}
