import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Camera } from "lucide-react";
import { pointApi } from "../../api";
import { useMyLocation } from "../../hooks/useMyLocation";
import PointMap from "../../components/PointMap";
import LocationBar from "../../components/LocationBar";
import Street from "../../components/Street";
import { BinMeter, Card, PageTitle, colourLabel } from "../../components/ui";
import { t } from "../../i18n";

export default function CitizenHome() {
  const loc = useMyLocation();
  const [points, setPoints] = useState([]);
  const [focus, setFocus] = useState(null);
  useEffect(() => { pointApi.list(loc.pos.lat, loc.pos.lng).then(setPoints).catch(() => {}); }, [loc.pos.lat, loc.pos.lng]);
  const green = points.filter((p) => p.colour === "GREEN").length;
  const near = [...points].sort((a, b) => a.distanceKm - b.distanceKm);
  return (
    <div className="space-y-8">
      <section className="bg-forest-900 text-white rounded-2xl overflow-hidden grid md:grid-cols-[1.1fr_1fr] items-end">
        <div className="p-6 sm:p-8 self-center">
          <h1 className="text-2xl sm:text-4xl font-bold leading-tight">{t("Waste dumped on your street?")}</h1>
          <p className="text-white/80 mt-3 max-w-md">{t("Take one photo. We send it to the nearest van and tell you when it's cleaned.")}</p>
          <Link to="/citizen/report" className="inline-flex items-center gap-2 mt-6 h-14 px-6 rounded-2xl bg-lime-glow hover:bg-[#D9982A] text-forest-950 text-lg font-semibold transition"><Camera size={22} /> {t("Report waste")}</Link>
        </div>
        <Street bins={false} className="w-full" />
      </section>

      <section>
        <PageTitle kicker={t("{n} of {total} points have space", { n: green, total: points.length })} title={t("Collection points near you")}><LocationBar loc={loc} /></PageTitle>
        <div className="grid lg:grid-cols-[1.7fr_1fr] gap-4">
          <PointMap points={points} me={loc.pos} onPick={loc.demo ? loc.setDemoPos : null} height={440} legend focus={focus}
            renderPopup={(p) => <div><b>{p.name}</b><br />{t("{fillPercent}% full · {distanceKm} km", { fillPercent: p.fillPercent, distanceKm: p.distanceKm })}</div>} />
          <Card className="lg:h-[440px] overflow-y-auto divide-y divide-forest-900/8">
            {near.map((p) => (
              <button key={p.id} onClick={() => setFocus([p.latitude, p.longitude])} className="w-full px-4 py-3 flex items-center gap-4 text-left hover:bg-forest-50 transition">
                <BinMeter percent={p.fillPercent} colour={p.colour} size={46} />
                <span className="min-w-0"><span className="block font-semibold truncate">{p.name}</span><span className="text-sm text-forest-900/70">{t("{distanceKm} km", { distanceKm: p.distanceKm })} · {colourLabel[p.colour]}</span></span>
              </button>
            ))}
          </Card>
        </div>
      </section>
    </div>
  );
}
