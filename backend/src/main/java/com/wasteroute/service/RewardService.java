package com.wasteroute.service;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.*;
import com.wasteroute.entity.*;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.*;
import com.wasteroute.security.AuthUser;
import com.wasteroute.util.GeoUtil;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Points for verified work, and coupons from local shops to spend them on.
 * No cash is involved. Admins never earn points because they approve the work.
 */
@Service
public class RewardService {
    static final int REPORT_POINTS = 10, CHECK_IN_POINTS = 5, CLEAN_POINTS = 25, FAST_CLEAR_POINTS = 30;
    static final int REPORTS_PER_DAY = 3, CHECK_INS_PER_DAY = 8, FAKE_LIMIT = 3, FAST_CLEAR_MINUTES = 120;
    private static final double SAME_SPOT_KM = 0.05;
    private static final int PAIR_ALERT = 5, COUPON_DAYS = 30;
    private static final String CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    private final UserRepository users;
    private final PointEntryRepository entries;
    private final CouponRepository coupons;
    private final CouponClaimRepository claims;
    private final ComplaintRepository complaints;
    private final AlertService alerts;
    private final SecureRandom random = new SecureRandom();

    public RewardService(UserRepository users, PointEntryRepository entries, CouponRepository coupons,
                         CouponClaimRepository claims, ComplaintRepository complaints, AlertService alerts) {
        this.users = users;
        this.entries = entries;
        this.coupons = coupons;
        this.claims = claims;
        this.complaints = complaints;
        this.alerts = alerts;
    }

    // ----- earning (called inside the transaction of the work itself) -----

    private int award(User u, int points, String refKey, String note) {
        if (u == null || u.getRole() == Enums.Role.ADMIN || entries.existsByRefKey(refKey)) return 0;
        entries.save(new PointEntry(u, points, refKey, note));
        users.addPoints(u.getId(), points);
        return points;
    }

    public int forCheckIn(DumpLog log) {
        User u = log.getDriver();
        if (u == null || entries.countByUserIdAndRefKeyStartingWithAndCreatedAtGreaterThanEqual(
                u.getId(), "CHECKIN:", LocalDate.now().atStartOfDay()) >= CHECK_INS_PER_DAY) return 0;
        return award(u, CHECK_IN_POINTS, "CHECKIN:" + log.getId(), "Check-in at " + log.getPoint().getName());
    }

    /** Only when the point was red, was cleared within two hours, and is no longer red. */
    public int forClearing(Clearing c, boolean stillRed) {
        if (stillRed || c.getRedSince() == null
                || Duration.between(c.getRedSince(), LocalDateTime.now()).toMinutes() > FAST_CLEAR_MINUTES) return 0;
        return award(c.getClearedBy(), FAST_CLEAR_POINTS, "CLEAR:" + c.getId(), "Cleared " + c.getPoint().getName() + " in time");
    }

    public void forCleaning(Complaint c) {
        award(c.getCleanedBy(), CLEAN_POINTS, "CLEAN:" + c.getId(), "Cleaned report #" + c.getId());
    }

    /** Pays the citizen once their report is cleaned, or writes down why there are no points. */
    public void forReport(Complaint c) {
        if (c.getCitizenPoints() != null) return;
        User u = c.getUser();
        LocalDateTime day = c.getCreatedAt().toLocalDate().atStartOfDay();
        String no = null;
        if (complaints.countByUserIdAndRejectedAtIsNotNull(u.getId()) >= FAKE_LIMIT) {
            no = "Points are paused because " + FAKE_LIMIT + " of your reports were not real";
        } else if (sameSpotReportedEarlier(c)) {
            no = "This spot was already reported, so the first report got the points";
        } else if (complaints.countByUserIdAndCitizenPointsGreaterThanAndCreatedAtBetween(u.getId(), 0, day, day.plusDays(1)) >= REPORTS_PER_DAY) {
            no = "You already got points for " + REPORTS_PER_DAY + " reports that day";
        }
        c.setCitizenPoints(no != null ? 0 : award(u, REPORT_POINTS, "REPORT:" + c.getId(), "Report #" + c.getId() + " cleaned"));
        c.setPointsNote(no);
        warnIfSamePair(c);
    }

    private boolean sameSpotReportedEarlier(Complaint c) {
        return complaints.earlierNearby(c.getId(), c.getCreatedAt(), c.getCreatedAt().minusDays(1),
                        c.getLatitude() - 0.001, c.getLatitude() + 0.001).stream()
                .anyMatch(o -> GeoUtil.km(c.getLatitude(), c.getLongitude(), o.getLatitude(), o.getLongitude()) <= SAME_SPOT_KM);
    }

    /** The same citizen and driver closing many reports together may be working as a team to collect points. */
    private void warnIfSamePair(Complaint c) {
        if (c.getCleanedBy() == null) return;
        long n = complaints.countByUserIdAndCleanedByIdAndResolvedAtGreaterThanEqual(
                c.getUser().getId(), c.getCleanedBy().getId(), LocalDateTime.now().minusDays(7));
        if (n == PAIR_ALERT) {
            alerts.notifyAdmins(Enums.NotificationType.COMPLAINT, "Please check: " + c.getCleanedBy().getName() + " cleaned " + n
                    + " reports from " + c.getUser().getName() + " in 7 days");
        }
    }

    // ----- wallet and coupons -----

