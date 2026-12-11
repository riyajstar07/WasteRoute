import { Crosshair, MousePointerClick } from "lucide-react";

/** Shows where "you" are and lets the user switch between real GPS and demo (tap-on-map) location. */
export default function LocationBar({ loc }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <div className="inline-flex rounded-full bg-white border border-forest-900/10 p-1">
        <button onClick={() => loc.setDemo(false)} className={`px-3 h-8 rounded-full font-semibold flex items-center gap-1.5 ${!loc.demo ? "bg-forest-900 text-white" : "text-forest-900/60"}`}>
          <Crosshair size={15} /> Real GPS
        </button>
        <button onClick={() => loc.setDemo(true)} className={`px-3 h-8 rounded-full font-semibold flex items-center gap-1.5 ${loc.demo ? "bg-forest-900 text-white" : "text-forest-900/60"}`}>
          <MousePointerClick size={15} /> Demo
        </button>
      </div>
      <span className="text-forest-900/60">
        {loc.demo ? "Tap the map to set where you are" : loc.gpsError ? `GPS: ${loc.gpsError}` : "Using your phone location"}
      </span>
    </div>
  );
}
