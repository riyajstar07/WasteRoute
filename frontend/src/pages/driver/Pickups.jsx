import { useCallback, useEffect, useState } from "react";
import { Camera, Inbox, Navigation, PackageCheck } from "lucide-react";
import { pickupApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useMyLocation } from "../../hooks/useMyLocation";
import { useToast } from "../../components/Toast";
import LocationBar from "../../components/LocationBar";
import { Button, Card, Empty, Field, Modal, PageTitle, Spinner, inputCls } from "../../components/ui";
import { STREAMS } from "../../components/waste";
import { t } from "../../i18n";

const EMPTY = { wetKg: "", dryKg: "", sanitaryKg: "", specialKg: "", code: "" };

export default function Pickups() {
  const { user } = useAuth();
  const loc = useMyLocation();
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [at, setAt] = useState(null);
  const [f, setF] = useState(EMPTY);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => pickupApi.forDriver(loc.pos.lat, loc.pos.lng).then(setItems)
    .catch((e) => { setItems((x) => x || []); toast(errMsg(e), "error"); }), [loc.pos.lat, loc.pos.lng]); // eslint-disable-line
  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  const act = async (fn, id, done) => {
    setBusy(id);
    try { await fn(id); toast(done); } catch (e) { toast(errMsg(e), "error"); } finally { setBusy(null); load(); }
  };
  const openCollect = (p) => { setAt(p); setF(EMPTY); setPhoto(null); setError(null); };
  const total = STREAMS.reduce((s, x) => s + (Number(f[x.key]) || 0), 0);

  const collect = async () => {
    setBusy("collect");
    setError(null);
    try {
      const weights = Object.fromEntries(STREAMS.map((s) => [s.key, Number(f[s.key]) || 0]));
      await pickupApi.collect(at.id, photo, { ...weights, code: f.code, latitude: loc.pos.lat, longitude: loc.pos.lng });
      setAt(null);
      toast("Pickup recorded. Check in at a dumping point to unload it.");
      load();
    } catch (e) {
      setError(errMsg(e));
      if (e?.response?.status === 409) load();
    } finally { setBusy(null); }
  };

  if (!user.vehicle) return <Card><Empty icon={PackageCheck} title={t("No van assigned yet")} text={t("Ask your admin to assign a van to your account.")} /></Card>;
  const mine = items?.filter((p) => p.status === "ACCEPTED") || [];
  const loaded = items?.filter((p) => p.status === "COLLECTED") || [];
  const free = items?.filter((p) => p.status === "REQUESTED") || [];
  const Place = ({ p }) => (
    <div className="flex-1 min-w-48">
      <p className="font-semibold text-lg leading-tight">{p.site.name}</p>
      <p className="text-sm text-forest-900/70 mt-0.5">{p.site.address}</p>
      <p className="text-sm mt-1">{t("About {kg} kg", { kg: p.estimatedKg })} · {t("{distanceKm} km", { distanceKm: p.distanceKm })}</p>
      {p.note && <p className="text-sm mt-1">{p.note}</p>}
    </div>
  );

  return (
    <div className="space-y-7 max-w-4xl">
      <PageTitle kicker={t("Societies, hotels and offices")} title={t("Gate pickups")}><LocationBar loc={loc} noMap /></PageTitle>
      {loaded.length > 0 && (
        <p className="rounded-xl bg-lime-glow/20 px-4 py-3">{t("In your van: {kg} kg from {list}. It is marked unloaded when you check in at a dumping point.", { kg: Math.round(loaded.reduce((s, p) => s + p.totalKg, 0) * 10) / 10, list: loaded.map((p) => p.site.name).join(", ") })}</p>
      )}
      {mine.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-3">{t("You are going to")}</h2>
          <div className="space-y-3">
            {mine.map((p) => (
              <Card key={p.id} className="p-5 flex flex-wrap items-center gap-4">
                <Place p={p} />
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.site.latitude},${p.site.longitude}`} target="_blank" rel="noreferrer"
                    className="h-12 px-4 rounded-xl border border-forest-900/15 bg-white font-semibold inline-flex items-center gap-2"><Navigation size={18} /> {t("Directions")}</a>
                  <Button variant="lime" className="flex-1 whitespace-nowrap" onClick={() => openCollect(p)}>{t("Record pickup")}</Button>
                </div>
                <div className="w-full flex flex-wrap gap-x-5 text-sm font-semibold -mt-1">
                  <button className="underline py-1" disabled={busy === p.id} onClick={() => act(pickupApi.release, p.id, "Pickup given back")}>{t("I can't come")}</button>
                  {loc.demo && <button className="underline py-1" onClick={() => loc.setDemoPos(p.site.latitude, p.site.longitude)}>{t("Demo: stand at the gate")}</button>}
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
      <section>
        <h2 className="text-xl font-bold mb-3">{t("Waiting for a van")}</h2>
        {items === null ? <Spinner /> : free.length === 0 ? <Card><Empty icon={Inbox} title={t("No pickups waiting")} text={t("New requests show here.")} /></Card> : (
          <Card className="divide-y divide-forest-900/8">
            {free.map((p) => (
              <div key={p.id} className="p-5 flex flex-wrap items-center gap-4">
                <Place p={p} />
                <Button className="w-full sm:w-auto" loading={busy === p.id} onClick={() => act(pickupApi.accept, p.id, "Pickup is yours")}>{t("I'll take it")}</Button>
              </div>
            ))}
          </Card>
        )}
      </section>

      <Modal open={!!at} onClose={() => setAt(null)} title={at?.site.name}>
        <div className="space-y-4">
          <div>
            <p className="font-semibold mb-2">{t("Weight in kg")}</p>
            <div className="grid grid-cols-2 gap-3">
              {STREAMS.map((s) => (
                <label key={s.key} className="block">
                  <span className="text-sm font-semibold flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: s.colour }} />{s.label}</span>
                  <span className="block text-xs text-forest-900/70 mb-1.5">{s.hint}</span>
                  <input type="number" inputMode="decimal" min="0" step="0.1" placeholder="0" className={inputCls} value={f[s.key]} onChange={(e) => setF({ ...f, [s.key]: e.target.value })} />
                </label>
              ))}
            </div>
            <p className="mt-2 font-semibold">{t("Total {kg} kg", { kg: Math.round(total * 10) / 10 })}</p>
          </div>
          <label className="block rounded-2xl border-2 border-dashed border-forest-900/20 bg-white p-4 text-center">
            {photo ? <img src={URL.createObjectURL(photo)} alt="" className="mx-auto max-h-40 rounded-xl" /> :
              <span className="flex items-center justify-center gap-2 text-forest-900/70"><Camera size={24} /> {t("Photo of the scale or the loaded waste")}</span>}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setPhoto(e.target.files[0])} />
          </label>
          <Field label={t("Show the weights at the gate and ask for the 4-digit code")}>
            <input inputMode="numeric" maxLength={4} autoComplete="off" className={`${inputCls} text-2xl font-bold tracking-[0.3em]`} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.replace(/\D/g, "") })} />
          </Field>
          {error && <p className="rounded-xl bg-fill-red/10 text-fill-red px-4 py-3 text-sm font-medium">{error}</p>}
          <Button size="lg" variant="lime" className="w-full" disabled={!photo || total <= 0 || f.code.length !== 4} loading={busy === "collect"} onClick={collect}>{t("Save pickup")}</Button>
        </div>
      </Modal>
    </div>
  );
}
