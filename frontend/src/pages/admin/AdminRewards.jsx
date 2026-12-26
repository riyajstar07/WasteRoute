import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { adminApi } from "../../api";
import { errMsg } from "../../api/axios";
import { useToast } from "../../components/Toast";
import Leaderboard from "../../components/Leaderboard";
import { Button, Card, Field, Modal, PageTitle, Spinner, fmtTime, inputCls } from "../../components/ui";
import { t } from "../../i18n";

const EMPTY = { shopName: "", title: "", costPoints: "", stock: "" };
const CLAIM = { READY: "Not used yet", USED: "Used", EXPIRED: "Expired" };

export default function AdminRewards() {
  const toast = useToast();
  const [coupons, setCoupons] = useState(null);
  const [claims, setClaims] = useState([]);
  const [form, setForm] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState("CITIZEN");

  const load = useCallback(() => Promise.all([adminApi.coupons(), adminApi.couponClaims()])
    .then(([a, b]) => { setCoupons(a); setClaims(b); }).catch((e) => { setCoupons((c) => c || []); toast(errMsg(e), "error"); }), [toast]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => {
    setBusy(true);
    try { const r = await fn(); toast(typeof ok === "function" ? ok(r) : ok); load(); return true; }
    catch (e) { toast(errMsg(e), "error"); return false; } finally { setBusy(false); }
  };
  const save = async (e) => {
    e.preventDefault();
    if (await run(() => adminApi.createCoupon({ ...form, costPoints: Number(form.costPoints), stock: Number(form.stock) }), "Coupon added")) setForm(null);
  };
  const check = async (e) => {
    e.preventDefault();
    if (await run(() => adminApi.useCoupon(code), (c) => `Valid: ${c.title} for ${c.userName}. Marked as used.`)) setCode("");
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-8">
      <PageTitle kicker={t("Points and coupons")} title={t("Rewards")}><Button size="sm" variant="lime" onClick={() => setForm(EMPTY)}><Plus size={16} /> {t("Add coupon")}</Button></PageTitle>

      <Card className="p-5">
        <h2 className="text-xl font-bold">{t("Use a coupon code")}</h2>
        <p className="text-sm text-forest-900/70 mt-1">{t("When a shop calls with a customer's code, enter it here. Each code works once.")}</p>
        <form onSubmit={check} className="flex gap-2 mt-3 max-w-md">
          <input className={`${inputCls} font-mono uppercase`} value={code} onChange={(e) => setCode(e.target.value)} placeholder={t("WR-XXXXXXXX")} aria-label={t("Coupon code")} />
          <Button className="shrink-0" disabled={!code.trim()} loading={busy}>{t("Use code")}</Button>
        </form>
      </Card>

      <section>
        <h2 className="text-xl font-bold mb-3">{t("Coupons")}</h2>
        {coupons === null ? <Spinner /> : (
          <div className="grid md:grid-cols-2 gap-3">
            {coupons.map((c) => (
              <Card key={c.id} className={`p-4 flex items-center gap-4 ${c.active ? "" : "opacity-60"}`}>
                <div className="flex-1 min-w-0">
                  <p className="font-bold">{c.title}</p>
                  <p className="text-sm text-forest-900/70">{c.shopName}</p>
                  <p className="text-sm mt-1">{t("{costPoints} points, {stock} left", { costPoints: c.costPoints, stock: c.stock })}</p>
                </div>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => adminApi.updateCoupon(c.id, { active: !c.active }), c.active ? "Coupon hidden" : "Coupon is on")}>{c.active ? t("Hide") : t("Turn on")}</Button>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="grid lg:grid-cols-2 gap-8">
        <section>
          <h2 className="text-xl font-bold mb-3">{t("Top this month")}</h2>
          <div className="inline-flex rounded-full bg-white border border-forest-900/10 p-1 mb-3">
            {[["CITIZEN", "Citizens"], ["DRIVER", "Drivers"], ["TRUCK", "Trucks"]].map(([k, l]) => (
              <button key={k} onClick={() => setRole(k)} className={`px-4 h-9 rounded-full text-sm font-semibold ${role === k ? "bg-forest-900 text-white" : "text-forest-900/70"}`}>{t(l)}</button>
            ))}
          </div>
          <Leaderboard role={role} />
        </section>
        <section>
          <h2 className="text-xl font-bold mb-3">{t("Coupons taken")}</h2>
          <Card className="divide-y divide-forest-900/8">
            {claims.length === 0 && <p className="p-5 text-sm text-forest-900/70">{t("Nobody has taken a coupon yet.")}</p>}
            {claims.map((c) => (
              <div key={c.id} className="flex items-center gap-4 px-4 py-3">
                <div className="flex-1 min-w-0"><p className="font-semibold">{c.userName}</p><p className="text-sm text-forest-900/70">{c.title}, {fmtTime(c.claimedAt)}</p></div>
                <p className="text-sm font-semibold">{t(CLAIM[c.status])}</p>
              </div>
            ))}
          </Card>
        </section>
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={t("Add coupon")}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label={t("Shop name")}><input required maxLength={80} className={inputCls} value={form.shopName} onChange={set("shopName")} /></Field>
            <Field label={t("Offer")}><input required maxLength={120} className={inputCls} value={form.title} onChange={set("title")} placeholder={t("e.g. 10% off on groceries")} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("Points needed")}><input required type="number" min="1" max="100000" className={inputCls} value={form.costPoints} onChange={set("costPoints")} /></Field>
              <Field label={t("How many")}><input required type="number" min="1" max="100000" className={inputCls} value={form.stock} onChange={set("stock")} /></Field>
            </div>
            <Button className="w-full" loading={busy}>{t("Save coupon")}</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
