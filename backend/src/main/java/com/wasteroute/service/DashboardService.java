package com.wasteroute.service;

import com.wasteroute.dto.Views.PointView;
import com.wasteroute.entity.*;
import com.wasteroute.repository.*;
import com.wasteroute.util.GeoUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {
    private final PointService pointService;
    private final DumpLogRepository logs;
    private final ClearingRepository clearings;
    private final ComplaintRepository complaints;
    private final DumpPointRepository points;
    private final VehicleRepository vehicles;

    public DashboardService(PointService pointService, DumpLogRepository logs, ClearingRepository clearings,
                            ComplaintRepository complaints, DumpPointRepository points, VehicleRepository vehicles) {
        this.pointService = pointService;
        this.logs = logs;
        this.clearings = clearings;
        this.complaints = complaints;
        this.points = points;
        this.vehicles = vehicles;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> summary() {
        List<PointView> all = pointService.list(null, null, null);
        Map<Enums.Colour, Long> byColour = all.stream().collect(Collectors.groupingBy(PointView::colour, Collectors.counting()));
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalPoints", all.size());
        m.put("greenPoints", byColour.getOrDefault(Enums.Colour.GREEN, 0L));
        m.put("yellowPoints", byColour.getOrDefault(Enums.Colour.YELLOW, 0L));
        m.put("redPoints", byColour.getOrDefault(Enums.Colour.RED, 0L));
        m.put("tonsCollectedToday", GeoUtil.round1(logs.totalSince(startOfDay)));
        m.put("tripsToday", logs.countByDumpedAtAfter(startOfDay));
        m.put("clearingsToday", clearings.findByClearedAtAfter(startOfDay).size());
        m.put("openEscalations", points.findByActiveTrue().stream().filter(DumpPoint::isEscalated).count());
        m.put("openComplaints", complaints.countByStatusNot(Enums.ComplaintStatus.RESOLVED));
        m.put("activeVehicles", vehicles.findAll().stream().filter(Vehicle::isActive).count());
        m.put("avgTruckResponseMinutes", avgResponseMinutes(7));
        double cap = all.stream().mapToDouble(PointView::capacityTons).sum();
        double load = all.stream().mapToDouble(PointView::currentLoadTons).sum();
        m.put("overallFillPercent", cap == 0 ? 0 : Math.round(load * 100 / cap));
        return m;
    }

    /** Average minutes from a point turning red to the truck clearing it. */
    public long avgResponseMinutes(int days) {
        return Math.round(clearings.findByClearedAtAfter(LocalDateTime.now().minusDays(days)).stream()
                .filter(c -> c.getRedSince() != null)
                .mapToLong(c -> Duration.between(c.getRedSince(), c.getClearedAt()).toMinutes())
                .average().orElse(0));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> dailyWaste(int days) {
        LocalDate from = LocalDate.now().minusDays(days - 1L);
        Map<LocalDate, Double> byDay = logs.findByDumpedAtAfter(from.atStartOfDay()).stream()
                .collect(Collectors.groupingBy(d -> d.getDumpedAt().toLocalDate(), Collectors.summingDouble(DumpLog::getLoadTons)));
        Map<LocalDate, Long> cleared = clearings.findByClearedAtAfter(from.atStartOfDay()).stream()
                .collect(Collectors.groupingBy(c -> c.getClearedAt().toLocalDate(), Collectors.counting()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (int i = 0; i < days; i++) {
            LocalDate d = from.plusDays(i);
            out.add(Map.of("date", d.toString(), "tons", GeoUtil.round1(byDay.getOrDefault(d, 0.0)),
                    "clearings", cleared.getOrDefault(d, 0L)));
        }
        return out;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> busiestPoints() {
        Map<DumpPoint, Double> byPoint = logs.findByDumpedAtAfter(LocalDateTime.now().minusDays(7)).stream()
                .collect(Collectors.groupingBy(DumpLog::getPoint, Collectors.summingDouble(DumpLog::getLoadTons)));
        return byPoint.entrySet().stream()
                .sorted(Map.Entry.<DumpPoint, Double>comparingByValue().reversed())
                .limit(6)
                .map(e -> Map.<String, Object>of("pointId", e.getKey().getId(), "name", e.getKey().getName(),
                        "tons", GeoUtil.round1(e.getValue())))
                .toList();
    }

    @Transactional(readOnly = true)
    public String exportCsv() {
        StringBuilder sb = new StringBuilder("id,point,vehicle,driver,load_tons,dumped_at\n");
        logs.findTop200ByOrderByDumpedAtDesc().forEach(d -> sb.append(d.getId()).append(',')
                .append(csv(d.getPoint().getName())).append(',')
                .append(d.getVehicle() == null ? "" : csv(d.getVehicle().getRegNumber())).append(',')
                .append(d.getDriver() == null ? "" : csv(d.getDriver().getName())).append(',')
                .append(d.getLoadTons()).append(',').append(d.getDumpedAt()).append('\n'));
        return sb.toString();
    }

    private static String csv(String s) {
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }
}
