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
                           LocalDateTime dumpedAt) {}

    public record DumpLogView(Long id, String pointName, String vehicle, String driver, double loadTons, LocalDateTime dumpedAt) {
        public static DumpLogView of(DumpLog d) {
            return new DumpLogView(d.getId(), d.getPoint().getName(),
                    d.getVehicle() == null ? null : d.getVehicle().getRegNumber(),
                    d.getDriver() == null ? null : d.getDriver().getName(), d.getLoadTons(), d.getDumpedAt());
        }
    }

    public record ClearingView(Long clearingId, Long pointId, String pointName, double clearedTons, double newLoadTons,
                               Enums.Colour colour, String photoUrl, LocalDateTime clearedAt) {}

    public record ComplaintView(Long id, Long userId, String userName, double latitude, double longitude, String photoUrl,
                                String description, String wasteType, String size, Enums.ComplaintStatus status,
                                Long assignedVehicleId, String assignedVehicle, LocalDateTime createdAt, LocalDateTime resolvedAt,
                                String cleanedPhotoUrl) {
        public static ComplaintView of(Complaint c) {
            return new ComplaintView(c.getId(), c.getUser().getId(), c.getUser().getName(), c.getLatitude(), c.getLongitude(),
                    c.getPhotoUrl(), c.getDescription(), c.getWasteType(), c.getSize(), c.getStatus(),
                    c.getAssignedVehicle() == null ? null : c.getAssignedVehicle().getId(),
                    c.getAssignedVehicle() == null ? null : c.getAssignedVehicle().getRegNumber(),
                    c.getCreatedAt(), c.getResolvedAt(), c.getCleanedPhotoUrl());
        }
    }

    public record NotificationView(Long id, Enums.NotificationType type, String message, boolean read, LocalDateTime createdAt) {
        public static NotificationView of(Notification n) {
            return new NotificationView(n.getId(), n.getType(), n.getMessage(), n.isRead(), n.getCreatedAt());
        }
    }

    public record AiReply(String intent, String reply, Object data, boolean aiUsed) {}
}
