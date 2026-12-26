import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { rewardApi } from "../api";
import { errMsg } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Leaderboard from "../components/Leaderboard";
import { Button, Card, Modal, PageTitle, Spinner, fmtTime } from "../components/ui";

const BOARD = { CITIZEN: "Top citizens this month", DRIVER: "Top drivers this month", TRUCK: "Top truck teams this month" };
const day = (s) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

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

  if (failed && !w) return <Card className="p-6 text-center"><p className="mb-3">Could not load your points.</p><Button size="sm" onClick={load}>Try again</Button></Card>;
  if (!w) return <Spinner />;
  return (
    <div className="space-y-8">
      <div>
        <PageTitle kicker="Points and coupons" title="Rewards" />
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-3xl bg-forest-900 text-white p-5">
            <p className="text-sm text-white/70">Your points</p>
            <p className="text-5xl font-bold mt-1">{w.balance}</p>
          </div>
          <Card className="p-5">
            <p className="text-sm text-forest-900/60">{user.role === "CITIZEN" ? "Reports that were real" : "Rating from citizens"}</p>
            {user.role === "CITIZEN"
              ? <p className="text-3xl font-bold mt-1">{w.accuracy == null ? "No closed reports yet" : `${w.accuracy}%`}</p>
              : w.rating == null ? <p className="text-3xl font-bold mt-1">No stars yet</p>
                : <p className="text-3xl font-bold mt-1 flex items-center gap-2">{w.rating} <Star size={24} className="fill-lime-glow text-lime-glow" /><span className="text-sm font-normal text-forest-900/60">from {w.ratingCount} {w.ratingCount === 1 ? "report" : "reports"}</span></p>}
          </Card>
        </div>
        {w.paused && <p className="mt-3 rounded-2xl bg-fill-red/10 text-fill-red px-4 py-3 text-sm font-semibold">You are not getting points now because 3 of your reports were not real.</p>}
      </div>

      <section>
        <h2 className="text-xl font-bold mb-3">How to earn</h2>
        <Card className="divide-y divide-forest-900/8">
          {w.rules.map((r) => <div key={r.text} className="flex items-center gap-4 px-4 py-3"><span className="w-12 font-bold text-forest-700">+{r.points}</span><p>{r.text}</p></div>)}
        </Card>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-3">Coupons from local shops</h2>
        {coupons.length === 0 && <p className="text-sm text-forest-900/60">No coupons right now.</p>}
        <div className="grid sm:grid-cols-2 gap-3">
          {coupons.map((c) => {
            const short = c.costPoints - w.balance;
            return (
              <Card key={c.id} className="p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-bold">{c.title}</p>
                  <p className="text-sm text-forest-900/60">{c.shopName}</p>
                  <p className="text-sm font-semibold text-forest-700 mt-1">{c.costPoints} points</p>
                </div>
                {c.stock === 0 ? <span className="text-sm text-forest-900/50">Finished</span>
                  : short > 0 ? <span className="text-sm text-forest-900/50">{short} more needed</span>
                    : <Button size="sm" onClick={() => setPick(c)}>Get</Button>}
              </Card>
            );
          })}
        </div>
      </section>

      {w.claims.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-3">My coupons</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {w.claims.map((c) => (
              <Card key={c.id} className={`p-4 ${c.status === "READY" ? "" : "opacity-60"}`}>
                <p className="font-bold">{c.title}</p>
                <p className="text-sm text-forest-900/60">{c.shopName}</p>
                <p className="mt-3 rounded-xl border-2 border-dashed border-forest-900/20 py-2 text-center font-mono text-lg font-bold tracking-wider">{c.code}</p>
                <p className="text-xs text-forest-900/60 mt-2">{c.status === "READY" ? `Show this code at the shop before ${day(c.expiresAt)}` : c.status === "USED" ? `Used on ${day(c.usedAt)}` : "Expired"}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-2 gap-8">
        <section><h2 className="text-xl font-bold mb-3">{BOARD[user.role]}</h2><Leaderboard role={user.role} /></section>
        <section>
          <h2 className="text-xl font-bold mb-3">Points history</h2>
          <Card className="divide-y divide-forest-900/8">
            {w.history.length === 0 && <p className="p-5 text-sm text-forest-900/60">Your points will show here.</p>}
            {w.history.map((h) => (
              <div key={h.id} className="flex items-center gap-4 px-4 py-3">
                <div className="flex-1"><p className="font-semibold">{h.note}</p><p className="text-xs text-forest-900/50">{fmtTime(h.createdAt)}</p></div>
                <p className={`font-bold ${h.points > 0 ? "text-forest-700" : "text-forest-900/60"}`}>{h.points > 0 ? "+" : ""}{h.points}</p>
              </div>
            ))}
          </Card>
        </section>
      </div>

      <Modal open={!!pick} onClose={() => setPick(null)} title="Get this coupon?">
        <p>{pick?.title} from {pick?.shopName} costs <b>{pick?.costPoints} points</b>. You will have {w.balance - (pick?.costPoints || 0)} left. The code works for 30 days.</p>
        <Button className="w-full mt-5" loading={busy} onClick={claim}>Get coupon</Button>
      </Modal>
    </div>
  );
}
