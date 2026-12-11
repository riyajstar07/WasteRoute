import { useEffect, useState } from "react";
import { History, Inbox } from "lucide-react";
import { driverApi } from "../../api";
import { Card, Empty, PageTitle, Spinner, fmtTime } from "../../components/ui";
import AssignedComplaints from "../../components/AssignedComplaints";

export default function Trips() {
  const [trips, setTrips] = useState(null);
  useEffect(() => { driverApi.trips().then(setTrips).catch(() => setTrips([])); }, []);
  const today = trips?.filter((t) => new Date(t.dumpedAt).toDateString() === new Date().toDateString()) || [];
  return (
    <div className="space-y-6">
      <PageTitle kicker="Your work" title="My trips" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card className="p-5"><p className="text-sm text-forest-900/60">Trips today</p><p className="font-display text-4xl font-extrabold">{today.length}</p></Card>
        <Card className="p-5"><p className="text-sm text-forest-900/60">Tons today</p><p className="font-display text-4xl font-extrabold">{today.reduce((s, t) => s + t.loadTons, 0).toFixed(1)}</p></Card>
      </div>
      <AssignedComplaints fetcher={driverApi.assigned} />
      <Card className="divide-y divide-forest-900/8">
        {trips === null ? <Spinner /> : trips.length === 0 ? <Empty icon={Inbox} title="No trips yet" text="Your unloads will show here." /> :
          trips.map((t) => (
            <div key={t.id} className="flex items-center gap-4 p-4">
              <span className="w-11 h-11 rounded-2xl bg-forest-50 text-forest-700 grid place-items-center"><History size={20} /></span>
              <div className="flex-1"><p className="font-semibold">{t.pointName}</p><p className="text-sm text-forest-900/60">{fmtTime(t.dumpedAt)}</p></div>
              <p className="font-display font-bold text-lg">{t.loadTons} t</p>
            </div>
          ))}
      </Card>
    </div>
  );
}
