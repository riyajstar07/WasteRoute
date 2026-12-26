import { useEffect, useState } from "react";
import { Bell, Siren, AlertTriangle, MessageSquareWarning, Info, CheckCheck } from "lucide-react";
import { notificationApi } from "../api";
import { Button, Card, Empty, PageTitle, Spinner, fmtTime } from "../components/ui";
import { t } from "../i18n";

const ICON = { TRUCK_ALERT: [AlertTriangle, "text-fill-yellow bg-fill-yellow/15"], URGENT_ALERT: [Siren, "text-fill-red bg-fill-red/10"],
  ESCALATION: [Siren, "text-fill-red bg-fill-red/10"], COMPLAINT: [MessageSquareWarning, "text-blue-600 bg-blue-100"], INFO: [Info, "text-forest-700 bg-forest-50"] };

export default function Notifications() {
  const [d, setD] = useState(null);
  const load = () => notificationApi.list().then(setD).catch(() => setD({ items: [] }));
  useEffect(() => { load(); }, []);
  return (
    <div className="max-w-2xl">
      <PageTitle kicker={d?.unread ? t("{n} unread", { n: d.unread }) : ""} title={t("Alerts")}>
        {d?.unread > 0 && <Button size="sm" variant="ghost" onClick={() => notificationApi.readAll().then(load)}><CheckCheck size={16} /> {t("Mark all read")}</Button>}
      </PageTitle>
      <Card className="divide-y divide-forest-900/8">
        {d === null ? <Spinner /> : d.items.length === 0 ? <Empty icon={Bell} title={t("No alerts")} text={t("You're all caught up.")} /> :
          d.items.map((n) => {
            const [I, cls] = ICON[n.type] || ICON.INFO;
            return (
              <div key={n.id} className={`flex gap-4 p-4 ${n.read ? "opacity-60" : ""}`}>
                <span className={`w-11 h-11 shrink-0 rounded-2xl grid place-items-center ${cls}`}><I size={20} /></span>
                <div className="flex-1"><p className="font-medium">{t(n.message)}</p><p className="text-xs text-forest-900/70 mt-0.5">{fmtTime(n.createdAt)}</p></div>
                {!n.read && <span className="w-2.5 h-2.5 mt-2 rounded-full bg-lime-deep" />}
              </div>
            );
          })}
      </Card>
    </div>
  );
}
