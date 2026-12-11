import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Plus, Pencil, QrCode, Printer, RefreshCw, Power } from "lucide-react";
import { adminApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import PointMap from "../../components/PointMap";
import { Badge, BinMeter, Button, Card, Field, Modal, PageTitle, Spinner, inputCls } from "../../components/ui";

const blank = { name: "", address: "", latitude: "", longitude: "", capacityTons: 10, zoneId: "" };

export default function AdminPoints() {
  const { config } = useAuth();
  const toast = useToast();
  const [points, setPoints] = useState(null);
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState(null); // {id?, ...fields}
  const [qr, setQr] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => adminApi.points().then(setPoints);
  useEffect(() => { load(); adminApi.zones().then(setZones); }, []);

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...form, latitude: Number(form.latitude), longitude: Number(form.longitude), capacityTons: Number(form.capacityTons), zoneId: form.zoneId ? Number(form.zoneId) : null };
      const p = form.id ? await adminApi.updatePoint(form.id, body) : await adminApi.createPoint(body);
      toast(form.id ? "Point updated" : "Point created. Print its QR and fix it on the board.");
      setForm(null);
      load();
      if (!form.id) setQr(p);
    } catch (e) { toast(errMsg(e), "error"); } finally { setBusy(false); }
  };
  const toggle = async (p) => { try { await adminApi.pointStatus(p.id, !p.active); load(); } catch (e) { toast(errMsg(e), "error"); } };
  const regen = async () => {
    if (!window.confirm("The old QR sticker will stop working. Continue?")) return;
    const p = await adminApi.regenerateQr(qr.id); setQr(p); load(); toast("New QR created");
  };
  const print = () => {
    const w = window.open("", "_blank", "width=480,height=640");
    w.document.write(`<html><body style="font-family:sans-serif;text-align:center;padding:30px">
      <h2 style="margin:0">WasteRoute</h2><p style="margin:4px 0 16px">${qr.name}</p>${document.getElementById("qr-svg").outerHTML}
      <p style="font-family:monospace;font-size:18px">${qr.qrToken}</p><p>Drivers: scan this when you unload</p></body></html>`);
    w.document.close(); w.focus(); w.print();
  };

  return (
    <div className="space-y-6">
      <PageTitle kicker={`${points?.length ?? 0} points`} title="Dumping points">
        <Button size="sm" onClick={() => setForm({ ...blank, latitude: config.demoLat, longitude: config.demoLng })}><Plus size={16} /> Add point</Button>
      </PageTitle>
      {points === null ? <Spinner /> : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-forest-900/50 border-b border-forest-900/8">
              {["Point", "Fill", "Load", "Zone", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
            </tr></thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.id} className={`border-b border-forest-900/5 ${p.active ? "" : "opacity-50"}`}>
                  <td className="px-4 py-3"><p className="font-semibold">{p.name}</p><p className="text-xs text-forest-900/50">{p.address}</p></td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><BinMeter percent={p.fillPercent} colour={p.colour} size={40} /></div></td>
                  <td className="px-4 py-3 whitespace-nowrap">{p.currentLoadTons} / {p.capacityTons} t{p.reservedTons > 0 && <span className="block text-xs text-forest-900/50">{p.reservedTons} t reserved</span>}</td>
                  <td className="px-4 py-3">{p.zoneName || "—"}</td>
                  <td className="px-4 py-3">{p.active ? <Badge colour={p.colour}>{p.colour.toLowerCase()}</Badge> : <span className="text-xs font-semibold">Inactive</span>}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setQr(p)} aria-label="QR"><QrCode size={16} /></Button>
                      <Button size="sm" variant="ghost" onClick={() => setForm({ id: p.id, name: p.name, address: p.address || "", latitude: p.latitude, longitude: p.longitude, capacityTons: p.capacityTons, zoneId: p.zoneId || "" })} aria-label="Edit"><Pencil size={16} /></Button>
                      <Button size="sm" variant="ghost" onClick={() => toggle(p)} aria-label={p.active ? "Deactivate" : "Activate"}><Power size={16} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "Edit point" : "New dumping point"} wide>
        {form && (
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-3">
              <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Point J - Mandi Gate" /></Field>
              <Field label="Address"><input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Capacity (tons)"><input type="number" className={inputCls} value={form.capacityTons} onChange={(e) => setForm({ ...form, capacityTons: e.target.value })} /></Field>
                <Field label="Zone"><select className={inputCls} value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>
                  <option value="">No zone</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Latitude"><input className={inputCls} value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} /></Field>
                <Field label="Longitude"><input className={inputCls} value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} /></Field>
              </div>
              <Button className="w-full" loading={busy} onClick={save}>{form.id ? "Save changes" : "Create point"}</Button>
            </div>
            <div>
              <p className="text-sm font-semibold text-forest-900/80 mb-1.5">Tap the map to place the point</p>
              <PointMap me={{ lat: Number(form.latitude) || config.demoLat, lng: Number(form.longitude) || config.demoLng }} height={330}
                onPick={(lat, lng) => setForm({ ...form, latitude: lat.toFixed(6), longitude: lng.toFixed(6) })} />
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!qr} onClose={() => setQr(null)} title="QR board label">
        {qr && (
          <div className="text-center">
            <p className="font-semibold">{qr.name}</p>
            <div className="inline-block bg-white p-5 rounded-3xl mt-4 border border-forest-900/10"><QRCodeSVG id="qr-svg" value={qr.qrToken} size={210} level="M" /></div>
            <p className="font-mono text-lg mt-3">{qr.qrToken}</p>
            <div className="flex gap-2 justify-center mt-5">
              <Button onClick={print}><Printer size={18} /> Print</Button>
              <Button variant="ghost" onClick={regen}><RefreshCw size={18} /> New QR</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
