import { useCallback, useEffect, useState } from "react";
import { Camera, CheckCircle2, Navigation, MessageSquareWarning } from "lucide-react";
import { complaintApi } from "../api";
import { errMsg, photoUrl } from "../api/axios";
import { useToast } from "./Toast";
import { Button, Card, Modal, fmtTime } from "./ui";
import { t } from "../i18n";

const nice = (s) => s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ");

/** Citizen reports that the admin assigned to this driver's or truck's vehicle. The vehicle marks them cleaned with a photo. */
export default function AssignedComplaints({ fetcher }) {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [cleaning, setCleaning] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetcher().then((d) => setItems(d.filter((c) => c.status === "ASSIGNED"))).catch(() => {});
  }, [fetcher]);
  useEffect(() => { load(); }, [load]);

  const close = () => { setCleaning(null); setPhoto(null); };
  const submit = async () => {
    setBusy(true);
    try {
      await complaintApi.resolve(cleaning.id, photo);
      toast(`Report #${cleaning.id} marked cleaned. You got 25 points.`);
      close();
      load();
    } catch (e) {
      toast(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  };

  if (!items.length) return null;
  return (
    <div>
      <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><MessageSquareWarning size={20} className="text-fill-yellow" /> {t("Citizen reports for you")}</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {items.map((c) => (
          <Card key={c.id} className="p-3">
            <div className="flex gap-3">
              <img src={photoUrl(c.photoUrl)} alt="" className="w-20 h-20 rounded-2xl object-cover bg-forest-50" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold">#{c.id} · {t(nice(c.wasteType || "WASTE"))}{c.size ? ` · ${t(nice(c.size))}` : ""}</p>
                <p className="text-sm text-forest-900/70 line-clamp-2">{c.description || t("No description")}</p>
                <p className="text-xs text-forest-900/70">{fmtTime(c.createdAt)}</p>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}`} target="_blank" rel="noreferrer"
                className="flex-1 h-10 rounded-2xl border border-forest-900/15 text-forest-900 font-semibold text-sm flex items-center justify-center gap-1.5"><Navigation size={16} /> {t("Directions")}</a>
              <Button size="sm" className="flex-1" onClick={() => setCleaning(c)}><CheckCircle2 size={16} /> {t("Mark cleaned")}</Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!cleaning} onClose={close} title={t("Report #{id} cleaned", { id: cleaning?.id })}>
        <div className="space-y-4">
          <p className="text-sm text-forest-900/70">{t("Take a photo of the spot after cleaning. The citizen and the admin will see it.")}</p>
          <label className="block rounded-2xl border-2 border-dashed border-forest-900/20 bg-white p-5 text-center cursor-pointer hover:border-forest-700">
            {photo ? <img src={URL.createObjectURL(photo)} alt="" className="mx-auto max-h-52 rounded-2xl" /> :
              <span className="flex flex-col items-center gap-2 text-forest-900/70"><Camera size={30} /> {t("Tap to take / choose photo")}</span>}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setPhoto(e.target.files[0])} />
          </label>
          <Button className="w-full" size="lg" variant="lime" disabled={!photo} loading={busy} onClick={submit}><CheckCircle2 size={20} /> {t("Confirm cleaned")}</Button>
        </div>
      </Modal>
    </div>
  );
}
