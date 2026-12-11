import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, Sparkles, Volume2, Siren, Truck, Weight, MessageSquareWarning, Timer } from "lucide-react";
import { adminApi, aiApi, pointApi } from "../../api";
import { useAuth } from "../../context/AuthContext";
import PointMap from "../../components/PointMap";
import { Button, Card, PageTitle, colourHex } from "../../components/ui";
import { speak } from "../../components/Sahayak";

function Stat({ icon: I, label, value, tone }) {
  return (
    <Card className="p-5">
      <span className={`w-10 h-10 rounded-2xl grid place-items-center ${tone || "bg-forest-50 text-forest-700"}`}><I size={20} /></span>
      <p className="font-display text-3xl font-extrabold mt-3">{value}</p>
      <p className="text-sm text-forest-900/60">{label}</p>
    </Card>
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
      adminApi.daily(14).then((d) => setDaily(d.map((x) => ({ ...x, day: new Date(x.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) })))).catch(() => {});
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
      <PageTitle kicker="City overview · live" title="Today in WasteRoute">
        <Button size="sm" variant="ghost" onClick={exportCsv}><Download size={16} /> CSV</Button>
      </PageTitle>

      <Card className="overflow-hidden">
        <div className="bg-forest-900 route-texture text-white p-5 sm:p-6 flex flex-wrap gap-4 items-start">
          <span className="w-11 h-11 rounded-2xl bg-lime-glow text-forest-950 grid place-items-center shrink-0"><Sparkles size={22} /></span>
          <div className="flex-1 min-w-[220px]">
            <p className="text-xs uppercase tracking-[0.18em] text-lime-glow font-bold">Sahayak summary</p>
            <p className="hindi text-lg mt-1 leading-relaxed">{summary ? summary.reply : "Get a plain-language summary of today in Hindi."}</p>
          </div>
          <div className="flex gap-2">
            {summary && <button onClick={() => speak(summary.reply)} className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center" aria-label="Read aloud"><Volume2 size={18} /></button>}
            <Button variant="lime" size="sm" onClick={() => aiApi.adminSummary().then(setSummary)}>{summary ? "Refresh" : "Summarise"}</Button>
          </div>
        </div>
      </Card>

      {s && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Stat icon={Weight} label="Tons collected today" value={s.tonsCollectedToday} />
          <Stat icon={Truck} label="Trips today" value={s.tripsToday} />
          <Stat icon={Siren} label="Open escalations" value={s.openEscalations} tone={s.openEscalations ? "bg-fill-red/10 text-fill-red" : undefined} />
          <Stat icon={MessageSquareWarning} label="Open complaints" value={s.openComplaints} />
          <Stat icon={Timer} label="Avg truck response (min)" value={s.avgTruckResponseMinutes} />
        </div>
      )}

      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl font-bold">Points right now</h2>
            {s && <span className="text-sm text-forest-900/60">{s.overallFillPercent}% of all capacity used</span>}
          </div>
          {s && (
            <div className="flex h-4 rounded-full overflow-hidden mb-2">
              {[["GREEN", s.greenPoints], ["YELLOW", s.yellowPoints], ["RED", s.redPoints]].map(([k, n]) => n > 0 &&
                <div key={k} style={{ width: `${(n / total) * 100}%`, background: colourHex[k] }} />)}
            </div>
          )}
          {s && <p className="text-sm text-forest-900/60 mb-4">{s.greenPoints} green · {s.yellowPoints} yellow · {s.redPoints} red</p>}
          <PointMap points={points} height={320} renderPopup={(p) => <div><b>{p.name}</b><br />{p.fillPercent}% · {p.currentLoadTons}/{p.capacityTons} t</div>} />
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-xl font-bold mb-4">Busiest points · 7 days</h2>
          <div className="space-y-3">
            {busiest.map((b, i) => (
              <div key={b.pointId}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{i + 1}. {b.name}</span><span className="text-forest-900/60">{b.tons} t</span></div>
                <div className="h-2.5 rounded-full bg-forest-50 mt-1.5"><div className="h-full rounded-full bg-forest-700" style={{ width: `${(b.tons / (busiest[0]?.tons || 1)) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-display text-xl font-bold mb-4">Waste collected · last 14 days</h2>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={daily} margin={{ left: -18 }}>
              <CartesianGrid vertical={false} stroke="#0E3B2E14" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip cursor={{ fill: "#C8F16933" }} contentStyle={{ borderRadius: 16, border: "1px solid #0E3B2E1a" }} formatter={(v, n) => [n === "tons" ? `${v} t` : v, n === "tons" ? "Collected" : "Clearings"]} />
              <Bar dataKey="tons" fill="#14503F" radius={[8, 8, 0, 0]} />
              <Bar dataKey="clearings" fill="#9CCB2E" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
