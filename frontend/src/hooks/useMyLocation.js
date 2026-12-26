import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { t } from "../i18n";

/**
 * Current position. Uses phone GPS; in Demo mode (or when GPS is blocked) the user can tap the map to set
 * where they are, which makes testing on a laptop easy.
 */
export function useMyLocation() {
  const { config } = useAuth();
  const [demo, setDemoState] = useState(() => localStorage.getItem("wr_demo") !== "off");
  const [pos, setPos] = useState(() => {
    try { return JSON.parse(localStorage.getItem("wr_demo_pos")); } catch { return null; }
  });
  const [gpsError, setGpsError] = useState(null);

  useEffect(() => {
    if (demo) {
      if (!pos) setPos({ lat: config.demoLat, lng: config.demoLng });
      return;
    }
    if (!navigator.geolocation) { setGpsError(t("GPS not available")); return; }
    const id = navigator.geolocation.watchPosition(
      (p) => { setGpsError(null); setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      (e) => setGpsError(t(e.code === 1 ? "Location permission denied" : "GPS not available")),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [demo, config.demoLat, config.demoLng]); // eslint-disable-line react-hooks/exhaustive-deps

  const setDemo = (on) => { localStorage.setItem("wr_demo", on ? "on" : "off"); setDemoState(on); };
  const setDemoPos = useCallback((lat, lng) => {
    const p = { lat, lng };
    localStorage.setItem("wr_demo_pos", JSON.stringify(p));
    setPos(p);
  }, []);

  return { pos: pos || { lat: config.demoLat, lng: config.demoLng }, demo, setDemo, setDemoPos, gpsError };
}
