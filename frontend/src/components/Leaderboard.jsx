import { useEffect, useState } from "react";
import { rewardApi } from "../api";
import { Card, Spinner } from "./ui";
import { t } from "../i18n";

/** Points earned this month, top ten for one role. */
export default function Leaderboard({ role }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { setRows(null); rewardApi.leaderboard(role).then(setRows).catch(() => setRows([])); }, [role]);
  return (
    <Card className="divide-y divide-forest-900/8">
      {rows === null ? <Spinner /> : rows.length === 0 ? <p className="p-5 text-sm text-forest-900/70">{t("No points earned this month yet.")}</p> :
        rows.map((r) => (
          <div key={r.rank} className={`flex items-center gap-4 px-4 py-3 ${r.me ? "bg-lime-glow/20" : ""}`}>
            <span className="w-7 text-center font-bold text-forest-900/70">{r.rank}</span>
            <p className="flex-1 font-semibold">{r.name}{r.me && ` ${t("(you)")}`}</p>
            <p className="font-bold">{r.points}</p>
          </div>
        ))}
    </Card>
  );
}
