package com.wasteroute.service;

import com.wasteroute.config.AppProperties;
import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.PointView;
import com.wasteroute.entity.DumpPoint;
import com.wasteroute.entity.Enums;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.DumpPointRepository;
import com.wasteroute.repository.ReservationRepository;
import com.wasteroute.repository.ZoneRepository;
import com.wasteroute.util.GeoUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;

@Service
public class PointService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final DumpPointRepository points;
    private final ReservationRepository reservations;
    private final ZoneRepository zones;
    private final AppProperties props;

    public PointService(DumpPointRepository points, ReservationRepository reservations, ZoneRepository zones, AppProperties props) {
        this.points = points;
        this.reservations = reservations;
        this.zones = zones;
        this.props = props;
    }

    public Enums.Colour colour(double fillPercent) {
        if (fillPercent < props.greenMax()) return Enums.Colour.GREEN;
        if (fillPercent < props.redMin()) return Enums.Colour.YELLOW;
        return Enums.Colour.RED;
    }

    /** free space = capacity - current load - space reserved by other vans. */
    public double reserved(DumpPoint p) {
        return reservations.sumActive(p.getId(), LocalDateTime.now());
    }

    public PointView view(DumpPoint p, Double lat, Double lng, boolean withQr) {
        double reserved = reserved(p);
        double free = Math.max(0, p.getCapacityTons() - p.getCurrentLoadTons() - reserved);
        double fill = p.fillPercent();
        Double dist = (lat == null || lng == null) ? null
                : GeoUtil.round2(GeoUtil.km(lat, lng, p.getLatitude(), p.getLongitude()));
        return new PointView(p.getId(), p.getName(), p.getAddress(), p.getLatitude(), p.getLongitude(),
                GeoUtil.round2(p.getCapacityTons()), GeoUtil.round2(p.getCurrentLoadTons()), GeoUtil.round2(reserved),
                GeoUtil.round2(free), (int) Math.round(fill), colour(fill), p.getExpectedFullAt(), p.getRedSince(),
                p.getZone() == null ? null : p.getZone().getId(), p.getZone() == null ? null : p.getZone().getName(),
                dist, p.isActive(), withQr ? p.getQrToken() : null);
    }

    @Transactional(readOnly = true)
    public List<PointView> list(Double lat, Double lng, Double radiusKm) {
        double r = radiusKm == null ? Double.MAX_VALUE : radiusKm;
        return points.findByActiveTrue().stream()
                .map(p -> view(p, lat, lng, false))
                .filter(v -> v.distanceKm() == null || v.distanceKm() <= r)
                .sorted(Comparator.comparing(v -> v.distanceKm() == null ? 0 : v.distanceKm()))
                .toList();
    }

    @Transactional(readOnly = true)
    public PointView get(Long id, Double lat, Double lng) {
        return view(points.findById(id).orElseThrow(() -> ApiException.notFound("Dumping point")), lat, lng, false);
    }

    /** Capacity-aware search: nearest points whose free space can take the whole load. */
    @Transactional(readOnly = true)
    public List<PointView> nearestAvailable(double lat, double lng, double load, int limit, Long excludePointId) {
        return points.findByActiveTrue().stream()
                .filter(p -> excludePointId == null || !p.getId().equals(excludePointId))
                .map(p -> view(p, lat, lng, false))
                .filter(v -> v.freeSpaceTons() >= load)
                .filter(v -> v.distanceKm() <= props.searchRadiusKm())
                .sorted(Comparator.comparing(PointView::distanceKm))
                .limit(limit)
                .toList();
    }

    // ---------- admin ----------
    @Transactional(readOnly = true)
    public List<PointView> adminList() {
        return points.findAll().stream().map(p -> view(p, null, null, true))
                .sorted(Comparator.comparing(PointView::id)).toList();
    }

    @Transactional
    public PointView create(Requests.Point r) {
        DumpPoint p = new DumpPoint();
        apply(p, r);
        p.setQrToken("TMP-" + newToken());
        points.save(p);
        p.setQrToken(tokenFor(p));
        return view(p, null, null, true);
    }

    @Transactional
    public PointView update(Long id, Requests.Point r) {
        DumpPoint p = points.findById(id).orElseThrow(() -> ApiException.notFound("Dumping point"));
        if (r.capacityTons() < p.getCurrentLoadTons()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "CAPACITY_TOO_LOW",
                    "Capacity cannot be less than the current load (" + GeoUtil.round2(p.getCurrentLoadTons()) + " t)");
        }
        apply(p, r);
        return view(p, null, null, true);
    }

    @Transactional
    public PointView setActive(Long id, boolean active) {
        DumpPoint p = points.findById(id).orElseThrow(() -> ApiException.notFound("Dumping point"));
        p.setActive(active);
        return view(p, null, null, true);
    }

    @Transactional
    public PointView regenerateQr(Long id) {
        DumpPoint p = points.findById(id).orElseThrow(() -> ApiException.notFound("Dumping point"));
        p.setQrToken(tokenFor(p));
        return view(p, null, null, true);
    }

    private void apply(DumpPoint p, Requests.Point r) {
        p.setName(r.name().trim());
        p.setAddress(r.address());
        p.setLatitude(r.latitude());
        p.setLongitude(r.longitude());
        p.setCapacityTons(r.capacityTons());
        p.setZone(r.zoneId() == null ? null : zones.findById(r.zoneId()).orElseThrow(() -> ApiException.notFound("Zone")));
    }

    public String tokenFor(DumpPoint p) {
        return "WR-P" + p.getId() + "-" + newToken();
    }

    private static String newToken() {
        byte[] b = new byte[3];
        RANDOM.nextBytes(b);
        return HexFormat.of().formatHex(b);
    }
}
