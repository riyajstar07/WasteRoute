import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Camera, Star } from "lucide-react";
import { complaintApi } from "../../api";
import { errMsg, photoUrl } from "../../api/axios";
import { useToast } from "../../components/Toast";
import { Button, Card, Empty, PageTitle, Spinner, fmtTime } from "../../components/ui";

export const STATUS = {
  OPEN: { label: "Received", cls: "bg-fill-yellow/15 text-[#a87a10]", step: 1 },
  ASSIGNED: { label: "Van assigned", cls: "bg-blue-100 text-blue-700", step: 2 },
  RESOLVED: { label: "Cleaned", cls: "bg-fill-green/15 text-fill-green", step: 3 },
};
const REJECTED = { label: "Closed, not confirmed", cls: "bg-fill-red/10 text-fill-red", step: 0 };
/** Status label of a report; a report closed as fake is RESOLVED with rejected = true. */
export const statusOf = (c) => (c.rejected ? REJECTED : STATUS[c.status]);

export default function MyReports() {
  const [items, setItems] = useState(null);
  const toast = useToast();
  const rate = async (id, stars) => {
    try {
      const r = await complaintApi.rate(id, stars);
      setItems((all) => all.map((x) => (x.id === id ? r : x)));
      toast("Thanks for rating");
    } catch (e) { toast(errMsg(e), "error"); }
  };
  useEffect(() => { complaintApi.mine().then(setItems).catch(() => setItems([])); }, []);
  return (
    <div>
      <PageTitle kicker="Track" title="My reports"><Link to="/citizen/report"><Button size="sm" variant="lime"><Camera size={16} /> New</Button></Link></PageTitle>
      {items === null ? <Spinner /> : items.length === 0 ? <Card><Empty icon={Inbox} title="No reports yet" text="Your reports and their progress show here." /></Card> : (
        <div className="space-y-3">
          {items.map((c) => {
            const s = statusOf(c);
            return (
              <Card key={c.id} className="p-4 flex gap-4">
                <img src={photoUrl(c.photoUrl)} alt="" className="w-24 h-24 rounded-2xl object-cover bg-forest-50" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold">Report #{c.id}</p><span className={`text-xs font-bold px-2.5 py-1 rounded-full ${s.cls}`}>{s.label}</span></div>
                  <p className="text-sm text-forest-900/60 truncate">{c.description || c.wasteType || "Waste report"}</p>
                  <p className="text-xs text-forest-900/50">{fmtTime(c.createdAt)}{c.assignedVehicle ? ` · ${c.assignedVehicle}` : ""}</p>
                  <div className="flex gap-1.5 mt-2.5">{[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= s.step ? "bg-fill-green" : "bg-forest-900/10"}`} />)}</div>
                  {c.citizenPoints > 0 && <p className="mt-2 text-sm font-bold text-forest-700">You got {c.citizenPoints} points</p>}
                  {c.pointsNote && <p className="mt-2 text-sm text-forest-900/70">{c.pointsNote}</p>}
                  {(c.canRate || c.stars) && (
                    <div className="mt-2 flex items-center gap-1">
                      <span className="text-sm text-forest-900/60 mr-1">{c.stars ? "Your rating" : "Rate the cleaning"}</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} disabled={!c.canRate} onClick={() => rate(c.id, n)} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} className="p-1">
                          <Star size={20} className={n <= (c.stars || 0) ? "fill-lime-glow text-lime-glow" : "text-forest-900/30"} />
                        </button>
                      ))}
                    </div>
                  )}
                  {c.cleanedPhotoUrl && (
                    <a href={photoUrl(c.cleanedPhotoUrl)} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 text-sm text-forest-700">
                      <img src={photoUrl(c.cleanedPhotoUrl)} alt="" className="w-12 h-12 rounded-xl object-cover" /> Photo after cleaning
                    </a>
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
