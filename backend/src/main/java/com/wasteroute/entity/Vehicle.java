package com.wasteroute.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "vehicles")
public class Vehicle {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "reg_number", nullable = false, unique = true, length = 20)
    private String regNumber;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10)
    private Enums.VehicleType type;
    @Column(name = "capacity_tons", nullable = false)
    private double capacityTons;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "driver_id")
    private User driver;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "zone_id")
    private Zone zone;
    private boolean active = true;

    public Long getId() { return id; }
    public String getRegNumber() { return regNumber; }
    public void setRegNumber(String regNumber) { this.regNumber = regNumber; }
    public Enums.VehicleType getType() { return type; }
    public void setType(Enums.VehicleType type) { this.type = type; }
    public double getCapacityTons() { return capacityTons; }
    public void setCapacityTons(double capacityTons) { this.capacityTons = capacityTons; }
    public User getDriver() { return driver; }
    public void setDriver(User driver) { this.driver = driver; }
    public Zone getZone() { return zone; }
    public void setZone(Zone zone) { this.zone = zone; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
