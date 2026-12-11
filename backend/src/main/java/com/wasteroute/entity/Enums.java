package com.wasteroute.entity;

public final class Enums {
    private Enums() {}
    public enum Role { DRIVER, TRUCK, ADMIN, CITIZEN }
    public enum UserStatus { ACTIVE, BLOCKED }
    public enum VehicleType { VAN, TRUCK }
    public enum ReservationStatus { ACTIVE, USED, EXPIRED, CANCELLED }
    public enum ComplaintStatus { OPEN, ASSIGNED, RESOLVED }
    public enum NotificationType { TRUCK_ALERT, URGENT_ALERT, ESCALATION, COMPLAINT, INFO }
    public enum Colour { GREEN, YELLOW, RED }
}
