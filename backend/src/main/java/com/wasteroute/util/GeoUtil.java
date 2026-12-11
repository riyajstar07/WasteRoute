package com.wasteroute.util;

/** Distance between two GPS coordinates (Haversine formula). */
public final class GeoUtil {
    private GeoUtil() {}

    public static double km(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * r * Math.asin(Math.sqrt(a));
    }

    public static double round1(double v) { return Math.round(v * 10.0) / 10.0; }
    public static double round2(double v) { return Math.round(v * 100.0) / 100.0; }
}
