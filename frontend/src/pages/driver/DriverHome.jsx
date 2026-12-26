import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Navigation, Timer, X, MapPin, QrCode } from "lucide-react";
import { pointApi, driverApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useMyLocation } from "../../hooks/useMyLocation";
import { useToast } from "../../components/Toast";
import PointMap from "../../components/PointMap";
import LocationBar from "../../components/LocationBar";
import AssignedComplaints from "../../components/AssignedComplaints";
import { BinMeter, Button, Card, Empty, PageTitle, fmtClock } from "../../components/ui";
import { speak } from "../../components/Sahayak";
import { t } from "../../i18n";

export function useCountdown(seconds) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => { setLeft(seconds); }, [seconds]);
  useEffect(() => {
    if (left == null || left <= 0) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [left > 0]); // eslint-disable-line
  return left;
}
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const directions = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

function ActiveReservation({ r, onCancel }) {
  const left = useCountdown(r.secondsLeft);
  const pct = Math.round((left / (30 * 60)) * 100);
  return (
    <Card className="overflow-hidden rise">
      <div className="bg-forest-900 text-white p-5 sm:p-6 flex flex-wrap items-center gap-5">
        <div className="relative w-24 h-24 shrink-0">
          <svg viewBox="0 0 100 100" className="w-24 h-24 -rotate-90">
            <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,.15)" strokeWidth="9" fill="none" />
            <circle cx="50" cy="50" r="44" stroke="#E3A63B" strokeWidth="9" fill="none" strokeLinecap="round"
              strokeDasharray={276.5} strokeDashoffset={276.5 * (1 - Math.min(100, pct) / 100)} />
          </svg>
          <div className="absolute inset-0 grid place-items-center font-bold text-xl">{mmss(left)}</div>
        </div>
        <div className="flex-1 min-w-[200px]">
          <p className="text-sm text-white/70">{t("Space held for you")}</p>
          <p className="text-2xl font-bold mt-1">{r.pointName}</p>
          <p className="text-white/70 text-sm mt-0.5">{t("{loadTons} t reserved · until {expiresAt}", { loadTons: r.loadTons, expiresAt: fmtClock(r.expiresAt) })}</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <a href={directions(r.pointLatitude, r.pointLongitude)} target="_blank" rel="noreferrer"
            className="h-12 px-4 rounded-2xl bg-white/10 hover:bg-white/15 font-semibold inline-flex items-center gap-2"><Navigation size={18} /> {t("Directions")}</a>
          <Link to="/driver/check-in" className="h-12 px-5 rounded-2xl bg-lime-glow text-forest-950 font-bold inline-flex items-center gap-2"><QrCode size={18} /> {t("I've arrived")}</Link>
          <button onClick={onCancel} className="h-12 w-12 rounded-2xl bg-white/10 hover:bg-white/15 grid place-items-center" aria-label={t("Cancel reservation")}><X size={18} /></button>
        </div>
      </div>
    </Card>
  );
}

