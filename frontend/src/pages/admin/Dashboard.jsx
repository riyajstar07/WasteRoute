import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, Volume2, Siren, Truck, Weight, MessageSquareWarning, Timer } from "lucide-react";
import { adminApi, aiApi, pointApi } from "../../api";
import { useAuth } from "../../context/AuthContext";
import PointMap from "../../components/PointMap";
import { Button, Card, PageTitle, colourHex } from "../../components/ui";
import { speak } from "../../components/Sahayak";
import { locale, t } from "../../i18n";

function Stat({ icon: I, label, value, alert }) {
  return (
    <div className="bg-white p-4 sm:p-5">
      <p className={`text-3xl font-bold ${alert ? "text-fill-red" : ""}`}>{value}</p>
      <p className="text-sm text-forest-900/70 mt-1 flex items-start gap-1.5"><I size={16} className="mt-0.5 shrink-0" />{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const { config } = useAuth();
  const [s, setS] = useState(null);
  const [daily, setDaily] = useState([]);
  const [busiest, setBusiest] = useState([]);
  const [points, setPoints] = useState([]);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const load = () => {
      adminApi.summary().then(setS).catch(() => {});
      adminApi.daily(14).then((d) => setDaily(d.map((x) => ({ ...x, day: new Date(x.date).toLocaleDateString(locale, { day: "numeric", month: "short" }) })))).catch(() => {});
      adminApi.busiest().then(setBusiest).catch(() => {});
      pointApi.list(config.demoLat, config.demoLng).then(setPoints).catch(() => {});
    };
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [config.demoLat, config.demoLng]);

  const exportCsv = async () => {
    const blob = await adminApi.exportCsv();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "wasteroute-dumps.csv";
    a.click();
  };

  const total = s ? s.greenPoints + s.yellowPoints + s.redPoints : 0;
  return (
    <div className="space-y-6">
      <PageTitle kicker={t("All zones")} title={t("Today")}>
        <Button size="sm" variant="ghost" onClick={exportCsv}><Download size={16} /> {t("CSV")}</Button>
      </PageTitle>

      <Card className="overflow-hidden">
        <div className="bg-forest-900 text-white p-5 sm:p-6 flex flex-wrap gap-4 items-start">
          <div className="flex-1 min-w-[220px]">
            <p className="text-sm text-white/70">{t("Summary")}</p>
            <p className="hindi text-lg mt-1 leading-relaxed">{summary ? summary.reply : t("Get a plain-language summary of today in Hindi.")}</p>
          </div>
          <div className="flex gap-2">
            {summary && <button onClick={() => speak(summary.reply)} className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center" aria-label={t("Read aloud")}><Volume2 size={18} /></button>}
            <Button variant="lime" size="sm" onClick={() => aiApi.adminSummary().then(setSummary)}>{summary ? t("Refresh") : t("Summarise")}</Button>
          </div>
        </div>
      </Card>

      {s && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-px bg-forest-900/10 border border-forest-900/10 rounded-2xl overflow-hidden">
          <Stat icon={Weight} label={t("Tons collected today")} value={s.tonsCollectedToday} />
          <Stat icon={Truck} label={t("Trips today")} value={s.tripsToday} />
          <Stat icon={Siren} label={t("Open escalations")} value={s.openEscalations} alert={s.openEscalations > 0} />
          <Stat icon={MessageSquareWarning} label={t("Open complaints")} value={s.openComplaints} />
          <Stat icon={Timer} label={t("Avg truck response (min)")} value={s.avgTruckResponseMinutes} />
        </div>
      )}

      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold">{t("Points right now")}</h2>
            {s && <span className="text-sm text-forest-900/70">{t("{overallFillPercent}% of all capacity used", { overallFillPercent: s.overallFillPercent })}</span>}
          </div>
          {s && (
            <div className="flex h-4 rounded-full overflow-hidden mb-2">
              {[["GREEN", s.greenPoints], ["YELLOW", s.yellowPoints], ["RED", s.redPoints]].map(([k, n]) => n > 0 &&
                <div key={k} style={{ width: `${(n / total) * 100}%`, background: colourHex[k] }} />)}
            </div>
          )}
          {s && <p className="text-sm text-forest-900/70 mb-4">{t("{greenPoints} green · {yellowPoints} yellow · {redPoints} red", { greenPoints: s.greenPoints, yellowPoints: s.yellowPoints, redPoints: s.redPoints })}</p>}
          <PointMap points={points} height={320} renderPopup={(p) => <div><b>{p.name}</b><br />{t("{fillPercent}% · {currentLoadTons}/{capacityTons} t", { fillPercent: p.fillPercent, currentLoadTons: p.currentLoadTons, capacityTons: p.capacityTons })}</div>} />
        </Card>
        <Card className="p-5">
          <h2 className="text-xl font-bold mb-4">{t("Busiest points · 7 days")}</h2>
          <div className="space-y-3">
            {busiest.map((b, i) => (
              <div key={b.pointId}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{i + 1}. {b.name}</span><span className="text-forest-900/70">{t("{tons} t", { tons: b.tons })}</span></div>
                <div className="h-2.5 rounded-full bg-forest-50 mt-1.5"><div className="h-full rounded-full bg-forest-700" style={{ width: `${(b.tons / (busiest[0]?.tons || 1)) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-xl font-bold mb-4">{t("Waste collected in tons · last 14 days")}</h2>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={daily} margin={{ left: -18 }}>
              <CartesianGrid vertical={false} stroke="#1F4D3A14" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip cursor={{ fill: "#E3A63B33" }} contentStyle={{ borderRadius: 16, border: "1px solid #1F4D3A1a" }} formatter={(v) => [t("{tons} t", { tons: v }), t("Collected")]} />
              <Bar dataKey="tons" fill="#285E48" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
