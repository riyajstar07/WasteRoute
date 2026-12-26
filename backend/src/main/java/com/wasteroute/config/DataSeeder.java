package com.wasteroute.config;

import com.wasteroute.entity.*;
import com.wasteroute.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Random;

/**
 * Demo data, created only when the database has no users.
 * Demo logins (phone / password):
 *   Admin    9000000001 / Admin@123
 *   Driver   9000000002 / Demo@1234  (van UP32-V-1101, 1.0 t, North Zone)
 *   Driver   9000000003 / Demo@1234  (van UP32-V-1102, 1.5 t, South Zone)
 *   Truck    9000000004 / Demo@1234  (truck UP32-T-2201, North Zone)
 *   Truck    9000000005 / Demo@1234  (truck UP32-T-2202, South Zone)
 *   Citizen  9000000006 / Demo@1234
 * Change these before any real use.
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private final UserRepository users;
    private final ZoneRepository zones;
    private final VehicleRepository vehicles;
    private final DumpPointRepository points;
    private final DumpLogRepository logs;
    private final ClearingRepository clearings;
    private final CouponRepository coupons;
    private final PasswordEncoder encoder;
    private final AppProperties props;

    public DataSeeder(UserRepository users, ZoneRepository zones, VehicleRepository vehicles, DumpPointRepository points,
                      DumpLogRepository logs, ClearingRepository clearings, CouponRepository coupons, PasswordEncoder encoder, AppProperties props) {
        this.users = users;
        this.zones = zones;
        this.vehicles = vehicles;
        this.points = points;
        this.logs = logs;
        this.clearings = clearings;
        this.coupons = coupons;
        this.encoder = encoder;
        this.props = props;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (coupons.count() == 0) {
            // example offers, not real shops; the admin replaces them on the Rewards page
            coupons.save(new Coupon("Demo Tea Stall", "One free chai", 20, 50));
            coupons.save(new Coupon("Demo Grocery Store", "10% off up to Rs 50", 50, 50));
            coupons.save(new Coupon("Demo College NGO", "Volunteer certificate", 60, 100));
            coupons.save(new Coupon("Demo Mobile Shop", "Rs 30 off on a recharge", 100, 20));
        }
        if (users.count() > 0) return;
        Zone north = zones.save(new Zone("North Zone"));
        Zone south = zones.save(new Zone("South Zone"));

        user("City Admin", "9000000001", "Admin@123", Enums.Role.ADMIN, null);
        User d1 = user("Ravi Kumar", "9000000002", "Demo@1234", Enums.Role.DRIVER, north);
        User d2 = user("Sunil Yadav", "9000000003", "Demo@1234", Enums.Role.DRIVER, south);
        User t1 = user("Truck Team North", "9000000004", "Demo@1234", Enums.Role.TRUCK, north);
        User t2 = user("Truck Team South", "9000000005", "Demo@1234", Enums.Role.TRUCK, south);
        user("Anita Sharma", "9000000006", "Demo@1234", Enums.Role.CITIZEN, null);

        Vehicle v1 = vehicle("UP32-V-1101", Enums.VehicleType.VAN, 1.0, d1, north);
        vehicle("UP32-V-1102", Enums.VehicleType.VAN, 1.5, d2, south);
        Vehicle tr1 = vehicle("UP32-T-2201", Enums.VehicleType.TRUCK, 10, t1, north);
        vehicle("UP32-T-2202", Enums.VehicleType.TRUCK, 10, t2, south);

        double lat = props.demoLat(), lng = props.demoLng();
        // name, dLat, dLng, capacity, load%, zone
        Object[][] data = {
                {"Point A - Market Road", 0.004, 0.003, 10.0, 100, north},
                {"Point B - Station Road", 0.012, 0.010, 10.0, 40, north},
                {"Point C - Park Gate", -0.006, 0.008, 8.0, 25, north},
                {"Point D - Bypass Chowk", 0.018, -0.006, 12.0, 85, north},
                {"Point E - Hospital Lane", -0.010, -0.009, 10.0, 78, south},
                {"Point F - College Corner", -0.017, 0.004, 10.0, 15, south},
                {"Point G - Bus Depot", -0.003, -0.016, 15.0, 62, south},
                {"Point H - Ring Road", 0.024, 0.018, 10.0, 8, north},
        };
        Random rnd = new Random(42);
        LocalDateTime now = LocalDateTime.now();
        for (Object[] row : data) {
            DumpPoint p = new DumpPoint();
            p.setName((String) row[0]);
            p.setAddress("Demo location near city centre");
            p.setLatitude(lat + (double) row[1]);
            p.setLongitude(lng + (double) row[2]);
            p.setCapacityTons((double) row[3]);
            p.setCurrentLoadTons((double) row[3] * (int) row[4] / 100.0);
            p.setZone((Zone) row[5]);
            p.setQrToken("TMP-" + row[0].hashCode());
            points.save(p);
            p.setQrToken("WR-P" + p.getId() + "-DEMO");
            if (p.fillPercent() >= props.redMin()) {
                // Point A has been red for 5 hours (escalation demo); Point D for 40 minutes
                p.setRedSince(now.minusMinutes(p.fillPercent() >= 100 ? 300 : 40));
            }
            // history for charts and predictions: dumps over the last 14 days, clearings every few days
            for (int day = 13; day >= 0; day--) {
                int trips = 2 + rnd.nextInt(4);
                for (int i = 0; i < trips; i++) {
                    LocalDateTime t = now.minusDays(day).withHour(6 + rnd.nextInt(14)).withMinute(rnd.nextInt(60));
                    if (t.isAfter(now)) t = now.minusMinutes(10 + rnd.nextInt(600));
                    DumpLog log = new DumpLog();
                    log.setPoint(p);
                    log.setVehicle(v1);
                    log.setDriver(d1);
                    log.setLoadTons(1.0);
                    log.setDumpedAt(t);
                    logs.save(log);
                }
                if (day % 3 == 1) {
                    Clearing c = new Clearing();
                    c.setPoint(p);
                    c.setTruck(tr1);
                    c.setClearedBy(t1);
                    c.setClearedTons(p.getCapacityTons() * 0.8);
                    LocalDateTime cleared = now.minusDays(day).withHour(15).withMinute(rnd.nextInt(60));
                    c.setClearedAt(cleared);
                    c.setRedSince(cleared.minusMinutes(40 + rnd.nextInt(150)));
                    clearings.save(c);
                }
            }
        }
        log.info("Demo data created: 6 users, 4 vehicles, {} dumping points. Admin login 9000000001 / Admin@123", data.length);
    }

    private User user(String name, String phone, String pwd, Enums.Role role, Zone zone) {
        User u = new User();
        u.setName(name);
        u.setPhone(phone);
        u.setPasswordHash(encoder.encode(pwd));
        u.setRole(role);
        u.setZone(zone);
        return users.save(u);
    }

    private Vehicle vehicle(String reg, Enums.VehicleType type, double cap, User driver, Zone zone) {
        Vehicle v = new Vehicle();
        v.setRegNumber(reg);
        v.setType(type);
        v.setCapacityTons(cap);
        v.setDriver(driver);
        v.setZone(zone);
        return vehicles.save(v);
    }
}
