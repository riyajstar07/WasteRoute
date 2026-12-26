import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { rewardApi } from "../api";
import { errMsg } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Leaderboard from "../components/Leaderboard";
import { Button, Card, Modal, PageTitle, Spinner, fmtTime } from "../components/ui";
import { locale, t } from "../i18n";

const BOARD = { CITIZEN: "Top citizens this month", DRIVER: "Top drivers this month", TRUCK: "Top truck teams this month" };
const day = (s) => new Date(s).toLocaleDateString(locale, { day: "numeric", month: "short" });

export default function Rewards() {
  const { user } = useAuth();
  const toast = useToast();
  const [w, setW] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [pick, setPick] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => Promise.all([rewardApi.wallet(), rewardApi.coupons()])
    .then(([a, b]) => { setW(a); setCoupons(b); setFailed(false); }).catch(() => setFailed(true)), []);
  useEffect(() => { load(); }, [load]);

  const claim = async () => {
    setBusy(true);
    try {
      const c = await rewardApi.claim(pick.id);
      toast(`Coupon ready. Your code is ${c.code}`);
    } catch (e) { toast(errMsg(e), "error"); } finally { setBusy(false); setPick(null); load(); }
  };

  if (failed && !w) return <Card className="p-6 text-center"><p className="mb-3">{t("Could not load your points.")}</p><Button size="sm" onClick={load}>{t("Try again")}</Button></Card>;
  if (!w) return <Spinner />;
  const next = coupons.filter((c) => c.stock > 0 && c.costPoints > w.balance).sort((a, b) => a.costPoints - b.costPoints)[0];
  return (
    <div className="space-y-8">
      <div>
        <PageTitle kicker={t("Points and coupons")} title={t("Rewards")} />
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-forest-900 text-white p-5">
            <p className="text-sm text-white/70">{t("Your points")}</p>
            <p className="text-5xl font-bold mt-1">{w.balance}</p>
            {next && (
              <div className="mt-4">
                <div className="h-2 rounded-full bg-white/20 overflow-hidden"><div className="h-full rounded-full bg-lime-glow" style={{ width: `${(w.balance / next.costPoints) * 100}%` }} /></div>
                <p className="text-sm text-white/80 mt-2">{t("{n} more points for: {title}", { n: next.costPoints - w.balance, title: next.title })}</p>
              </div>
            )}
          </div>
          <Card className="p-5">
            <p className="text-sm text-forest-900/70">{user.role === "CITIZEN" ? t("Reports that were real") : t("Rating from citizens")}</p>
            {user.role === "CITIZEN"
              ? <p className="text-3xl font-bold mt-1">{w.accuracy == null ? t("No closed reports yet") : `${w.accuracy}%`}</p>
              : w.rating == null ? <p className="text-3xl font-bold mt-1">{t("No stars yet")}</p>
                : <p className="text-3xl font-bold mt-1 flex items-center gap-2">{w.rating} <Star size={24} className="fill-lime-glow text-lime-glow" /><span className="text-sm font-normal text-forest-900/70">{w.ratingCount === 1 ? t("from 1 report") : t("from {n} reports", { n: w.ratingCount })}</span></p>}
          </Card>
        </div>
        {w.paused && <p className="mt-3 rounded-2xl bg-fill-red/10 text-fill-red px-4 py-3 text-sm font-semibold">{t("You are not getting points now because 3 of your reports were not real.")}</p>}
      </div>

      <section>
        <h2 className="text-xl font-bold mb-3">{t("How to earn")}</h2>
        <Card className="divide-y divide-forest-900/8">
          {w.rules.map((r) => <div key={r.text} className="flex items-center gap-4 px-4 py-3"><span className="w-12 font-bold text-forest-700">+{r.points}</span><p>{t(r.text)}</p></div>)}
        </Card>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-3">{t("Coupons from local shops")}</h2>
        {coupons.length === 0 && <p className="text-sm text-forest-900/70">{t("No coupons right now.")}</p>}
        <div className="grid sm:grid-cols-2 gap-3">
          {coupons.map((c) => {
            const short = c.costPoints - w.balance;
            return (
              <div key={c.id} className="ticket rounded-2xl overflow-hidden bg-white flex items-stretch min-h-28">
                <div className="w-24 shrink-0 bg-forest-900 text-white grid place-content-center text-center pl-2"><b className="text-2xl leading-none">{c.costPoints}</b><span className="text-xs text-white/80 mt-1">{t("points")}</span></div>
                <div className="flex-1 min-w-0 py-4 pl-4 pr-5 flex flex-wrap items-center gap-3 border-l-2 border-dashed border-paper">
                  <div className="flex-1 min-w-32"><p className="font-bold">{c.title}</p><p className="text-sm text-forest-900/70">{c.shopName}</p></div>
                  {c.stock === 0 ? <span className="text-sm text-forest-900/70">{t("Finished")}</span>
                    : short > 0 ? <span className="text-sm text-forest-900/70">{t("{short} more needed", { short })}</span>
                      : <Button size="sm" variant="lime" onClick={() => setPick(c)}>{t("Get")}</Button>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {w.claims.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-3">{t("My coupons")}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {w.claims.map((c) => (
              <Card key={c.id} className={`p-4 ${c.status === "READY" ? "" : "opacity-60"}`}>
                <p className="font-bold">{c.title}</p>
                <p className="text-sm text-forest-900/70">{c.shopName}</p>
                <p className="mt-3 rounded-xl border-2 border-dashed border-forest-900/20 py-2 text-center font-mono text-lg font-bold tracking-wider">{c.code}</p>
                <p className="text-xs text-forest-900/70 mt-2">{c.status === "READY" ? t("Show this code at the shop before {date}", { date: day(c.expiresAt) }) : c.status === "USED" ? t("Used on {date}", { date: day(c.usedAt) }) : t("Expired")}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-2 gap-8">
        <section><h2 className="text-xl font-bold mb-3">{t(BOARD[user.role])}</h2><Leaderboard role={user.role} /></section>
        <section>
          <h2 className="text-xl font-bold mb-3">{t("Points history")}</h2>
          <Card className="divide-y divide-forest-900/8">
            {w.history.length === 0 && <p className="p-5 text-sm text-forest-900/70">{t("Your points will show here.")}</p>}
            {w.history.map((h) => (
              <div key={h.id} className="flex items-center gap-4 px-4 py-3">
                <div className="flex-1"><p className="font-semibold">{t(h.note)}</p><p className="text-xs text-forest-900/70">{fmtTime(h.createdAt)}</p></div>
                <p className={`font-bold ${h.points > 0 ? "text-forest-700" : "text-forest-900/70"}`}>{h.points > 0 ? "+" : ""}{h.points}</p>
              </div>
            ))}
          </Card>
        </section>
      </div>

      <Modal open={!!pick} onClose={() => setPick(null)} title={t("Get this coupon?")}>
        <p>{t("{title} from {shop} costs {points} points. You will have {left} left. The code works for 30 days.", { title: pick?.title, shop: pick?.shopName, points: pick?.costPoints, left: w.balance - (pick?.costPoints || 0) })}</p>
        <Button className="w-full mt-5" loading={busy} onClick={claim}>{t("Get coupon")}</Button>
      </Modal>
    </div>
  );
}
