import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff, CheckCircle2, Keyboard, MapPin } from "lucide-react";
import { driverApi, pointApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useMyLocation } from "../../hooks/useMyLocation";
import { useToast } from "../../components/Toast";
import LocationBar from "../../components/LocationBar";
import { BinMeter, Button, Card, Field, PageTitle, inputCls } from "../../components/ui";
import { speak } from "../../components/Sahayak";
import { t } from "../../i18n";

export default function CheckIn() {
  const { user, config } = useAuth();
  const loc = useMyLocation();
  const toast = useToast();
  const [token, setToken] = useState("");
  const [load, setLoad] = useState(user.vehicle?.capacityTons || 1);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState(null);
  const [points, setPoints] = useState([]);
  const [active, setActive] = useState(null);
  const scanner = useRef(null);

  useEffect(() => {
    pointApi.list(loc.pos.lat, loc.pos.lng).then(setPoints).catch(() => {});
    driverApi.active().then(setActive).catch(() => {});
    return () => { scanner.current?.isScanning && scanner.current.stop().catch(() => {}); };
  }, []); // eslint-disable-line

  const startScan = async () => {
    setError(null);
    setScanning(true);
    try {
      scanner.current = new Html5Qrcode("qr-reader");
      await scanner.current.start({ facingMode: "environment" }, { fps: 10, qrbox: 230 }, (text) => {
        setToken(text.trim());
        stopScan();
        toast("QR scanned", "info");
      });
    } catch {
      setScanning(false);
      setError(t("Camera not available. Type the code printed under the QR instead."));
    }
  };
  const stopScan = () => { scanner.current?.isScanning && scanner.current.stop().catch(() => {}); setScanning(false); };

  // Demo helper: act as if the driver is standing at a seeded point and scanned its board.
  const demoAt = (id) => {
    const p = points.find((x) => x.id === Number(id));
    if (!p) return;
    loc.setDemo(true);
    loc.setDemoPos(p.latitude + 0.0004, p.longitude);
    setToken(`WR-P${p.id}-DEMO`);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await driverApi.checkIn({ qrToken: token, latitude: loc.pos.lat, longitude: loc.pos.lng, loadTons: Number(load) });
      setDone(r);
      speak(`${r.pointName} पर कूड़ा डाल दिया गया। धन्यवाद।`);
    } catch (e) {
      const alt = e?.response?.data?.alternatives;
      setError(alt?.length
        ? t("{message} Points with space nearby: {list}", { message: errMsg(e), list: alt.map((a) => `${a.name} (${t("{distanceKm} km", a)})`).join(", ") })
        : errMsg(e));
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <div className="max-w-lg mx-auto text-center pt-6 rise">
        <div className="mx-auto w-20 h-20 rounded-full bg-lime-glow grid place-items-center"><CheckCircle2 size={36} className="text-forest-950" /></div>
        <h1 className="text-4xl font-bold mt-5">{t("Dump recorded")}</h1>
        <p className="text-forest-900/70 mt-2">{t(done.message)}</p>
        {done.pointsEarned > 0 && <p className="font-bold text-forest-700 mt-1">{t("You got {points} points", { points: done.pointsEarned })}</p>}
        {done.pickupsDelivered > 0 && <p className="mt-1">{t("Gate pickups marked unloaded here: {n}", { n: done.pickupsDelivered })}</p>}
        <Card className="p-5 mt-6 flex items-center gap-5 text-left">
          <BinMeter percent={done.fillPercent} colour={done.colour} size={72} />
          <div>
            <p className="text-xl font-bold">{done.pointName}</p>
            <p className="text-sm text-forest-900/70">{t("Now {fillPercent}% full · {newLoadTons} t", { fillPercent: done.fillPercent, newLoadTons: done.newLoadTons })}</p>
            {done.colour === "RED" && <p className="text-sm font-semibold text-fill-red mt-1">{t("Clearing truck has been alerted.")}</p>}
          </div>
        </Card>
        <div className="flex gap-3 justify-center mt-6">
          <Link to="/driver"><Button variant="lime">{t("Next trip")}</Button></Link>
          <Link to="/driver/trips"><Button variant="ghost">{t("My trips")}</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <PageTitle kicker={t("At the point")} title={t("Check in & unload")} />
      {active && <p className="mb-4 rounded-2xl bg-forest-50 border border-forest-700/20 px-4 py-3 text-sm"><CheckCircle2 size={16} className="inline mr-1.5 text-forest-700" />{t("You have space reserved at {name}.", { name: active.pointName })}</p>}

      <Card className="p-5 sm:p-6 space-y-5">
        <div>
          <p className="font-semibold mb-2">{t("1. Scan the QR on the point's board")}</p>
          <div id="qr-reader" className={`${scanning ? "block" : "hidden"} overflow-hidden rounded-2xl bg-black`} />
          {!scanning ? (
            <Button size="lg" className="w-full" onClick={startScan}><Camera size={22} /> {t("Open camera")}</Button>
          ) : (
            <Button variant="ghost" className="w-full mt-3" onClick={stopScan}><CameraOff size={18} /> {t("Stop camera")}</Button>
          )}
          <div className="relative mt-3">
            <Keyboard size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-forest-900/40" />
            <input value={token} onChange={(e) => setToken(e.target.value.trim())} placeholder={t("…or type the code, e.g. WR-P3-ABC123")} className={`${inputCls} pl-11 font-mono`} />
          </div>
        </div>

        <div>
          <p className="font-semibold mb-2">{t("2. Your location")}</p>
          <LocationBar loc={loc} />
          <p className="text-xs text-forest-900/70 mt-2"><MapPin size={13} className="inline" /> {t("You must be within {checkinRadiusMeters} m of the point. Now: {lat}, {lng}", { checkinRadiusMeters: config.checkinRadiusMeters, lat: loc.pos.lat.toFixed(5), lng: loc.pos.lng.toFixed(5) })}</p>
          {loc.demo && (
            <select onChange={(e) => demoAt(e.target.value)} defaultValue="" className={`${inputCls} mt-3`}>
              <option value="" disabled>{t("Demo: stand at a point and scan its board…")}</option>
              {points.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.fillPercent}%)</option>)}
            </select>
          )}
        </div>

        <Field label={t("3. Load (tons) · your van holds {capacity} t", { capacity: user.vehicle?.capacityTons ?? "?" })}>
          <input type="number" min="0.1" step="0.1" max={user.vehicle?.capacityTons} value={load} onChange={(e) => setLoad(e.target.value)} className={inputCls} />
        </Field>

        {error && <p className="rounded-2xl bg-fill-red/10 text-fill-red px-4 py-3 text-sm font-medium">{error}</p>}
        <Button size="lg" variant="lime" className="w-full" disabled={!token} loading={busy} onClick={submit}><CheckCircle2 size={22} /> {t("Done, I've unloaded")}</Button>
      </Card>
    </div>
  );
}
