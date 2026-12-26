import { useCallback, useEffect, useState } from "react";
import { Download, Inbox, MapPin, Pencil, Printer, QrCode, Truck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { pickupApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useMyLocation } from "../../hooks/useMyLocation";
import { useToast } from "../../components/Toast";
import LocationBar from "../../components/LocationBar";
import PointMap from "../../components/PointMap";
import { Button, Card, Empty, Field, Modal, PageTitle, Spinner, fmtTime, inputCls } from "../../components/ui";
import { STREAMS } from "../../components/waste";
import { locale, t } from "../../i18n";

const KINDS = { SOCIETY: "Housing society", HOTEL: "Hotel or restaurant", HOSPITAL: "Hospital", SCHOOL: "School or college", OFFICE: "Office or mall", OTHER: "Other" };
const receiptUrl = (p) => `${window.location.origin}/receipt/${p.token}`;
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };

function SiteForm({ site, onSaved, onCancel }) {
  const loc = useMyLocation();
  const toast = useToast();
  const [f, setF] = useState(site || { name: "", kind: "SOCIETY", address: "" });
  // an existing place keeps its gate until the user moves it
  const [gate, setGate] = useState(site ? { lat: site.latitude, lng: site.longitude } : null);
  const [busy, setBusy] = useState(false);
  const at = gate || loc.pos;
  const save = async () => {
    setBusy(true);
    try {
      onSaved(await pickupApi.saveSite({ name: f.name, kind: f.kind, address: f.address, latitude: at.lat, longitude: at.lng }));
      toast("Saved");
    } catch (e) { toast(errMsg(e), "error"); } finally { setBusy(false); }
  };
  return (
    <div className="grid md:grid-cols-2 gap-5">
      <Card className="p-5 space-y-4">
        <Field label={t("Name")}><input className={inputCls} maxLength={100} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t("e.g. Green Park Apartments")} /></Field>
        <Field label={t("What kind of place?")}>
          <select className={inputCls} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
            {Object.entries(KINDS).map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}
          </select>
        </Field>
        <Field label={t("Address")}><input className={inputCls} maxLength={200} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder={t("Street, area, city")} /></Field>
        <p className="text-sm text-forest-900/70">
          {t("From April 2026, places that make 100 kg of waste a day, use 40,000 litres of water a day, or have 20,000 sq m of floor area must register with the CPCB portal and file a return by 30 June every year.")}{" "}
          <a className="underline" href="https://pib.gov.in/PressReleasePage.aspx?PRID=2219676" target="_blank" rel="noreferrer">{t("Read the government note")}</a>
        </p>
      </Card>
      <Card className="p-5 space-y-3">
        <p className="font-semibold flex items-center gap-2"><MapPin size={18} /> {t("Where is the gate?")}</p>
        {site ? <p className="text-sm text-forest-900/70">{t("Tap the map to move the gate")}</p> : <LocationBar loc={loc} />}
        <PointMap me={at} onPick={site ? (lat, lng) => setGate({ lat, lng }) : loc.demo ? loc.setDemoPos : null} height={250} />
        <p className="text-sm text-forest-900/70">{t("The van must be at this spot to record a pickup.")}</p>
        <div className="flex gap-2">
          {onCancel && <Button variant="ghost" onClick={onCancel}>{t("Cancel")}</Button>}
          <Button className="flex-1" variant="lime" disabled={!f.name.trim() || !f.address.trim()} loading={busy} onClick={save}>{t("Save")}</Button>
        </div>
      </Card>
    </div>
  );
}

const STATUS = {
  REQUESTED: "Waiting for a van",
  ACCEPTED: "Van is coming",
  COLLECTED: "In the van, not unloaded yet",
  DELIVERED: "Unloaded",
};