    @Transactional(readOnly = true)
    public WalletView wallet(AuthUser au) {
        User u = users.findById(au.id()).orElseThrow(() -> ApiException.notFound("User"));
        Double rating = null;
        long ratingCount = 0;
        Integer accuracy = null;
        boolean paused = false;
        List<EarnRule> rules = new ArrayList<>();
        if (u.getRole() == Enums.Role.CITIZEN) {
            long fake = complaints.countByUserIdAndRejectedAtIsNotNull(u.getId());
            long real = complaints.countByUserIdAndStatusAndRejectedAtIsNull(u.getId(), Enums.ComplaintStatus.RESOLVED);
            if (fake + real > 0) accuracy = (int) Math.round(100.0 * real / (fake + real));
            paused = fake >= FAKE_LIMIT;
            rules.add(new EarnRule(REPORT_POINTS, "Your report is real and gets cleaned (up to " + REPORTS_PER_DAY + " a day)"));
        } else {
            var r = complaints.rating(u.getId());
            rating = r.getAverage() == null ? null : Math.round(r.getAverage() * 10) / 10.0;
            ratingCount = r.getTotal();
            if (u.getRole() == Enums.Role.DRIVER) {
                rules.add(new EarnRule(CHECK_IN_POINTS, "Check in at a point with QR and GPS (up to " + CHECK_INS_PER_DAY + " a day)"));
            } else {
                rules.add(new EarnRule(FAST_CLEAR_POINTS, "Clear a red point within " + FAST_CLEAR_MINUTES / 60 + " hours"));
            }
            rules.add(new EarnRule(CLEAN_POINTS, "Clean a citizen report and add a photo"));
        }
        return new WalletView(u.getPointsBalance(), rating, ratingCount, accuracy, paused, rules,
                entries.findTop30ByUserIdOrderByCreatedAtDescIdDesc(u.getId()).stream().map(PointEntryView::of).toList(),
                claims.findByUserIdOrderByClaimedAtDesc(u.getId()).stream().map(ClaimView::of).toList());
    }

    @Transactional(readOnly = true)
    public List<CouponView> activeCoupons() {
        return coupons.findByActiveTrueOrderByCostPointsAsc().stream().map(CouponView::of).toList();
    }

    @Transactional
    public ClaimView claim(AuthUser au, Long couponId) {
        Coupon c = coupons.findById(couponId).orElseThrow(() -> ApiException.notFound("Coupon"));
        if (coupons.takeOne(couponId) == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "COUPON_FINISHED", "This coupon is finished");
        }
        // if this fails the whole transaction rolls back, so the coupon goes back into stock
        if (users.spendPoints(au.id(), c.getCostPoints()) == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "NOT_ENOUGH_POINTS", "You need " + c.getCostPoints() + " points for this coupon");
        }
        User u = users.getReferenceById(au.id());
        CouponClaim claim = claims.save(new CouponClaim(u, c, newCode(), LocalDateTime.now().plusDays(COUPON_DAYS)));
        entries.save(new PointEntry(u, -c.getCostPoints(), "COUPON:" + claim.getId(), "Coupon from " + c.getShopName()));
        return ClaimView.of(claim);
    }

    private String newCode() {
        StringBuilder s = new StringBuilder("WR-");
        for (int i = 0; i < 8; i++) s.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
        return s.toString();
    }

    /** Top ten of this month. Only the first name and an initial are shown to other users. */
    @Transactional(readOnly = true)
    public List<LeaderRow> leaderboard(AuthUser au, Enums.Role role) {
        var rows = entries.scores(role, LocalDate.now().withDayOfMonth(1).atStartOfDay(), PageRequest.of(0, 10));
        List<LeaderRow> out = new ArrayList<>();
        for (var r : rows) out.add(new LeaderRow(out.size() + 1, shortName(r.getName()), r.getTotal(), r.getUserId().equals(au.id())));
        return out;
    }

    private static String shortName(String name) {
        String[] p = name.trim().split("\\s+");
        return p.length == 1 ? p[0] : p[0] + " " + p[p.length - 1].charAt(0) + ".";
    }

    // ----- admin -----

    @Transactional(readOnly = true)
    public List<CouponView> allCoupons() { return coupons.findAllByOrderByCostPointsAsc().stream().map(CouponView::of).toList(); }

    @Transactional
    public CouponView createCoupon(Requests.NewCoupon r) {
        return CouponView.of(coupons.save(new Coupon(r.shopName().trim(), r.title().trim(), r.costPoints(), r.stock())));
    }

    @Transactional
    public CouponView updateCoupon(Long id, Requests.CouponUpdate r) {
        Coupon c = coupons.findById(id).orElseThrow(() -> ApiException.notFound("Coupon"));
        if (r.active() != null) c.setActive(r.active());
        if (r.stock() != null) c.setStock(r.stock());
        return CouponView.of(c);
    }

    @Transactional(readOnly = true)
    public List<ClaimView> recentClaims() { return claims.findTop100ByOrderByClaimedAtDesc().stream().map(ClaimView::of).toList(); }

    @Transactional
    public ClaimView useCode(String raw) {
        String code = raw.trim().toUpperCase();
        boolean ok = claims.markUsed(code, LocalDateTime.now()) == 1;
        CouponClaim c = claims.findByCode(code).orElseThrow(() -> ApiException.notFound("Coupon code"));
        if (!ok) {
            throw new ApiException(HttpStatus.CONFLICT, "CODE_NOT_VALID",
                    c.getUsedAt() != null ? "This code was already used" : "This code has expired");
        }
        return ClaimView.of(c);
    }
}
