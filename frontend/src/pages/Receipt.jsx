import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import { pickupApi } from "../api";
import { errMsg, photoUrl } from "../api/axios";
import LangButton from "../components/LangButton";
import { Logo } from "../components/Layout";
import { Card, Empty, Spinner, fmtTime } from "../components/ui";
import { STREAMS } from "../components/waste";
import { t } from "../i18n";

/** Public page behind the receipt QR. Shows where one pickup went; needs no login. */
export default function Receipt() {
  const { token } = useParams();
  const [r, setR] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { pickupApi.receipt(token).then(setR).catch((e) => setError(errMsg(e))); }, [token]);
  const steps = r && [
    { done: true, title: t("Collected at the gate"), text: t("Van {vehicle}. The gate confirmed it with a code.", { vehicle: r.vehicle }), time: r.collectedAt },
    { done: !!r.pointName, title: r.pointName ? t("Unloaded at {name}", { name: r.pointName }) : t("In the van, not unloaded yet"), text: r.pointName ? t("The van scanned the QR board there.") : null, time: r.deliveredAt },
    { done: !!r.clearedAt, title: r.clearedAt ? t("Dumping point cleared after that") : t("Dumping point not cleared yet"), text: r.truck ? t("Truck {truck}", { truck: r.truck }) : null, time: r.clearedAt },
  ];
  return (
    <div className="min-h-full">
      <header className="bg-forest-900 text-white print:hidden"><div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between"><Logo light /><LangButton className="hover:bg-white/10" /></div></header>
      <main className="max-w-2xl mx-auto px-4 py-6 sm:py-9">
        {error ? <Card><Empty icon={SearchX} title={error} text={t("Check the link or scan the QR again.")} /></Card> : !r ? <Spinner /> : (
          <Card className="overflow-hidden">
            <div className="p-5 sm:p-7">
              <p className="text-sm text-forest-900/70">{t("Waste receipt #{id}", { id: r.id })}</p>
              <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">{r.siteName}</h1>
              <p className="text-forest-900/70">{r.siteAddress}</p>
              <div className="flex flex-wrap items-start gap-6 mt-6">
                <div className="flex-1 min-w-52">
                  <p className="text-4xl font-bold">{t("{kg} kg", { kg: r.totalKg })}</p>
                  <dl className="mt-3 space-y-1.5">
                    {STREAMS.map((s) => (
                      <div key={s.key} className="flex items-center gap-2.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: s.colour }} /><dt className="flex-1">{s.label}</dt><dd className="font-semibold">{t("{kg} kg", { kg: r[s.key] })}</dd></div>
                    ))}
                  </dl>
                </div>
                {r.photoUrl && <a href={photoUrl(r.photoUrl)} target="_blank" rel="noreferrer"><img src={photoUrl(r.photoUrl)} alt={t("Photo taken at the gate")} className="w-40 h-40 object-cover rounded-xl bg-forest-50" /></a>}
              </div>
            </div>
            <ol className="border-t border-forest-900/10 p-5 sm:p-7">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-4">
                  <span className="flex flex-col items-center"><span className={`w-4 h-4 mt-1 rounded-full border-3 ${s.done ? "bg-forest-700 border-forest-700" : "bg-white border-forest-900/25"}`} />{i < steps.length - 1 && <span className={`w-0.5 flex-1 ${steps[i + 1].done ? "bg-forest-700" : "bg-forest-900/15"}`} />}</span>
                  <div className={i < steps.length - 1 ? "pb-6" : ""}>
                    <p className={`font-semibold ${s.done ? "" : "text-forest-900/70"}`}>{s.title}</p>
                    {(s.text || s.time) && <p className="text-sm text-forest-900/70">{[s.time && fmtTime(s.time), s.text].filter(Boolean).join(" · ")}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        )}
        <p className="text-sm text-forest-900/70 mt-4">{t("This shows what was recorded in WasteRoute. It is not a government certificate.")}</p>
      </main>
    </div>
  );
}
