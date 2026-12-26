import { useCallback, useEffect, useState } from "react";
import { Camera, Navigation, Siren, CheckCircle2, Clock } from "lucide-react";
import { pointApi, truckApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useMyLocation } from "../../hooks/useMyLocation";
import { useToast } from "../../components/Toast";
import PointMap from "../../components/PointMap";
import AssignedComplaints from "../../components/AssignedComplaints";
import { Badge, BinMeter, Button, Card, Empty, Field, Modal, PageTitle, Spinner, colourHex, inputCls } from "../../components/ui";
import { t } from "../../i18n";

const since = (time) => {
  if (!time) return null;
  const m = Math.round((Date.now() - new Date(time)) / 60000);
  return m < 60 ? t("{m} min", { m }) : t("{h} h {m} min", { h: Math.floor(m / 60), m: m % 60 });
};

export default function TruckHome() {
  const loc = useMyLocation();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [clearing, setClearing] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [tons, setTons] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => truckApi.pending(loc.pos.lat, loc.pos.lng).then(setList).catch((e) => toast(errMsg(e), "error")), [loc.pos.lat, loc.pos.lng]); // eslint-disable-line
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await pointApi.clear(clearing.id, photo, tons || null);
      toast(`${r.pointName} cleared, now at ${r.newLoadTons} t.${r.pointsEarned > 0 ? ` You got ${r.pointsEarned} points.` : ""}`);
      setClearing(null); setPhoto(null); setTons("");
      load();
    } catch (e) { toast(errMsg(e), "error"); } finally { setBusy(false); }
  };

  const red = list?.filter((p) => p.colour === "RED") || [];
  return (
    <div className="space-y-6">
      <PageTitle kicker={t("Clearing truck")} title={t("Points to clear")} />
      <Card className="flex divide-x divide-forest-900/10 max-w-md">
        {[[t("Red (urgent)"), red.length, "RED"], [t("Filling up"), (list?.length || 0) - red.length, "YELLOW"]].map(([l, n, c]) => (
          <div key={c} className="flex-1 px-5 py-4"><p className="text-3xl font-bold">{n}</p><p className="text-sm text-forest-900/70 flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: colourHex[c] }} />{l}</p></div>
        ))}
      </Card>

      <div className="grid lg:grid-cols-[1fr_1.1fr] gap-6">
        <PointMap points={list || []} me={loc.pos} height={460} legend onSelect={(p) => setClearing(p)} onPick={loc.demo ? loc.setDemoPos : null} />
        <div className="space-y-3">
          {list === null ? <Spinner /> : list.length === 0 ? (
            <Card><Empty icon={CheckCircle2} title={t("Nothing to clear")} text={t("No point in your zone needs clearing right now.")} /></Card>
          ) : list.map((p) => (
            <Card key={p.id} className={`p-4 ${p.colour === "RED" ? "ring-2 ring-fill-red/40" : ""}`}>
              <div className="flex items-center gap-4">
                <BinMeter percent={p.fillPercent} colour={p.colour} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold">{p.name}</p>
                    {p.colour === "RED" && <Badge colour="RED"><Siren size={12} /> {t("Urgent")}</Badge>}
                  </div>
                  <p className="text-sm text-forest-900/70">{t("{currentLoadTons} / {capacityTons} t · {distanceKm} km", { currentLoadTons: p.currentLoadTons, capacityTons: p.capacityTons, distanceKm: p.distanceKm })}</p>
                  {p.redSince && <p className="text-xs text-fill-red font-medium flex items-center gap-1"><Clock size={12} /> {t("Red for {time}", { time: since(p.redSince) })}</p>}
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`} target="_blank" rel="noreferrer" className="flex-1">
                  <Button variant="ghost" className="w-full" size="sm"><Navigation size={16} /> {t("Go")}</Button>
                </a>
                <Button size="sm" className="flex-1" onClick={() => setClearing(p)}><Camera size={16} /> {t("Mark cleared")}</Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <AssignedComplaints fetcher={truckApi.assigned} />

      <Modal open={!!clearing} onClose={() => setClearing(null)} title={t("Clear {name}", { name: clearing?.name })}>
        <div className="space-y-4">
          <p className="text-sm text-forest-900/70">{t("Take a photo of the empty point as proof. Load now: {load} t.", { load: clearing?.currentLoadTons })}</p>
          <label className="block rounded-2xl border-2 border-dashed border-forest-900/20 bg-white p-5 text-center cursor-pointer hover:border-forest-700">
            {photo ? <img src={URL.createObjectURL(photo)} alt="" className="mx-auto max-h-52 rounded-2xl" /> :
              <span className="flex flex-col items-center gap-2 text-forest-900/70"><Camera size={30} /> {t("Tap to take / choose photo")}</span>}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setPhoto(e.target.files[0])} />
          </label>
          <Field label={t("Tons removed (leave empty = everything)")}>
            <input type="number" step="0.5" min="0.5" value={tons} onChange={(e) => setTons(e.target.value)} className={inputCls} placeholder={String(clearing?.currentLoadTons ?? "")} />
          </Field>
          <Button className="w-full" size="lg" variant="lime" disabled={!photo} loading={busy} onClick={submit}><CheckCircle2 size={20} /> {t("Confirm cleared")}</Button>
        </div>
      </Modal>
    </div>
  );
}
