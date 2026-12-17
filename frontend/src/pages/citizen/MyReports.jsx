import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Camera } from "lucide-react";
import { complaintApi } from "../../api";
import { photoUrl } from "../../api/axios";
import { Button, Card, Empty, PageTitle, Spinner, fmtTime } from "../../components/ui";

export const STATUS = {
  OPEN: { label: "Received", cls: "bg-fill-yellow/15 text-[#a87a10]", step: 1 },
  ASSIGNED: { label: "Van assigned", cls: "bg-blue-100 text-blue-700", step: 2 },
  RESOLVED: { label: "Cleaned", cls: "bg-fill-green/15 text-fill-green", step: 3 },
};

export default function MyReports() {
  const [items, setItems] = useState(null);
  useEffect(() => { complaintApi.mine().then(setItems).catch(() => setItems([])); }, []);
  return (
    <div>
      <PageTitle kicker="Track" title="My reports"><Link to="/citizen/report"><Button size="sm" variant="lime"><Camera size={16} /> New</Button></Link></PageTitle>
      {items === null ? <Spinner /> : items.length === 0 ? <Card><Empty icon={Inbox} title="No reports yet" text="Your reports and their progress show here." /></Card> : (
        <div className="space-y-3">
          {items.map((c) => {
            const s = STATUS[c.status];
            return (
              <Card key={c.id} className="p-4 flex gap-4">
                <img src={photoUrl(c.photoUrl)} alt="" className="w-24 h-24 rounded-2xl object-cover bg-forest-50" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold">Report #{c.id}</p><span className={`text-xs font-bold px-2.5 py-1 rounded-full ${s.cls}`}>{s.label}</span></div>
                  <p className="text-sm text-forest-900/60 truncate">{c.description || c.wasteType || "Waste report"}</p>
                  <p className="text-xs text-forest-900/50">{fmtTime(c.createdAt)}{c.assignedVehicle ? ` · ${c.assignedVehicle}` : ""}</p>
                  <div className="flex gap-1.5 mt-2.5">{[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= s.step ? "bg-fill-green" : "bg-forest-900/10"}`} />)}</div>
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
