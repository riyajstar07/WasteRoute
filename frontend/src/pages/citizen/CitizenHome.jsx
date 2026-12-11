import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Leaf } from "lucide-react";
import { pointApi } from "../../api";
import { useMyLocation } from "../../hooks/useMyLocation";
import PointMap from "../../components/PointMap";
import LocationBar from "../../components/LocationBar";
import { Badge, BinMeter, Button, Card, PageTitle, colourLabel } from "../../components/ui";

export default function CitizenHome() {
  const loc = useMyLocation();
  const [points, setPoints] = useState([]);
  useEffect(() => { pointApi.list(loc.pos.lat, loc.pos.lng).then(setPoints).catch(() => {}); }, [loc.pos.lat, loc.pos.lng]);
  const green = points.filter((p) => p.colour === "GREEN").length;
  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="bg-forest-900 route-texture text-white p-6 sm:p-8 flex flex-wrap items-center gap-6 justify-between">
          <div className="max-w-md">
            <p className="text-xs uppercase tracking-[0.18em] text-lime-glow font-bold flex items-center gap-1.5"><Leaf size={14} /> Keep your street clean</p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold mt-2">Saw waste on the road?</h1>
            <p className="text-white/70 mt-2">Take one photo. We send it to the nearest van and tell you when it's cleaned.</p>
          </div>
          <Link to="/citizen/report"><Button variant="lime" size="lg"><Camera size={22} /> Report waste</Button></Link>
        </div>
      </Card>

      <div>
        <PageTitle kicker={`${green} of ${points.length} points have space`} title="Collection points near you" />
        <LocationBar loc={loc} />
        <div className="mt-3"><PointMap points={points} me={loc.pos} onPick={loc.demo ? loc.setDemoPos : null} height={400}
          renderPopup={(p) => <div><b>{p.name}</b><br />{p.fillPercent}% full · {p.distanceKm} km</div>} /></div>
        <div className="flex flex-wrap gap-3 mt-3">{Object.entries(colourLabel).map(([k, v]) => <Badge key={k} colour={k}>{v}</Badge>)}</div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {points.slice(0, 8).map((p) => (
          <Card key={p.id} className="p-4 flex items-center gap-3">
            <BinMeter percent={p.fillPercent} colour={p.colour} size={48} />
            <div className="min-w-0"><p className="font-semibold text-sm truncate">{p.name}</p><p className="text-xs text-forest-900/60">{p.distanceKm} km</p></div>
          </Card>
        ))}
      </div>
    </div>
  );
}