function OpenPickup({ p, onCancel }) {
  const waiting = p.status !== "COLLECTED";
  return (
    <Card className="p-5 flex flex-wrap items-center gap-5">
      <span className="w-12 h-12 rounded-xl bg-forest-50 text-forest-700 grid place-items-center"><Truck size={24} /></span>
      <div className="flex-1 min-w-48">
        <p className="font-semibold text-lg">{t(STATUS[p.status])}</p>
        <p className="text-sm text-forest-900/70">
          {t("Pickup #{id}", { id: p.id })} · {t("{kg} kg", { kg: waiting ? p.estimatedKg : p.totalKg })}{p.vehicle ? ` · ${p.vehicle}` : ""}
        </p>
        {waiting && <button onClick={() => onCancel(p)} className="text-sm font-semibold underline mt-1 py-1">{t("Cancel pickup")}</button>}
      </div>
      {p.status === "ACCEPTED" && (
        <div className="w-full sm:w-auto sm:max-w-64 rounded-xl bg-lime-glow/20 px-4 py-3">
          <p className="text-3xl font-bold tracking-[0.2em]">{p.code}</p>
          <p className="text-sm mt-1">{t("Check the weights on the driver's phone first, then tell the driver this code.")}</p>
        </div>
      )}
    </Card>
  );
}

