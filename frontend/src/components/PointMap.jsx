import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from "react-leaflet";
import { colourHex, colourLabel } from "./ui";

const pinIcon = (p, selected) =>
  L.divIcon({
    className: `pin ${selected ? "pin-selected" : ""}`,
    html: `<div class="pin-body" style="background:${colourHex[p.colour]}"><span>${p.fillPercent}</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -30],
  });
const meIcon = L.divIcon({ className: "", html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => { if (center) map.flyTo(center, map.getZoom(), { duration: 0.6 }); }, [center?.[0], center?.[1]]); // eslint-disable-line
  return null;
}
function ClickToSet({ onPick }) {
  useMapEvents({ click: (e) => onPick && onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** Map with coloured "fill %" pins. onPick (demo mode) lets the user tap to set their location. */
export default function PointMap({ points = [], me, selectedId, onSelect, onPick, focus, height = 420, radius, renderPopup, legend }) {
  const center = me ? [me.lat, me.lng] : points[0] ? [points[0].latitude, points[0].longitude] : [26.8467, 80.9462];
  return (
    <div className="relative isolate rounded-2xl overflow-hidden border border-forest-900/15" style={{ height }}>
      <MapContainer center={center} zoom={14} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
        <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Recenter center={focus || center} />
        <ClickToSet onPick={onPick} />
        {me && <Marker position={[me.lat, me.lng]} icon={meIcon} />}
        {me && radius && <Circle center={[me.lat, me.lng]} radius={radius} pathOptions={{ color: "#2563eb", weight: 1, fillOpacity: 0.06 }} />}
        {points.map((p) => (
          <Marker key={p.id} position={[p.latitude, p.longitude]} icon={pinIcon(p, p.id === selectedId)}
            eventHandlers={{ click: () => onSelect && onSelect(p) }}>
            {renderPopup && <Popup>{renderPopup(p)}</Popup>}
          </Marker>
        ))}
      </MapContainer>
      {legend && (
        <div className="absolute z-[500] left-2 bottom-7 sm:bottom-2 flex flex-col gap-1 rounded-xl bg-white/95 px-3 py-2 text-xs font-medium text-forest-950 pointer-events-none">
          {Object.entries(colourLabel).map(([k, v]) => <span key={k} className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: colourHex[k] }} />{v}</span>)}
        </div>
      )}
    </div>
  );
}
