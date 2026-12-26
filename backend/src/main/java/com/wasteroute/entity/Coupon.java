package com.wasteroute.entity;

import jakarta.persistence.*;

/** An offer from a local shop that users can take with their points. */
@Entity
@Table(name = "coupons")
public class Coupon {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "shop_name", nullable = false, length = 80)
    private String shopName;
    @Column(nullable = false, length = 120)
    private String title;
    @Column(name = "cost_points", nullable = false)
    private int costPoints;
    @Column(nullable = false)
    private int stock;
    @Column(nullable = false)
    private boolean active = true;

    protected Coupon() {}

    public Coupon(String shopName, String title, int costPoints, int stock) {
        this.shopName = shopName;
        this.title = title;
        this.costPoints = costPoints;
        this.stock = stock;
    }

    public Long getId() { return id; }
    public String getShopName() { return shopName; }
    public String getTitle() { return title; }
    public int getCostPoints() { return costPoints; }
    public int getStock() { return stock; }
    public void setStock(int stock) { this.stock = stock; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
