package com.wasteroute.dto;

import com.wasteroute.entity.*;

import java.time.LocalDateTime;

/** Response bodies. Entities are never returned directly. */
public final class Views {
    private Views() {}

    public record UserView(Long id, String name, String phone, String email, Enums.Role role,
                           Long zoneId, String zoneName, Enums.UserStatus status, VehicleView vehicle) {
        public static UserView of(User u, Vehicle v) {
            return new UserView(u.getId(), u.getName(), u.getPhone(), u.getEmail(), u.getRole(),
                    u.getZone() == null ? null : u.getZone().getId(),
                    u.getZone() == null ? null : u.getZone().getName(), u.getStatus(),
                    v == null ? null : VehicleView.of(v));
        }
    }

    public record AuthResponse(String token, UserView user) {}

    public record VehicleView(Long id, String regNumber, Enums.VehicleType type, double capacityTons,
                              Long driverId, String driverName, Long zoneId, String zoneName, boolean active) {
        public static VehicleView of(Vehicle v) {
            return new VehicleView(v.getId(), v.getRegNumber(), v.getType(), v.getCapacityTons(),
                    v.getDriver() == null ? null : v.getDriver().getId(),
                    v.getDriver() == null ? null : v.getDriver().getName(),
                    v.getZone() == null ? null : v.getZone().getId(),
                    v.getZone() == null ? null : v.getZone().getName(), v.isActive());
        }
    }

    public record PointView(Long id, String name, String address, double latitude, double longitude,
                            double capacityTons, double currentLoadTons, double reservedTons, double freeSpaceTons,
                            int fillPercent, Enums.Colour colour, LocalDateTime expectedFullAt, LocalDateTime redSince,
                            Long zoneId, String zoneName, Double distanceKm, boolean active, String qrToken) {}

    public record ReservationView(Long id, Long pointId, String pointName, double pointLatitude, double pointLongitude,
                                  String vehicle, double loadTons, LocalDateTime createdAt, LocalDateTime expiresAt,
                                  long secondsLeft, Enums.ReservationStatus status) {
        public static ReservationView of(Reservation r) {
            long left = Math.max(0, java.time.Duration.between(LocalDateTime.now(), r.getExpiresAt()).getSeconds());
            return new ReservationView(r.getId(), r.getPoint().getId(), r.getPoint().getName(),
                    r.getPoint().getLatitude(), r.getPoint().getLongitude(), r.getVehicle().getRegNumber(),
                    r.getLoadTons(), r.getCreatedAt(), r.getExpiresAt(),
                    r.getStatus() == Enums.ReservationStatus.ACTIVE ? left : 0, r.getStatus());
        }
    }

    public record DumpView(Long dumpId, Long pointId, String pointName, double loadTons, double newLoadTons,
                           int fillPercent, Enums.Colour colour, boolean reservationUsed, String message,
                           LocalDateTime dumpedAt, int pointsEarned, int pickupsDelivered) {}

    public record DumpLogView(Long id, String pointName, String vehicle, String driver, double loadTons, LocalDateTime dumpedAt) {
        public static DumpLogView of(DumpLog d) {
            return new DumpLogView(d.getId(), d.getPoint().getName(),
                    d.getVehicle() == null ? null : d.getVehicle().getRegNumber(),
                    d.getDriver() == null ? null : d.getDriver().getName(), d.getLoadTons(), d.getDumpedAt());
        }
    }

    public record ClearingView(Long clearingId, Long pointId, String pointName, double clearedTons, double newLoadTons,
                               Enums.Colour colour, String photoUrl, LocalDateTime clearedAt, int pointsEarned) {}

    public record ComplaintView(Long id, Long userId, String userName, double latitude, double longitude, String photoUrl,
                                String description, String wasteType, String size, Enums.ComplaintStatus status,
                                Long assignedVehicleId, String assignedVehicle, LocalDateTime createdAt, LocalDateTime resolvedAt,
                                String cleanedPhotoUrl, boolean rejected, boolean canRate, Integer stars,
                                Integer citizenPoints, String pointsNote) {
        public static ComplaintView of(Complaint c) {
            return new ComplaintView(c.getId(), c.getUser().getId(), c.getUser().getName(), c.getLatitude(), c.getLongitude(),
                    c.getPhotoUrl(), c.getDescription(), c.getWasteType(), c.getSize(), c.getStatus(),
                    c.getAssignedVehicle() == null ? null : c.getAssignedVehicle().getId(),
                    c.getAssignedVehicle() == null ? null : c.getAssignedVehicle().getRegNumber(),
                    c.getCreatedAt(), c.getResolvedAt(), c.getCleanedPhotoUrl(), c.getRejectedAt() != null,
                    c.getCleanedBy() != null && c.getStars() == null, c.getStars(), c.getCitizenPoints(), c.getPointsNote());
        }
    }

