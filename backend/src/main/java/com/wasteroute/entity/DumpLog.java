package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "dump_logs", indexes = @Index(name = "idx_dump_point_time", columnList = "point_id,dumped_at"))
public class DumpLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "point_id")
    private DumpPoint point;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "driver_id")
    private User driver;
    @Column(name = "load_tons", nullable = false)
    private double loadTons;
    private Double latitude;
    private Double longitude;
    @Column(name = "dumped_at", nullable = false)
    private LocalDateTime dumpedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public DumpPoint getPoint() { return point; }
    public void setPoint(DumpPoint point) { this.point = point; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public User getDriver() { return driver; }
    public void setDriver(User driver) { this.driver = driver; }
    public double getLoadTons() { return loadTons; }
    public void setLoadTons(double loadTons) { this.loadTons = loadTons; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public LocalDateTime getDumpedAt() { return dumpedAt; }
    public void setDumpedAt(LocalDateTime dumpedAt) { this.dumpedAt = dumpedAt; }
}
