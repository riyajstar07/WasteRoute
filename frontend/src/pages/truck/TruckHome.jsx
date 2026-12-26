import { useCallback, useEffect, useState } from "react";
import { Camera, Navigation, Siren, CheckCircle2, Clock } from "lucide-react";
import { pointApi, truckApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useMyLocation } from "../../hooks/useMyLocation";
import { useToast } from "../../components/Toast";
import PointMap from "../../components/PointMap";
import AssignedComplaints from "../../components/AssignedComplaints";
import { Badge, BinMeter, Button, Card, Empty, Field, Modal, PageTitle, Spinner, inputCls } from "../../components/ui";

const since = (t) => {
  if (!t) return null;
  const m = Math.round((Date.now() - new Date(t)) / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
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
      <PageTitle kicker="Clearing truck" title="Points to clear" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card className="p-5 bg-fill-red/8"><p className="text-sm text-forest-900/60">Red (urgent)</p><p className="text-4xl font-bold text-fill-red">{red.length}</p></Card>
        <Card className="p-5"><p className="text-sm text-forest-900/60">Filling up</p><p className="text-4xl font-bold">{(list?.length || 0) - red.length}</p></Card>
      </div>

      <div className="grid lg:grid-cols-[1fr_1.1fr] gap-6">
        <PointMap points={list || []} me={loc.pos} height={420} onSelect={(p) => setClearing(p)} onPick={loc.demo ? loc.setDemoPos : null} />
        <div className="space-y-3">
          {list === null ? <Spinner /> : list.length === 0 ? (
            <Card><Empty icon={CheckCircle2} title="Nothing to clear" text="No point in your zone needs clearing right now." /></Card>
          ) : list.map((p) => (
            <Card key={p.id} className={`p-4 ${p.colour === "RED" ? "ring-2 ring-fill-red/40" : ""}`}>
              <div className="flex items-center gap-4">
                <BinMeter percent={p.fillPercent} colour={p.colour} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold">{p.name}</p>
                    {p.colour === "RED" && <Badge colour="RED"><Siren size={12} /> Urgent</Badge>}
                  </div>
                  <p className="text-sm text-forest-900/60">{p.currentLoadTons} / {p.capacityTons} t · {p.distanceKm} km</p>
                  {p.redSince && <p className="text-xs text-fill-red font-medium flex items-center gap-1"><Clock size={12} /> Red for {since(p.redSince)}</p>}
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`} target="_blank" rel="noreferrer" className="flex-1">
                  <Button variant="ghost" className="w-full" size="sm"><Navigation size={16} /> Go</Button>
                </a>
                <Button size="sm" className="flex-1" onClick={() => setClearing(p)}><Camera size={16} /> Mark cleared</Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <AssignedComplaints fetcher={truckApi.assigned} />

      <Modal open={!!clearing} onClose={() => setClearing(null)} title={`Clear ${clearing?.name || ""}`}>
        <div className="space-y-4">
          <p className="text-sm text-forest-900/60">Take a photo of the empty point as proof. Load now: {clearing?.currentLoadTons} t.</p>
          <label className="block rounded-3xl border-2 border-dashed border-forest-900/20 bg-white p-5 text-center cursor-pointer hover:border-forest-700">
            {photo ? <img src={URL.createObjectURL(photo)} alt="" className="mx-auto max-h-52 rounded-2xl" /> :
              <span className="flex flex-col items-center gap-2 text-forest-900/60"><Camera size={30} /> Tap to take / choose photo</span>}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setPhoto(e.target.files[0])} />
          </label>
          <Field label="Tons removed (leave empty = everything)">
            <input type="number" step="0.5" min="0.5" value={tons} onChange={(e) => setTons(e.target.value)} className={inputCls} placeholder={String(clearing?.currentLoadTons ?? "")} />
          </Field>
          <Button className="w-full" size="lg" variant="lime" disabled={!photo} loading={busy} onClick={submit}><CheckCircle2 size={20} /> Confirm cleared</Button>
        </div>
      </Modal>
    </div>
  );
}
