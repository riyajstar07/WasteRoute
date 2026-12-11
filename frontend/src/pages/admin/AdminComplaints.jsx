import { useEffect, useState } from "react";
import { Inbox, CheckCircle2, MapPin } from "lucide-react";
import { adminApi } from "../../api";
import { errMsg, photoUrl } from "../../api/axios";
import { useToast } from "../../components/Toast";
import { Button, Card, Empty, PageTitle, Spinner, fmtTime, inputCls } from "../../components/ui";
import { STATUS } from "../citizen/MyReports";

export default function AdminComplaints() {
  const toast = useToast();
  const [filter, setFilter] = useState("");
  const [items, setItems] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const load = () => adminApi.complaints(filter || undefined).then(setItems);
  useEffect(() => { load(); }, [filter]); // eslint-disable-line
  useEffect(() => { adminApi.vehicles().then((v) => setVehicles(v.filter((x) => x.active))); }, []);

  const update = async (id, body, ok) => { try { await adminApi.updateComplaint(id, body); toast(ok); load(); } catch (e) { toast(errMsg(e), "error"); } };

  return (
    <div className="space-y-5">
      <PageTitle kicker="From citizens" title="Complaints" />
      <div className="inline-flex rounded-full bg-white border border-forest-900/10 p-1">
        {[["", "All"], ["OPEN", "New"], ["ASSIGNED", "Assigned"], ["RESOLVED", "Cleaned"]].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`px-4 h-9 rounded-full text-sm font-semibold ${filter === k ? "bg-forest-900 text-white" : "text-forest-900/60"}`}>{l}</button>
        ))}
      </div>
      {items === null ? <Spinner /> : items.length === 0 ? <Card><Empty icon={Inbox} title="No complaints here" /></Card> : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((c) => {
            const s = STATUS[c.status];
            return (
              <Card key={c.id} className="p-4 flex gap-4">
                <a href={photoUrl(c.photoUrl)} target="_blank" rel="noreferrer"><img src={photoUrl(c.photoUrl)} alt="" className="w-28 h-28 rounded-2xl object-cover bg-forest-50" /></a>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold">#{c.id} · {c.userName}</p><span className={`text-xs font-bold px-2.5 py-1 rounded-full ${s.cls}`}>{s.label}</span></div>
                  <p className="text-sm text-forest-900/70">{[c.wasteType, c.size].filter(Boolean).join(" · ") || "—"}{c.description ? ` — ${c.description}` : ""}</p>
                  <p className="text-xs text-forest-900/50 flex items-center gap-1"><MapPin size={12} />
                    <a className="underline" href={`https://www.google.com/maps?q=${c.latitude},${c.longitude}`} target="_blank" rel="noreferrer">{c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}</a> · {fmtTime(c.createdAt)}</p>
                  {c.status !== "RESOLVED" && (
                    <div className="flex gap-2 pt-1">
                      <select className={`${inputCls} h-10 text-sm`} value={c.assignedVehicleId || ""} onChange={(e) => e.target.value && update(c.id, { assignedVehicleId: Number(e.target.value) }, "Assigned")}>
                        <option value="">Assign vehicle…</option>
                        {vehicles.map((v) => <option key={v.id} value={v.id}>{v.regNumber} ({v.type.toLowerCase()})</option>)}
                      </select>
                      <Button size="sm" variant="lime" onClick={() => update(c.id, { status: "RESOLVED" }, "Marked cleaned")}><CheckCircle2 size={16} /></Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
