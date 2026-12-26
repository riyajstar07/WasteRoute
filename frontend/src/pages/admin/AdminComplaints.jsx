import { useEffect, useState } from "react";
import { Inbox, CheckCircle2, MapPin, Ban } from "lucide-react";
import { adminApi } from "../../api";
import { errMsg, photoUrl } from "../../api/axios";
import { useToast } from "../../components/Toast";
import { Button, Card, Empty, Modal, PageTitle, Spinner, fmtTime, inputCls } from "../../components/ui";
import { statusOf } from "../citizen/MyReports";
import { t } from "../../i18n";

export default function AdminComplaints() {
  const toast = useToast();
  const [filter, setFilter] = useState("");
  const [items, setItems] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [fake, setFake] = useState(null);
  const load = () => adminApi.complaints(filter || undefined).then(setItems);
  useEffect(() => { load(); }, [filter]); // eslint-disable-line
  useEffect(() => { adminApi.vehicles().then((v) => setVehicles(v.filter((x) => x.active))); }, []);

  const update = async (id, body, ok) => { try { await adminApi.updateComplaint(id, body); toast(ok); load(); } catch (e) { toast(errMsg(e), "error"); } };

  const reject = async () => {
    try { await adminApi.rejectComplaint(fake.id); toast("Report closed as fake"); load(); } catch (e) { toast(errMsg(e), "error"); } finally { setFake(null); }
  };

  return (
    <div className="space-y-5">
      <PageTitle kicker={t("From citizens")} title={t("Complaints")} />
      <div className="inline-flex rounded-full bg-white border border-forest-900/10 p-1">
        {[["", "All"], ["OPEN", "New"], ["ASSIGNED", "Assigned"], ["RESOLVED", "Cleaned"]].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`px-4 h-9 rounded-full text-sm font-semibold ${filter === k ? "bg-forest-900 text-white" : "text-forest-900/70"}`}>{t(l)}</button>
        ))}
      </div>
      {items === null ? <Spinner /> : items.length === 0 ? <Card><Empty icon={Inbox} title={t("No complaints here")} /></Card> : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((c) => {
            const s = statusOf(c);
            return (
              <Card key={c.id} className="p-4 flex gap-4">
                <a href={photoUrl(c.photoUrl)} target="_blank" rel="noreferrer"><img src={photoUrl(c.photoUrl)} alt="" className="w-28 h-28 rounded-2xl object-cover bg-forest-50" /></a>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold">#{c.id} · {c.userName}</p><span className={`text-xs font-bold px-2.5 py-1 rounded-full ${s.cls}`}>{t(s.label)}</span></div>
                  <p className="text-sm text-forest-900/70">{[c.wasteType, c.size].filter(Boolean).map((x) => t(x.charAt(0) + x.slice(1).toLowerCase().replace("_", " "))).join(" · ")}{c.description ? `: ${c.description}` : ""}</p>
                  <p className="text-xs text-forest-900/70 flex items-center gap-1"><MapPin size={12} />
                    <a className="underline" href={`https://www.google.com/maps?q=${c.latitude},${c.longitude}`} target="_blank" rel="noreferrer">{c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}</a> · {fmtTime(c.createdAt)}</p>
                  {c.status !== "RESOLVED" && (
                    <div className="flex gap-2 pt-1">
                      <select className={`${inputCls} h-10 text-sm`} value={c.assignedVehicleId || ""} onChange={(e) => e.target.value && update(c.id, { assignedVehicleId: Number(e.target.value) }, "Assigned")}>
                        <option value="">{t("Assign vehicle…")}</option>
                        {vehicles.map((v) => <option key={v.id} value={v.id}>{v.regNumber} ({t(v.type === "VAN" ? "Van" : "Truck")})</option>)}
                      </select>
                      <Button size="sm" variant="lime" onClick={() => update(c.id, { status: "RESOLVED" }, "Marked cleaned")} aria-label={t("Mark cleaned")} title={t("Mark cleaned")}><CheckCircle2 size={16} /></Button>
                      <Button size="sm" variant="ghost" onClick={() => setFake(c)} aria-label={t("Close as fake")} title={t("Close as fake")}><Ban size={16} /></Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <Modal open={!!fake} onClose={() => setFake(null)} title={t("Close report #{id} as fake?", { id: fake?.id })}>
        <p>{t("{name} gets no points for it. After 3 fake reports their points stop. You cannot undo this.", { name: fake?.userName })}</p>
        <Button variant="danger" className="w-full mt-5" onClick={reject}>{t("Close as fake")}</Button>
      </Modal>
    </div>
  );
}
