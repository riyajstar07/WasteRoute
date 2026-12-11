package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "dump_points", indexes = @Index(name = "idx_point_zone_active", columnList = "zone_id,active"))
public class DumpPoint {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 100)
    private String name;
    @Column(length = 200)
    private String address;
    @Column(nullable = false)
    private double latitude;
    @Column(nullable = false)
    private double longitude;
    @Column(name = "capacity_tons", nullable = false)
    private double capacityTons;
    @Column(name = "current_load_tons", nullable = false)
    private double currentLoadTons;
    @Column(name = "qr_token", nullable = false, unique = true, length = 40)
    private String qrToken;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "zone_id")
    private Zone zone;
    @Column(name = "expected_full_at")
    private LocalDateTime expectedFullAt;
    @Column(name = "red_since")
    private LocalDateTime redSince;
    private boolean escalated;
    private boolean active = true;

    public double fillPercent() {
        return capacityTons <= 0 ? 0 : Math.min(100.0, currentLoadTons * 100.0 / capacityTons);
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }
    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
    public double getCapacityTons() { return capacityTons; }
    public void setCapacityTons(double capacityTons) { this.capacityTons = capacityTons; }
    public double getCurrentLoadTons() { return currentLoadTons; }
    public void setCurrentLoadTons(double currentLoadTons) { this.currentLoadTons = currentLoadTons; }
    public String getQrToken() { return qrToken; }
    public void setQrToken(String qrToken) { this.qrToken = qrToken; }
    public Zone getZone() { return zone; }
    public void setZone(Zone zone) { this.zone = zone; }
    public LocalDateTime getExpectedFullAt() { return expectedFullAt; }
    public void setExpectedFullAt(LocalDateTime expectedFullAt) { this.expectedFullAt = expectedFullAt; }
    public LocalDateTime getRedSince() { return redSince; }
    public void setRedSince(LocalDateTime redSince) { this.redSince = redSince; }
    public boolean isEscalated() { return escalated; }
    public void setEscalated(boolean escalated) { this.escalated = escalated; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
