package com.wasteroute.service;

import com.wasteroute.config.AppProperties;
import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.*;
import com.wasteroute.entity.*;
import com.wasteroute.entity.Pickup.Status;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.ClearingRepository;
import com.wasteroute.repository.PickupRepository;
import com.wasteroute.repository.SiteRepository;
import com.wasteroute.security.AuthUser;
import com.wasteroute.util.GeoUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

/** Waste picked up at a society's or hotel's gate, and its record from the gate to the dumping point. */
@Service
public class PickupService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Set<String> KINDS = Set.of("SOCIETY", "HOTEL", "HOSPITAL", "SCHOOL", "OFFICE", "OTHER");
    private static final List<Status> OPEN = List.of(Status.REQUESTED, Status.ACCEPTED, Status.COLLECTED);
    private static final int MAX_WRONG_CODES = 5;

    private final SiteRepository sites;
    private final PickupRepository pickups;
    private final ClearingRepository clearings;
    private final CurrentUserService current;
    private final StorageService storage;
    private final AlertService alerts;
    private final AppProperties props;

    public PickupService(SiteRepository sites, PickupRepository pickups, ClearingRepository clearings, CurrentUserService current,
                         StorageService storage, AlertService alerts, AppProperties props) {
        this.sites = sites;
        this.pickups = pickups;
        this.clearings = clearings;
        this.current = current;
        this.storage = storage;
        this.alerts = alerts;
        this.props = props;
    }

    // ---------- the society, hotel or office ----------
    @Transactional(readOnly = true)
    public Optional<SiteView> mySite(AuthUser au) {
        return sites.findByUserId(au.id()).map(SiteView::of);
    }

    @Transactional
    public SiteView saveSite(AuthUser au, Requests.Site r) {
        if (!KINDS.contains(r.kind())) throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Choose what kind of place it is");
        Site s = sites.findByUserId(au.id()).orElseGet(Site::new);
        boolean isNew = s.getId() == null;
        if (isNew) s.setUser(current.user(au));
        s.setName(r.name().trim());
        s.setKind(r.kind());
        s.setAddress(r.address().trim());
        s.setLatitude(r.latitude());
        s.setLongitude(r.longitude());
        sites.saveAndFlush(s);
        if (isNew) alerts.notifyAdmins(Enums.NotificationType.INFO, "New pickup site added: " + s.getName());
        return SiteView.of(s);
    }

    @Transactional
    public PickupView request(AuthUser au, Requests.PickupRequest r) {
        Site s = site(au);
        if (pickups.findBySiteIdAndStatusInOrderByIdDesc(s.getId(), OPEN).stream().anyMatch(p -> p.getStatus() != Status.COLLECTED)) {
            throw new ApiException(HttpStatus.CONFLICT, "PICKUP_OPEN", "You already have a pickup waiting");
        }
        Pickup p = new Pickup();
        p.setSite(s);
        p.setEstimatedKg(r.estimatedKg());
        p.setNote(r.note());
        p.setCode(newCode());
        byte[] b = new byte[16];
        RANDOM.nextBytes(b);
        p.setToken(HexFormat.of().formatHex(b));
        return PickupView.forSite(pickups.save(p));
    }

    @Transactional(readOnly = true)
    public List<PickupView> open(AuthUser au) {
        return sites.findByUserId(au.id())
                .map(s -> pickups.findBySiteIdAndStatusInOrderByIdDesc(s.getId(), OPEN).stream().map(PickupView::forSite).toList())
                .orElse(List.of());
    }

    @Transactional
    public void cancel(AuthUser au, Long id) {
        Pickup p = lock(id);
        if (!p.getSite().getUser().getId().equals(au.id())) throw notYours();
        if (p.getStatus() != Status.REQUESTED && p.getStatus() != Status.ACCEPTED) throw changed();
        if (p.getVehicle() != null) {
            alerts.notify(p.getVehicle().getDriver(), Enums.NotificationType.INFO, p.getSite().getName() + " cancelled pickup #" + id);
        }
        p.setStatus(Status.CANCELLED);
    }

    /** All waste collected from this site in one month. */
    @Transactional(readOnly = true)
    public RegisterView register(AuthUser au, YearMonth month) {
        Site s = site(au);
        var rows = pickups.findBySiteIdAndCollectedAtGreaterThanEqualAndCollectedAtLessThanOrderByCollectedAt(
                s.getId(), month.atDay(1).atStartOfDay(), month.plusMonths(1).atDay(1).atStartOfDay());
        double wet = 0, dry = 0, sanitary = 0, special = 0;
        for (Pickup p : rows) {
            wet += p.getWetKg();
            dry += p.getDryKg();
            sanitary += p.getSanitaryKg();
            special += p.getSpecialKg();
        }
        return new RegisterView(SiteView.of(s), month.toString(), GeoUtil.round2(wet), GeoUtil.round2(dry), GeoUtil.round2(sanitary),
                GeoUtil.round2(special), GeoUtil.round2(wet + dry + sanitary + special), rows.stream().map(PickupView::forSite).toList());
    }

    // ---------- the van ----------
    /** This van's own pickups first, then requests nobody has taken, nearest first. */
    @Transactional(readOnly = true)
    public List<PickupView> forDriver(AuthUser au, double lat, double lng) {
        Vehicle van = current.vehicle(au, Enums.VehicleType.VAN);
        List<PickupView> list = new ArrayList<>(pickups.findByVehicleIdAndStatusInOrderById(van.getId(), List.of(Status.ACCEPTED, Status.COLLECTED))
                .stream().map(p -> PickupView.forDriver(p, km(p, lat, lng))).toList());
        pickups.findTop50ByStatusOrderById(Status.REQUESTED).stream().map(p -> PickupView.forDriver(p, km(p, lat, lng)))
                .sorted(Comparator.comparing(PickupView::distanceKm)).forEach(list::add);
        return list;
    }

    @Transactional
    public PickupView accept(AuthUser au, Long id) {
        Vehicle van = current.vehicle(au, Enums.VehicleType.VAN);
        Pickup p = lock(id);
        if (p.getStatus() != Status.REQUESTED) throw new ApiException(HttpStatus.CONFLICT, "PICKUP_TAKEN", "Another van has taken this pickup");
        p.setVehicle(van);
        p.setStatus(Status.ACCEPTED);
        alerts.notify(p.getSite().getUser(), Enums.NotificationType.INFO, "Van " + van.getRegNumber() + " is coming for pickup #" + id);
        return PickupView.forDriver(p, null);
    }

    /** The driver cannot come after all, so other vans see the request again. */
    @Transactional
    public void release(AuthUser au, Long id) {
        Pickup p = lockMine(au, id);
        if (p.getStatus() != Status.ACCEPTED) throw changed();
        alerts.notify(p.getSite().getUser(), Enums.NotificationType.INFO,
                "Van " + p.getVehicle().getRegNumber() + " cannot come for pickup #" + id + ". Other vans can see it now.");
        reopen(p);
    }

    /** At the gate: right place, right code, a photo, and weights that fit in the van. Wrong codes are counted, so no rollback for them. */
    @Transactional(noRollbackFor = ApiException.class)
    public PickupView collect(AuthUser au, Long id, Requests.PickupCollect r, MultipartFile photo) {
        Pickup p = lockMine(au, id);
        if (p.getStatus() != Status.ACCEPTED) throw changed();
        Site s = p.getSite();
        double meters = GeoUtil.km(r.latitude(), r.longitude(), s.getLatitude(), s.getLongitude()) * 1000;
        if (meters > props.checkinRadiusMeters()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "TOO_FAR",
                    "You are " + Math.round(meters) + " m away. Come within " + props.checkinRadiusMeters() + " m of the gate.");
        }
        double total = r.wetKg() + r.dryKg() + r.sanitaryKg() + r.specialKg();
        if (total <= 0) throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Enter the weight of the waste");
        double onBoard = pickups.lockOnBoard(p.getVehicle().getId()).stream().mapToDouble(Pickup::totalKg).sum();
        double room = p.getVehicle().getCapacityTons() * 1000 - onBoard;
        if (total > room + 1e-6) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "LOAD_EXCEEDS_CAPACITY",
                    "Your van has room for " + Math.round(Math.max(0, room)) + " kg only. Unload first.");
        }
        if (photo == null || photo.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Photo is required");
        if (!p.getCode().equals(r.code())) {
            p.setWrongCodes(p.getWrongCodes() + 1);
            if (p.getWrongCodes() >= MAX_WRONG_CODES) {
                alerts.notifyAdmins(Enums.NotificationType.INFO, "Van " + p.getVehicle().getRegNumber() + " entered a wrong code "
                        + MAX_WRONG_CODES + " times for pickup #" + id + " at " + s.getName());
                reopen(p);
                throw new ApiException(HttpStatus.CONFLICT, "TOO_MANY_WRONG_CODES", "Too many wrong codes. This pickup was taken off your list.");
            }
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "WRONG_CODE", "Wrong code. Ask at the gate for the 4-digit code.");
        }
        p.setPhotoUrl(storage.save(photo));
        p.setWetKg(r.wetKg());
        p.setDryKg(r.dryKg());
        p.setSanitaryKg(r.sanitaryKg());
        p.setSpecialKg(r.specialKg());
        p.setStatus(Status.COLLECTED);
        p.setCollectedAt(LocalDateTime.now());
        alerts.notify(s.getUser(), Enums.NotificationType.INFO, "Pickup #" + id + ": " + GeoUtil.round2(total) + " kg collected by van " + p.getVehicle().getRegNumber());
        return PickupView.forDriver(p, null);
    }

    /**
     * The van has just unloaded at a dumping point. Links the pickups on board to that check-in, oldest first,
     * as far as the unloaded weight covers them. Runs inside the check-in transaction.
     */
    public int delivered(DumpLog log) {
        double kg = log.getLoadTons() * 1000;
        int count = 0;
        for (Pickup p : pickups.lockOnBoard(log.getVehicle().getId())) {
            if (p.totalKg() > kg + 1e-6) break;
            kg -= p.totalKg();
            p.setDumpLog(log);
            p.setStatus(Status.DELIVERED);
            count++;
            alerts.notify(p.getSite().getUser(), Enums.NotificationType.INFO, "Waste from pickup #" + p.getId() + " was unloaded at " + log.getPoint().getName());
        }
        return count;
    }

    // ---------- anyone with the receipt link ----------
    @Transactional(readOnly = true)
    public ReceiptView receipt(String token) {
        Pickup p = pickups.findByToken(token).filter(x -> x.getCollectedAt() != null).orElseThrow(() -> ApiException.notFound("Receipt"));
        DumpLog d = p.getDumpLog();
        Clearing c = d == null ? null : clearings.findFirstByPointIdAndClearedAtGreaterThanEqualOrderByClearedAt(d.getPoint().getId(), d.getDumpedAt()).orElse(null);
        return new ReceiptView(p.getId(), p.getSite().getName(), p.getSite().getAddress(), p.getVehicle().getRegNumber(), p.getWetKg(), p.getDryKg(),
                p.getSanitaryKg(), p.getSpecialKg(), GeoUtil.round2(p.totalKg()), p.getPhotoUrl(), p.getCollectedAt(),
                d == null ? null : d.getPoint().getName(), d == null ? null : d.getDumpedAt(),
                c == null || c.getTruck() == null ? null : c.getTruck().getRegNumber(), c == null ? null : c.getClearedAt());
    }

    private Site site(AuthUser au) {
        return sites.findByUserId(au.id()).orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, "NO_SITE", "Add your society or hotel first"));
    }

    private Pickup lock(Long id) {
        return pickups.lockById(id).orElseThrow(() -> ApiException.notFound("Pickup"));
    }

    private Pickup lockMine(AuthUser au, Long id) {
        Vehicle van = current.vehicle(au, Enums.VehicleType.VAN);
        Pickup p = lock(id);
        if (p.getVehicle() == null || !p.getVehicle().getId().equals(van.getId())) throw notYours();
        return p;
    }

    private void reopen(Pickup p) {
        p.setVehicle(null);
        p.setWrongCodes(0);
        p.setCode(newCode());
        p.setStatus(Status.REQUESTED);
    }

    private static double km(Pickup p, double lat, double lng) {
        return GeoUtil.round2(GeoUtil.km(lat, lng, p.getSite().getLatitude(), p.getSite().getLongitude()));
    }

    private static String newCode() { return String.format("%04d", RANDOM.nextInt(10_000)); }
    private static ApiException notYours() { return new ApiException(HttpStatus.FORBIDDEN, "NOT_YOUR_PICKUP", "This pickup is not yours"); }
    private static ApiException changed() { return new ApiException(HttpStatus.CONFLICT, "PICKUP_CHANGED", "This pickup has already moved on. Refresh the page."); }
}
