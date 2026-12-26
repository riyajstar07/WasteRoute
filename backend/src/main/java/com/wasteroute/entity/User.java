package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@org.hibernate.annotations.DynamicUpdate // so saving a user never overwrites the points balance
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 80)
    private String name;
    @Column(nullable = false, unique = true, length = 15)
    private String phone;
    @Column(length = 120)
    private String email;
    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10)
    private Enums.Role role;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "zone_id")
    private Zone zone;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10)
    private Enums.UserStatus status = Enums.UserStatus.ACTIVE;
    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    /** Changed only by the update queries in UserRepository. Null on accounts older than the points feature. */
    @Column(name = "points_balance")
    private Integer pointsBalance = 0;

    public int getPointsBalance() { return pointsBalance == null ? 0 : pointsBalance; }
    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Enums.Role getRole() { return role; }
    public void setRole(Enums.Role role) { this.role = role; }
    public Zone getZone() { return zone; }
    public void setZone(Zone zone) { this.zone = zone; }
    public Enums.UserStatus getStatus() { return status; }
    public void setStatus(Enums.UserStatus status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
