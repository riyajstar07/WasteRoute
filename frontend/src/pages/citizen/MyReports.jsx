import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Camera, Star } from "lucide-react";
import { complaintApi } from "../../api";
import { errMsg, photoUrl } from "../../api/axios";
import { useToast } from "../../components/Toast";
import { Button, Card, Empty, PageTitle, Spinner, fmtTime } from "../../components/ui";
import { t } from "../../i18n";

export const STATUS = {
  OPEN: { label: "Received", cls: "bg-fill-yellow/15 text-[#a87a10]", step: 1 },
  ASSIGNED: { label: "Van assigned", cls: "bg-blue-100 text-blue-700", step: 2 },
  RESOLVED: { label: "Cleaned", cls: "bg-fill-green/15 text-fill-green", step: 3 },
};
const REJECTED = { label: "Closed, not confirmed", cls: "bg-fill-red/10 text-fill-red", step: 0 };
/** Status label of a report; a report closed as fake is RESOLVED with rejected = true. */
export const statusOf = (c) => (c.rejected ? REJECTED : STATUS[c.status]);

const Photo = ({ url, label }) => (
  <a href={photoUrl(url)} target="_blank" rel="noreferrer" className="block w-24 sm:w-28">
    <img src={photoUrl(url)} alt={label || t("Waste report")} loading="lazy" className="w-full aspect-square rounded-xl object-cover bg-forest-50" />
    {label && <span className="block text-xs text-center text-forest-900/70 mt-1">{label}</span>}
  </a>
);

export default function MyReports() {
  const [items, setItems] = useState(null);
  const toast = useToast();
  const rate = async (id, stars) => {
    try {
      const r = await complaintApi.rate(id, stars);
      setItems((all) => all.map((x) => (x.id === id ? r : x)));
      toast("Thanks for rating");
    } catch (e) { toast(errMsg(e), "error"); }
  };
  useEffect(() => { complaintApi.mine().then(setItems).catch(() => setItems([])); }, []);
  return (
    <div>
      <PageTitle kicker={t("Track")} title={t("My reports")}><Link to="/citizen/report"><Button size="sm" variant="lime"><Camera size={16} /> {t("New")}</Button></Link></PageTitle>
      {items === null ? <Spinner /> : items.length === 0 ? <Card><Empty icon={Inbox} title={t("No reports yet")} text={t("Your reports and their progress show here.")} /></Card> : (
        <div className="space-y-3">
          {items.map((c) => {
            const s = statusOf(c);
            return (
              <Card key={c.id} className="p-4 flex gap-4">
                <div className="shrink-0 flex sm:flex-row flex-col gap-2">
                  <Photo url={c.photoUrl} label={c.cleanedPhotoUrl && t("Before")} />
                  {c.cleanedPhotoUrl && <Photo url={c.cleanedPhotoUrl} label={t("After")} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold">{t("Report #{id}", { id: c.id })}</p>{c.rejected && <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${s.cls}`}>{t(s.label)}</span>}</div>
                  <p className="text-sm text-forest-900/70 truncate">{c.description || t("Waste report")}</p>
                  <p className="text-xs text-forest-900/70">{fmtTime(c.createdAt)}{c.assignedVehicle ? ` · ${c.assignedVehicle}` : ""}</p>
                  {!c.rejected && (
                    <ol className="flex gap-2 mt-3 max-w-lg">{Object.values(STATUS).map((x) => (
                      <li key={x.step} className={`flex-1 border-t-4 pt-1.5 text-xs ${x.step <= s.step ? "border-forest-700 text-forest-900 font-semibold" : "border-forest-900/12 text-forest-900/70"}`}>{t(x.label)}</li>
                    ))}</ol>
                  )}
                  {c.citizenPoints > 0 && <p className="mt-2 text-sm font-bold text-forest-700">{t("You got {points} points", { points: c.citizenPoints })}</p>}
                  {c.pointsNote && <p className="mt-2 text-sm text-forest-900/70">{t(c.pointsNote)}</p>}
                  {(c.canRate || c.stars) && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-1">
                      <span className="text-sm text-forest-900/70 mr-1 w-full sm:w-auto">{c.stars ? t("Your rating") : t("Rate the cleaning")}</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} disabled={!c.canRate} onClick={() => rate(c.id, n)} aria-label={n === 1 ? t("1 star") : t("{n} stars", { n })} className="p-1">
                          <Star size={20} className={n <= (c.stars || 0) ? "fill-lime-glow text-lime-glow" : "text-forest-900/30"} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
