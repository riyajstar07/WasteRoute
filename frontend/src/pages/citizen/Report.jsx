import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bone, BrickWall, Camera, CircleEllipsis, House, Layers, Leaf, MapPin, Milk, Send } from "lucide-react";
import { aiApi, complaintApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useMyLocation } from "../../hooks/useMyLocation";
import { useToast } from "../../components/Toast";
import PointMap from "../../components/PointMap";
import LocationBar from "../../components/LocationBar";
import { Button, Card, Field, PageTitle, inputCls } from "../../components/ui";
import { t } from "../../i18n";

const TYPES = ["HOUSEHOLD", "PLASTIC", "CONSTRUCTION", "GARDEN", "DEAD_ANIMAL", "MIXED", "OTHER"];
const ICON = { HOUSEHOLD: House, PLASTIC: Milk, CONSTRUCTION: BrickWall, GARDEN: Leaf, DEAD_ANIMAL: Bone, MIXED: Layers, OTHER: CircleEllipsis };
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
    <div className="max-w-5xl">
      <PageTitle kicker={t("Report waste")} title={t("Send a photo")} />
      <div className="grid md:grid-cols-2 gap-5">
        <Card className="p-5 space-y-4">
          <label className="block rounded-2xl border-2 border-dashed border-forest-900/20 bg-forest-50/50 p-6 text-center cursor-pointer hover:border-forest-700 transition">
            {photo ? <img src={URL.createObjectURL(photo)} alt="" className="mx-auto max-h-60 rounded-2xl" /> : (
              <span className="flex flex-col items-center gap-3 text-forest-900/70 py-6">
                <span className="w-16 h-16 rounded-full bg-lime-glow grid place-items-center text-forest-950"><Camera size={30} /></span>
                <b className="text-forest-900">{t("Take a photo")}</b>
                {config.aiEnabled && <span className="text-xs">{t("Type and size get filled from the photo")}</span>}
              </span>
            )}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files[0])} />
          </label>
          {ai && <p className="text-sm text-forest-700 flex items-center gap-2">{t("Reading the photo…")}</p>}
          <Field label={t("What is it?")}>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {TYPES.map((w) => {
                const I = ICON[w];
                return (
                  <button key={w} type="button" aria-pressed={f.wasteType === w} onClick={() => setF((o) => ({ ...o, wasteType: w }))}
                    className={`flex flex-col items-center justify-center gap-1.5 min-h-19 px-1 py-2 rounded-xl text-sm font-medium border transition ${f.wasteType === w ? "bg-forest-900 text-white border-forest-900" : "bg-white border-forest-900/15 hover:border-forest-700"}`}>
                    <I size={22} strokeWidth={1.75} /> {t(nice(w))}
                  </button>
                );
              })}
            </div>
          </Field>
          <Field label={t("How big?")}>
            <div className="grid grid-cols-3 gap-2">
              {SIZES.map((s) => <button key={s} onClick={() => setF((o) => ({ ...o, size: s }))} className={`h-11 rounded-xl font-medium border ${f.size === s ? "bg-forest-900 text-white border-forest-900" : "bg-white border-forest-900/15"}`}>{t(nice(s))}</button>)}
            </div>
          </Field>
          <Field label={t("Note (optional)")}>
            <textarea rows={2} value={f.description} onChange={(e) => setF((o) => ({ ...o, description: e.target.value }))} className={`${inputCls} h-auto py-3`} placeholder={t("e.g. Pile near the bus stop")} />
          </Field>
        </Card>
        <Card className="p-5 space-y-3">
          <p className="font-semibold flex items-center gap-2"><MapPin size={18} /> {t("Where is it?")}</p>
          <LocationBar loc={loc} />
          <PointMap me={loc.pos} onPick={loc.demo ? loc.setDemoPos : null} height={280} />
          <p className="text-xs text-forest-900/70">{loc.pos.lat.toFixed(5)}, {loc.pos.lng.toFixed(5)}</p>
          <Button size="lg" variant="lime" className="w-full" disabled={!photo} loading={busy} onClick={submit}><Send size={20} /> {t("Send report")}</Button>
        </Card>
      </div>
    </div>
  );
}