/** Text starting with = + - @ would run as a formula in Excel. */
const cell = (v) => {
  const s = String(v ?? "");
  return `"${(typeof v === "string" && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
};

function Register({ refreshKey }) {
  const toast = useToast();
  const [month, setMonth] = useState(thisMonth());
  const [r, setR] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    if (!month) return;
    let live = true;
    pickupApi.register(month).then((x) => live && setR(x)).catch((e) => toast(errMsg(e), "error"));
    return () => { live = false; };
  }, [month, refreshKey]); // eslint-disable-line

  const download = () => {
    const head = ["Pickup", "Place", "Collected at", "Wet kg", "Dry kg", "Sanitary kg", "Special care kg", "Total kg", "Van", "Unloaded at", "Unloaded time", "Receipt"];
    const rows = r.rows.map((p) => [p.id, r.site.name, p.collectedAt, p.wetKg, p.dryKg, p.sanitaryKg, p.specialKg, p.totalKg, p.vehicle, p.pointName, p.deliveredAt, receiptUrl(p)]);
    const url = URL.createObjectURL(new Blob(["\ufeff" + [head, ...rows].map((x) => x.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `waste-record-${month}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <h2 className="text-xl font-bold">{t("Monthly waste record")}</h2>
          <p className="hidden print:block">{r?.site.name}, {r?.site.address} · {month}</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <span className="w-52"><input type="month" max={thisMonth()} value={month} onChange={(e) => setMonth(e.target.value)} aria-label={t("Month")} className={`${inputCls} h-10`} /></span>
          <Button size="sm" variant="ghost" disabled={!r?.rows.length} onClick={download}><Download size={16} /> {t("Excel (CSV)")}</Button>
          <Button size="sm" variant="ghost" disabled={!r?.rows.length} onClick={() => window.print()}><Printer size={16} /> {t("Print")}</Button>
        </div>
      </div>
      {!r ? <Spinner /> : (
        <Card className="overflow-hidden">
          <div className="p-5 border-b border-forest-900/10">
            <p className="text-3xl font-bold">{t("{kg} kg", { kg: r.totalKg.toLocaleString(locale) })}</p>
            {r.totalKg > 0 && (
              <div className="flex h-3 rounded-full overflow-hidden mt-3 gap-0.5" aria-hidden="true">
                {STREAMS.filter((s) => r[s.key] > 0).map((s) => <span key={s.key} style={{ width: `${(r[s.key] / r.totalKg) * 100}%`, background: s.colour }} />)}
              </div>
            )}
            <dl className="flex flex-wrap gap-x-7 gap-y-2 mt-3">
              {STREAMS.map((s) => (
                <div key={s.key} className="flex items-baseline gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.colour }} />
                  <dt className="text-sm text-forest-900/70">{s.label}</dt><dd className="font-semibold">{t("{kg} kg", { kg: r[s.key].toLocaleString(locale) })}</dd>
                </div>
              ))}
            </dl>
          </div>
          {r.rows.length === 0 ? <Empty icon={Inbox} title={t("No pickups in this month")} /> : (
            <ul className="divide-y divide-forest-900/8">
              {[...r.rows].reverse().map((p) => (
                <li key={p.id} className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{t("{kg} kg", { kg: p.totalKg })} · {p.vehicle}</p>
                    <p className="text-sm text-forest-900/70">{fmtTime(p.collectedAt)} · {p.pointName ? t("Unloaded at {name}", { name: p.pointName }) : t(STATUS[p.status])}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="print:hidden" onClick={() => setOpen(p)}><QrCode size={16} /> {t("Receipt")}</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      <p className="text-sm text-forest-900/70 mt-3 max-w-3xl">{t("Use this record when you fill your yearly return. It is not an EBWGR certificate. Only your local body gives that.")}</p>
      <Modal open={!!open} onClose={() => setOpen(null)} title={t("Receipt for pickup #{id}", { id: open?.id })}>
        {open && (
          <div className="text-center">
            <div className="inline-block bg-white p-5 rounded-2xl border border-forest-900/10"><QRCodeSVG value={receiptUrl(open)} size={200} level="M" /></div>
            <p className="text-sm text-forest-900/70 mt-3">{t("Anyone who scans this can check the weights, van and dumping point.")}</p>
            <a href={receiptUrl(open)} target="_blank" rel="noreferrer"><Button className="mt-4">{t("Open receipt")}</Button></a>
          </div>
        )}
      </Modal>
    </section>
  );
}

export default function Society() {
  const toast = useToast();
  const [site, setSite] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [items, setItems] = useState([]);
  const [kg, setKg] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(null);

  const load = useCallback(() => pickupApi.mine().then(setItems).catch(() => {}), []);
  const first = useCallback(() => { setFailed(null); pickupApi.site().then(setSite).catch((e) => setFailed(errMsg(e))); }, []);
  useEffect(() => { first(); }, [first]);
  useEffect(() => {
    if (!site) return;
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [site, load]);

  const request = async () => {
    setBusy(true);
    try {
      await pickupApi.request({ estimatedKg: Number(kg), note: note.trim() || null });
      toast("Pickup requested");
      setKg(""); setNote("");
      load();
    } catch (e) { toast(errMsg(e), "error"); } finally { setBusy(false); }
  };
  const cancel = async (p) => {
    try { await pickupApi.cancel(p.id); toast("Pickup cancelled", "info"); } catch (e) { toast(errMsg(e), "error"); }
    load();
  };

  if (failed) return <Card><Empty icon={Inbox} title={failed} /><div className="text-center pb-6"><Button size="sm" onClick={first}>{t("Try again")}</Button></div></Card>;
  if (site === undefined) return <Spinner />;
  if (!site || editing) {
    return (
      <div>
        <PageTitle title={site ? t("Edit place") : t("Add your society or hotel")} />
        {!site && <p className="max-w-2xl -mt-2 mb-5 text-forest-900/80">{t("A van collects waste from your gate. You get a record of how much went, in which van and where it was unloaded.")}</p>}
        <SiteForm site={site} onSaved={(s) => { setSite(s); setEditing(false); }} onCancel={site ? () => setEditing(false) : null} />
      </div>
    );
  }
  const waiting = items.some((p) => p.status !== "COLLECTED");
  // the record is read again when a pickup changes state
  const refreshKey = items.map((p) => p.id + p.status).join();
  return (
    <div className="space-y-7">
      <div className="space-y-4 print:hidden">
        <PageTitle kicker={t(KINDS[site.kind])} title={site.name}><Button size="sm" variant="ghost" onClick={() => setEditing(true)}><Pencil size={16} /> {t("Edit")}</Button></PageTitle>
        {items.map((p) => <OpenPickup key={p.id} p={p} onCancel={cancel} />)}
        {!waiting && (
          <Card className="p-5">
            <h2 className="text-lg font-bold mb-3">{t("Ask for a pickup")}</h2>
            <div className="grid sm:grid-cols-[180px_1fr_auto] gap-3 sm:items-end">
              <Field label={t("About how many kg?")}><input type="number" inputMode="numeric" min="1" max="20000" className={inputCls} value={kg} onChange={(e) => setKg(e.target.value)} placeholder="120" /></Field>
              <Field label={t("Note for the driver (optional)")}><input className={inputCls} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("e.g. Back gate, ask the guard")} /></Field>
              <Button variant="lime" disabled={!(Number(kg) >= 1)} loading={busy} onClick={request}><Truck size={18} /> {t("Call a van")}</Button>
            </div>
          </Card>
        )}
      </div>
      <Register refreshKey={refreshKey} />
    </div>
  );
}
