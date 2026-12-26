import { useEffect, useState } from "react";
import { Inbox } from "lucide-react";
import { truckApi } from "../../api";
import { photoUrl } from "../../api/axios";
import { Card, Empty, PageTitle, Spinner, fmtTime } from "../../components/ui";
import { t } from "../../i18n";

export default function TruckHistory() {
  const [items, setItems] = useState(null);
  useEffect(() => { truckApi.history().then(setItems).catch(() => setItems([])); }, []);
  return (
    <div>
      <PageTitle kicker={t("Proof of work")} title={t("Clearing history")} />
      {items === null ? <Spinner /> : items.length === 0 ? <Card><Empty icon={Inbox} title={t("Nothing cleared yet")} /></Card> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((c) => (
            <Card key={c.clearingId} className="overflow-hidden">
              {c.photoUrl ? <img src={photoUrl(c.photoUrl)} alt="" className="w-full h-36 object-cover bg-forest-50" /> : <div className="h-36 bg-forest-50" />}
              <div className="p-4">
                <p className="font-semibold">{c.pointName}</p>
                <p className="text-sm text-forest-900/70">{t("{clearedTons} t removed · {clearedAt}", { clearedTons: c.clearedTons, clearedAt: fmtTime(c.clearedAt) })}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
