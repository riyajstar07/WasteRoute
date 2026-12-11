import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Sparkles, Send, MapPin } from "lucide-react";
import { aiApi, complaintApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useMyLocation } from "../../hooks/useMyLocation";
import { useToast } from "../../components/Toast";
import PointMap from "../../components/PointMap";
import LocationBar from "../../components/LocationBar";
import { Button, Card, Field, PageTitle, inputCls } from "../../components/ui";

const TYPES = ["HOUSEHOLD", "PLASTIC", "CONSTRUCTION", "GARDEN", "DEAD_ANIMAL", "MIXED", "OTHER"];
const SIZES = ["SMALL", "MEDIUM", "LARGE"];
const nice = (s) => s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ");

export default function Report() {
  const { config } = useAuth();
  const loc = useMyLocation();
  const toast = useToast();
  const nav = useNavigate();
  const [photo, setPhoto] = useState(null);
  const [f, setF] = useState({ description: "", wasteType: "", size: "" });
  const [ai, setAi] = useState(false);
  const [busy, setBusy] = useState(false);

  const pick = async (file) => {
    setPhoto(file);
    if (!file || !config.aiEnabled) return;
    setAi(true);
    try {
      const r = await aiApi.fromPhoto(file);
      if (r.isWaste === false) toast("This photo may not show waste. Please check.", "info");
      setF({ description: r.description, wasteType: r.wasteType, size: r.size });
      toast("Sahayak filled the details from your photo. Change anything that's wrong.", "info");
    } catch { /* user fills manually */ } finally { setAi(false); }
  };

  const submit = async () => {
    setBusy(true);
    try {
      const c = await complaintApi.create(photo, loc.pos.lat, loc.pos.lng, f.description, f.wasteType, f.size);
      toast(`Report #${c.id} sent. Thank you!`);
      nav("/citizen/reports");
    } catch (e) { toast(errMsg(e), "error"); } finally { setBusy(false); }
  };

  return (
    <div className="max-w-3xl">
      <PageTitle kicker="Report waste" title="One photo is enough" />
      <div className="grid md:grid-cols-2 gap-5">
        <Card className="p-5 space-y-4">
          <label className="block rounded-3xl border-2 border-dashed border-forest-900/20 bg-forest-50/50 p-6 text-center cursor-pointer hover:border-forest-700 transition">
            {photo ? <img src={URL.createObjectURL(photo)} alt="" className="mx-auto max-h-60 rounded-2xl" /> : (
              <span className="flex flex-col items-center gap-3 text-forest-900/60 py-6">
                <span className="w-16 h-16 rounded-full bg-lime-glow grid place-items-center text-forest-950"><Camera size={30} /></span>
                <b className="text-forest-900">Take a photo</b>
                {config.aiEnabled && <span className="text-xs flex items-center gap-1"><Sparkles size={13} /> Sahayak will fill the details</span>}
              </span>
            )}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files[0])} />
          </label>
          {ai && <p className="text-sm text-forest-700 flex items-center gap-2"><Sparkles size={16} className="animate-pulse" /> Looking at your photo…</p>}
          <Field label="What is it?">
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => <button key={t} onClick={() => setF((o) => ({ ...o, wasteType: t }))} className={`px-3 h-9 rounded-full text-sm font-semibold border ${f.wasteType === t ? "bg-forest-900 text-white border-forest-900" : "bg-white border-forest-900/15"}`}>{nice(t)}</button>)}
            </div>
          </Field>
          <Field label="How big?">
            <div className="grid grid-cols-3 gap-2">
              {SIZES.map((s) => <button key={s} onClick={() => setF((o) => ({ ...o, size: s }))} className={`h-11 rounded-2xl font-semibold border ${f.size === s ? "bg-forest-900 text-white border-forest-900" : "bg-white border-forest-900/15"}`}>{nice(s)}</button>)}
            </div>
          </Field>
          <Field label="Note (optional)">
            <textarea rows={2} value={f.description} onChange={(e) => setF((o) => ({ ...o, description: e.target.value }))} className={`${inputCls} h-auto py-3`} placeholder="e.g. Pile near the bus stop" />
          </Field>
        </Card>
        <Card className="p-5 space-y-3">
          <p className="font-semibold flex items-center gap-2"><MapPin size={18} /> Where is it?</p>
          <LocationBar loc={loc} />
          <PointMap me={loc.pos} onPick={loc.demo ? loc.setDemoPos : null} height={280} />
          <p className="text-xs text-forest-900/50">{loc.pos.lat.toFixed(5)}, {loc.pos.lng.toFixed(5)}</p>
          <Button size="lg" variant="lime" className="w-full" disabled={!photo} loading={busy} onClick={submit}><Send size={20} /> Send report</Button>
        </Card>
      </div>
    </div>
  );
}