export default function DriverHome() {
  const { user, config } = useAuth();
  const loc = useMyLocation();
  const toast = useToast();
  const load = user.vehicle?.capacityTons || 1;
  const [points, setPoints] = useState([]);
  const [best, setBest] = useState(null);
  const [active, setActive] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const [all, near, act] = await Promise.all([
        pointApi.list(loc.pos.lat, loc.pos.lng),
        pointApi.nearest(loc.pos.lat, loc.pos.lng, load),
        driverApi.active(),
      ]);
      setPoints(all); setBest(near); setActive(act);
    } catch (e) { toast(errMsg(e), "error"); }
  }, [loc.pos.lat, loc.pos.lng, load]); // eslint-disable-line

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const h = () => refresh();
    window.addEventListener("wr:refresh", h);
    const t = setInterval(refresh, 30000);
    return () => { window.removeEventListener("wr:refresh", h); clearInterval(t); };
  }, [refresh]);

  const reserve = async (p) => {
    setBusy(p.id);
    try {
      const r = await driverApi.reserve(p.id);
      setActive(r);
      toast(`Space held at ${p.name} for ${config.holdMinutes} minutes`);
      speak(`${p.name} पर आपकी जगह ${config.holdMinutes} मिनट के लिए रिज़र्व हो गई।`);
      refresh();
    } catch (e) {
      const alt = e?.response?.data?.alternatives;
      toast(alt?.length ? t("{message} Try {name}.", { message: errMsg(e), name: alt[0].name }) : errMsg(e), "error");
      refresh();
    } finally { setBusy(null); }
  };
  const cancel = async () => {
    try { await driverApi.cancel(active.id); setActive(null); toast("Reservation cancelled", "info"); refresh(); }
    catch (e) { toast(errMsg(e), "error"); }
  };

  if (!user.vehicle) {
    return <Card className="p-6"><Empty icon={MapPin} title={t("No van assigned yet")} text={t("Ask your admin to assign a van to your account.")} /></Card>;
  }

  return (
    <div className="space-y-6">
      <PageTitle kicker={t("{regNumber} · {load} t van", { regNumber: user.vehicle.regNumber, load })} title={t("Find a dumping point")} />
      {active && <ActiveReservation r={active} onCancel={cancel} />}

      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-6">
        <div className="space-y-3">
          <LocationBar loc={loc} />
          <PointMap points={points} me={loc.pos} selectedId={selected?.id} onSelect={setSelected}
            onPick={loc.demo ? loc.setDemoPos : null} height={500} legend />
        </div>

        <div className="space-y-4">
          {selected && (
            <Card className="p-5 rise border-forest-700/30">
              <div className="flex gap-4">
                <BinMeter percent={selected.fillPercent} colour={selected.colour} size={64} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-lg leading-tight">{selected.name}</p>
                  <p className="text-sm text-forest-900/70">{t("{distanceKm} km · {freeSpaceTons} t free of {capacityTons} t", { distanceKm: selected.distanceKm, freeSpaceTons: selected.freeSpaceTons, capacityTons: selected.capacityTons })}</p>
                  {selected.expectedFullAt && <p className="text-sm text-forest-900/70">{t("Full by about {expectedFullAt}", { expectedFullAt: fmtClock(selected.expectedFullAt) })}</p>}
                </div>
                <button onClick={() => setSelected(null)} className="text-forest-900/40" aria-label={t("Close")}><X size={18} /></button>
              </div>
              <Button className="w-full mt-4" disabled={!!active || selected.freeSpaceTons < load} loading={busy === selected.id} onClick={() => reserve(selected)}>
                {selected.freeSpaceTons < load ? t("Not enough space") : active ? t("You already have a reservation") : t("Reserve here")}
              </Button>
            </Card>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">{t("Best for your {load} t", { load })}</h2>
          </div>
          {best === null ? null : best.length === 0 ? (
            <Card className="p-2"><Empty icon={MapPin} title={t("No point with enough space nearby")} text={t("The admin has been alerted. Try again in a few minutes.")} /></Card>
          ) : (
            <Card className="divide-y divide-forest-900/8 overflow-hidden">
              {best.map((p, i) => (
                <div key={p.id} className={`p-4 flex flex-wrap items-center gap-x-4 gap-y-3 ${i === 0 ? "bg-lime-glow/15" : ""}`}>
                  <BinMeter percent={p.fillPercent} colour={p.colour} size={i === 0 ? 72 : 52} />
                  <div className="flex-1 min-w-0">
                    {i === 0 && <p className="text-sm font-semibold text-forest-700">{t("Closest")}</p>}
                    <p className={`font-semibold leading-tight ${i === 0 ? "text-lg" : ""}`}>{p.name}</p>
                    <p className="text-sm text-forest-900/70 mt-0.5">{t("{distanceKm} km · {freeSpaceTons} t free", { distanceKm: p.distanceKm, freeSpaceTons: p.freeSpaceTons })}</p>
                  </div>
                  <Button size={i === 0 ? "md" : "sm"} className={i === 0 ? "w-full" : ""} variant={i === 0 ? "lime" : "ghost"} disabled={!!active} loading={busy === p.id} onClick={() => reserve(p)}>
                    <Timer size={18} /> {i === 0 ? t("Reserve here") : t("Reserve")}
                  </Button>
                </div>
              ))}
            </Card>
          )}
          <p className="text-xs text-forest-900/70">{t("Points that are full or can't fit your load are hidden from this list. Reserving holds the space for {holdMinutes} minutes.", { holdMinutes: config.holdMinutes })}</p>
        </div>
      </div>
      <AssignedComplaints fetcher={driverApi.assigned} />
    </div>
  );
}
