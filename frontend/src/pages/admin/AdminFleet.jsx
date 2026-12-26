import { useEffect, useState } from "react";
import { Plus, Truck, Users, Map as MapIcon, Ban, CheckCircle2 } from "lucide-react";
import { adminApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useToast } from "../../components/Toast";
import { Button, Card, Field, Modal, PageTitle, inputCls } from "../../components/ui";
import { t } from "../../i18n";

const ROLE = { DRIVER: "Van driver", TRUCK: "Truck team", ADMIN: "Admin", CITIZEN: "Citizen" };

export default function AdminFleet() {
  const toast = useToast();
  const [tab, setTab] = useState("vehicles");
  const [vehicles, setVehicles] = useState([]);
  const [users, setUsers] = useState([]);
  const [zones, setZones] = useState([]);
  const [vForm, setVForm] = useState(null);
  const [uForm, setUForm] = useState(null);
  const [zone, setZone] = useState("");

  const load = () => { adminApi.vehicles().then(setVehicles); adminApi.users().then(setUsers); adminApi.zones().then(setZones); };
  useEffect(load, []);
  const run = async (fn, ok) => { try { await fn(); toast(ok); load(); return true; } catch (e) { toast(errMsg(e), "error"); return false; } };

  const saveVehicle = async () => {
    const b = { ...vForm, capacityTons: Number(vForm.capacityTons), driverId: vForm.driverId ? Number(vForm.driverId) : null, zoneId: vForm.zoneId ? Number(vForm.zoneId) : null };
    if (await run(() => (vForm.id ? adminApi.updateVehicle(vForm.id, b) : adminApi.createVehicle(b)), "Vehicle saved")) setVForm(null);
  };
  const saveUser = async () => {
    const b = { ...uForm, zoneId: uForm.zoneId ? Number(uForm.zoneId) : null };
    if (await run(() => adminApi.createUser(b), "User created")) setUForm(null);
  };
  const people = (type) => users.filter((u) => u.role === (type === "VAN" ? "DRIVER" : "TRUCK"));

  return (
    <div className="space-y-6">
      <PageTitle kicker={t("Fleet & people")} title={t("Vehicles, users, zones")} />
      <div className="flex w-fit rounded-full bg-white border border-forest-900/10 p-1">
        {[["vehicles", Truck, "Vehicles"], ["users", Users, "Users"], ["zones", MapIcon, "Zones"]].map(([k, I, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 h-10 rounded-full font-semibold flex items-center gap-2 ${tab === k ? "bg-forest-900 text-white" : "text-forest-900/70"}`}><I size={16} />{t(l)}</button>
        ))}
      </div>

      {tab === "vehicles" && (
        <>
          <Button size="sm" onClick={() => setVForm({ regNumber: "", type: "VAN", capacityTons: 1, driverId: "", zoneId: "" })}><Plus size={16} /> {t("Add vehicle")}</Button>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {vehicles.map((v) => (
              <Card key={v.id} className={`p-4 ${v.active ? "" : "opacity-50"}`}>
                <div className="flex items-start gap-3">
                  <span className={`w-11 h-11 rounded-2xl grid place-items-center ${v.type === "TRUCK" ? "bg-forest-900 text-lime-glow" : "bg-lime-glow text-forest-950"}`}><Truck size={20} /></span>
                  <div className="flex-1">
                    <p className="font-bold">{v.regNumber}</p>
                    <p className="text-sm text-forest-900/70">{t("{type} · {capacityTons} t · {zone}", { type: t(v.type === "VAN" ? "Van" : "Truck"), capacityTons: v.capacityTons, zone: v.zoneName || t("No zone") })}</p>
                    <p className="text-sm">{v.driverName || <span className="text-fill-red">{t("No driver")}</span>}</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="ghost" className="flex-1" onClick={() => setVForm({ id: v.id, regNumber: v.regNumber, type: v.type, capacityTons: v.capacityTons, driverId: v.driverId || "", zoneId: v.zoneId || "" })}>{t("Edit")}</Button>
                  <Button size="sm" variant="ghost" className="flex-1" onClick={() => run(() => adminApi.vehicleStatus(v.id, !v.active), v.active ? "Vehicle deactivated" : "Vehicle activated")}>{v.active ? t("Deactivate") : t("Activate")}</Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {tab === "users" && (
        <>
          <Button size="sm" onClick={() => setUForm({ name: "", phone: "", password: "", role: "DRIVER", zoneId: "" })}><Plus size={16} /> {t("Add user")}</Button>
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-forest-900/70 border-b border-forest-900/8">{["Name", "Phone", "Role", "Zone / vehicle", "Status", ""].map((h) => <th key={h} className="px-4 py-3">{t(h)}</th>)}</tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-forest-900/5">
                    <td className="px-4 py-3 font-semibold">{u.name}</td>
                    <td className="px-4 py-3">{u.phone}</td>
                    <td className="px-4 py-3">{t(ROLE[u.role])}</td>
                    <td className="px-4 py-3">{[u.zoneName, u.vehicle?.regNumber].filter(Boolean).join(" · ") || "—"}</td>
                    <td className="px-4 py-3">{u.status === "ACTIVE" ? <span className="text-fill-green font-semibold">{t("Active")}</span> : <span className="text-fill-red font-semibold">{t("Blocked")}</span>}</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => run(() => adminApi.userStatus(u.id, u.status === "ACTIVE" ? "BLOCKED" : "ACTIVE"), "Status changed")}>
                        {u.status === "ACTIVE" ? <><Ban size={15} /> {t("Block")}</> : <><CheckCircle2 size={15} /> {t("Unblock")}</>}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {tab === "zones" && (
        <Card className="p-5 max-w-lg space-y-4">
          <div className="flex gap-2">
            <input className={inputCls} placeholder={t("New zone name")} value={zone} onChange={(e) => setZone(e.target.value)} />
            <Button onClick={async () => { if (await run(() => adminApi.createZone(zone), "Zone added")) setZone(""); }} disabled={!zone.trim()}><Plus size={16} /> {t("Add")}</Button>
          </div>
          {zones.map((z) => <div key={z.id} className="flex items-center gap-3 p-3 rounded-2xl bg-forest-50"><MapIcon size={18} className="text-forest-700" /><span className="font-semibold">{z.name}</span></div>)}
        </Card>
      )}

      <Modal open={!!vForm} onClose={() => setVForm(null)} title={vForm?.id ? t("Edit vehicle") : t("Add vehicle")}>
        {vForm && (
          <div className="space-y-3">
            <Field label={t("Registration number")}><input className={inputCls} value={vForm.regNumber} onChange={(e) => setVForm({ ...vForm, regNumber: e.target.value.toUpperCase() })} placeholder={t("UP32-V-1234")} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("Type")}><select className={inputCls} value={vForm.type} onChange={(e) => setVForm({ ...vForm, type: e.target.value, driverId: "" })}><option value="VAN">{t("Van")}</option><option value="TRUCK">{t("Truck")}</option></select></Field>
              <Field label={t("Capacity (tons)")}><input type="number" step="0.5" className={inputCls} value={vForm.capacityTons} onChange={(e) => setVForm({ ...vForm, capacityTons: e.target.value })} /></Field>
            </div>
            <Field label={vForm.type === "VAN" ? t("Driver") : t("Truck team")}><select className={inputCls} value={vForm.driverId} onChange={(e) => setVForm({ ...vForm, driverId: e.target.value })}>
              <option value="">{t("Not assigned")}</option>{people(vForm.type).map((u) => <option key={u.id} value={u.id}>{u.name} ({u.phone})</option>)}</select></Field>
            <Field label={t("Zone")}><select className={inputCls} value={vForm.zoneId} onChange={(e) => setVForm({ ...vForm, zoneId: e.target.value })}>
              <option value="">{t("No zone")}</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select></Field>
            <Button className="w-full" onClick={saveVehicle}>{t("Save vehicle")}</Button>
          </div>
        )}
      </Modal>

      <Modal open={!!uForm} onClose={() => setUForm(null)} title={t("Add user")}>
        {uForm && (
          <div className="space-y-3">
            <Field label={t("Name")}><input className={inputCls} value={uForm.name} onChange={(e) => setUForm({ ...uForm, name: e.target.value })} /></Field>
            <Field label={t("Phone (10 digits)")}><input className={inputCls} inputMode="numeric" maxLength={10} value={uForm.phone} onChange={(e) => setUForm({ ...uForm, phone: e.target.value.replace(/\D/g, "") })} /></Field>
            <Field label={t("Temporary password (8+ characters)")}><input type="password" className={inputCls} value={uForm.password} onChange={(e) => setUForm({ ...uForm, password: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("Role")}><select className={inputCls} value={uForm.role} onChange={(e) => setUForm({ ...uForm, role: e.target.value })}>{["DRIVER", "TRUCK", "ADMIN"].map((r) => <option key={r} value={r}>{t(ROLE[r])}</option>)}</select></Field>
              <Field label={t("Zone")}><select className={inputCls} value={uForm.zoneId} onChange={(e) => setUForm({ ...uForm, zoneId: e.target.value })}><option value="">{t("No zone")}</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select></Field>
            </div>
            <Button className="w-full" onClick={saveUser}>{t("Create user")}</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
