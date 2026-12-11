package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "reservations", indexes = @Index(name = "idx_res_point_status", columnList = "point_id,status,expires_at"))
public class Reservation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "point_id")
    private DumpPoint point;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;
    @Column(name = "load_tons", nullable = false)
    private double loadTons;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10)
    private Enums.ReservationStatus status = Enums.ReservationStatus.ACTIVE;

    public Long getId() { return id; }
    public DumpPoint getPoint() { return point; }
    public void setPoint(DumpPoint point) { this.point = point; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public double getLoadTons() { return loadTons; }
    public void setLoadTons(double loadTons) { this.loadTons = loadTons; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    public Enums.ReservationStatus getStatus() { return status; }
    public void setStatus(Enums.ReservationStatus status) { this.status = status; }
}
