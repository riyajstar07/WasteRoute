import { useEffect, useState } from "react";
import { Navigation, MessageSquareWarning } from "lucide-react";
import { photoUrl } from "../api/axios";
import { Card, fmtTime } from "./ui";

/** Citizen reports that the admin assigned to this driver's or truck's vehicle. */
export default function AssignedComplaints({ fetcher }) {
  const [items, setItems] = useState([]);
  useEffect(() => { fetcher().then((d) => setItems(d.filter((c) => c.status === "ASSIGNED"))).catch(() => {}); }, [fetcher]);
  if (!items.length) return null;
  return (
    <div>
      <h2 className="font-display text-xl font-bold mb-3 flex items-center gap-2"><MessageSquareWarning size={20} className="text-fill-yellow" /> Citizen reports for you</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {items.map((c) => (
          <Card key={c.id} className="p-3 flex gap-3">
            <img src={photoUrl(c.photoUrl)} alt="" className="w-20 h-20 rounded-2xl object-cover bg-forest-50" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold">#{c.id} · {c.wasteType || "Waste"} · {c.size || ""}</p>
              <p className="text-sm text-forest-900/60 line-clamp-2">{c.description || "No description"}</p>
              <p className="text-xs text-forest-900/50">{fmtTime(c.createdAt)}</p>
            </div>
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}`} target="_blank" rel="noreferrer"
              className="self-center w-11 h-11 rounded-2xl bg-forest-900 text-white grid place-items-center" aria-label="Directions"><Navigation size={18} /></a>
          </Card>
        ))}
      </div>
    </div>
  );
}