    public record SiteView(Long id, String name, String kind, String address, double latitude, double longitude) {
        public static SiteView of(Site s) {
            return new SiteView(s.getId(), s.getName(), s.getKind(), s.getAddress(), s.getLatitude(), s.getLongitude());
        }
    }

    /** code and token are only for the site. The driver has to ask for the code at the gate. */
    public record PickupView(Long id, Pickup.Status status, SiteView site, double estimatedKg, String note, String code, String token,
                             String vehicle, double wetKg, double dryKg, double sanitaryKg, double specialKg, double totalKg,
                             String photoUrl, LocalDateTime requestedAt, LocalDateTime collectedAt, String pointName,
                             LocalDateTime deliveredAt, Double distanceKm) {
        public static PickupView forSite(Pickup p) { return of(p, true, null); }
        public static PickupView forDriver(Pickup p, Double distanceKm) { return of(p, false, distanceKm); }

        private static PickupView of(Pickup p, boolean secret, Double distanceKm) {
            DumpLog d = p.getDumpLog();
            return new PickupView(p.getId(), p.getStatus(), SiteView.of(p.getSite()), p.getEstimatedKg(), p.getNote(),
                    secret ? p.getCode() : null, secret ? p.getToken() : null,
                    p.getVehicle() == null ? null : p.getVehicle().getRegNumber(), p.getWetKg(), p.getDryKg(), p.getSanitaryKg(), p.getSpecialKg(),
                    com.wasteroute.util.GeoUtil.round2(p.totalKg()), p.getPhotoUrl(), p.getRequestedAt(), p.getCollectedAt(),
                    d == null ? null : d.getPoint().getName(), d == null ? null : d.getDumpedAt(), distanceKm);
        }
    }

    public record RegisterView(SiteView site, String month, double wetKg, double dryKg, double sanitaryKg, double specialKg, double totalKg,
                               java.util.List<PickupView> rows) {}

    /** Public, so it has no names of people. clearedAt is the first clearing of that point after the van unloaded there. */
    public record ReceiptView(Long id, String siteName, String siteAddress, String vehicle, double wetKg, double dryKg, double sanitaryKg,
                              double specialKg, double totalKg, String photoUrl, LocalDateTime collectedAt, String pointName,
                              LocalDateTime deliveredAt, String truck, LocalDateTime clearedAt) {}

    public record NotificationView(Long id, Enums.NotificationType type, String message, boolean read, LocalDateTime createdAt) {
        public static NotificationView of(Notification n) {
            return new NotificationView(n.getId(), n.getType(), n.getMessage(), n.isRead(), n.getCreatedAt());
        }
    }

    public record PointEntryView(Long id, int points, String note, LocalDateTime createdAt) {
        public static PointEntryView of(PointEntry e) {
            return new PointEntryView(e.getId(), e.getPoints(), e.getNote(), e.getCreatedAt());
        }
    }

    public record CouponView(Long id, String shopName, String title, int costPoints, int stock, boolean active) {
        public static CouponView of(Coupon c) {
            return new CouponView(c.getId(), c.getShopName(), c.getTitle(), c.getCostPoints(), c.getStock(), c.isActive());
        }
    }

    public record ClaimView(Long id, String code, String shopName, String title, String userName, String status,
                            LocalDateTime claimedAt, LocalDateTime expiresAt, LocalDateTime usedAt) {
        public static ClaimView of(CouponClaim c) {
            String status = c.getUsedAt() != null ? "USED" : c.getExpiresAt().isBefore(LocalDateTime.now()) ? "EXPIRED" : "READY";
            return new ClaimView(c.getId(), c.getCode(), c.getCoupon().getShopName(), c.getCoupon().getTitle(),
                    c.getUser().getName(), status, c.getClaimedAt(), c.getExpiresAt(), c.getUsedAt());
        }
    }

    public record EarnRule(int points, String text) {}

    /** rating: average stars (driver, truck). accuracy: percent of closed reports that were real (citizen). */
    public record WalletView(int balance, Double rating, long ratingCount, Integer accuracy, boolean paused,
                             java.util.List<EarnRule> rules, java.util.List<PointEntryView> history,
                             java.util.List<ClaimView> claims) {}

    public record LeaderRow(int rank, String name, long points, boolean me) {}

    public record AiReply(String intent, String reply, Object data, boolean aiUsed) {}
}
