import { X, Loader2 } from "lucide-react";
import { locale, t } from "../i18n";

export const colourHex = { GREEN: "#2FA36B", YELLOW: "#F2B632", RED: "#E5533D" };
export const colourLabel = { GREEN: t("Space available"), YELLOW: t("Filling up"), RED: t("Full / truck called") };

export function Button({ variant = "primary", size = "md", className = "", loading, children, ...p }) {
  const v = {
    primary: "bg-forest-900 text-white hover:bg-forest-800 active:bg-forest-950",
    lime: "bg-lime-glow text-forest-950 hover:bg-[#D9982A] active:bg-lime-deep",
    ghost: "bg-white text-forest-900 border border-forest-900/15 hover:bg-forest-50",
    danger: "bg-fill-red text-white hover:brightness-95",
  }[variant];
  const s = { sm: "h-10 px-3.5 text-sm rounded-xl", md: "h-12 px-5 rounded-xl", lg: "h-14 px-6 text-lg rounded-2xl" }[size];
  return (
    <button {...p} disabled={p.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition disabled:opacity-50 disabled:pointer-events-none ${v} ${s} ${className}`}>
      {loading && <Loader2 size={18} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ className = "", children, ...p }) {
  return <div {...p} className={`bg-white rounded-2xl border border-forest-900/10 ${className}`}>{children}</div>;
}

export function Badge({ colour, children }) {
  const hex = colourHex[colour] || "#64748b";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-forest-950 whitespace-nowrap" style={{ background: `${hex}2b` }}>
      <span className="w-2 h-2 rounded-full" style={{ background: hex }} />
      {children}
    </span>
  );
}

/** A small bin that fills up. Used wherever a point's fill level is shown. */
export function BinMeter({ percent, colour, size = 56 }) {
  const top = 15 + 45 * (1 - Math.min(100, percent) / 100);
  const id = `bin-${size}`;
  return (
    <svg viewBox="0 0 48 62" width={size * 0.78} height={size} className="shrink-0" role="img" aria-label={`${percent}%`}>
      <clipPath id={id}><path d="M5 15h38l-3.500 40a5 5 0 0 1-5 4.500H13.500a5 5 0 0 1-5-4.500z" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="48" height="62" fill="#EEF6F1" />
        <rect y={top} width="48" height="62" fill={colourHex[colour]} className="bin-fill" />
      </g>
      <path d="M5 15h38l-3.500 40a5 5 0 0 1-5 4.500H13.500a5 5 0 0 1-5-4.500z" fill="none" stroke="#1F4D3A" strokeWidth="2.5" />
      <rect x="1.500" y="7" width="45" height="7" rx="2.500" fill="#1F4D3A" />
      <path d="M18 7V5a2.500 2.500 0 0 1 2.500-2.500h7A2.500 2.500 0 0 1 30 5v2" fill="none" stroke="#1F4D3A" strokeWidth="2.5" />
      <text x="24" y="42" textAnchor="middle" fontSize={percent > 99 ? 10.5 : 12.5} fontWeight="700" fill="#13281F">{percent}%</text>
    </svg>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1500] bg-forest-950/50 backdrop-blur-sm grid place-items-end sm:place-items-center p-0 sm:p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className={`rise bg-paper w-full ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"} max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl p-5 sm:p-6`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold">{title}</h3>
          <button onClick={onClose} className="w-10 h-10 grid place-items-center rounded-full bg-white border border-forest-900/10" aria-label={t("Close")}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-forest-900/80">{label}</span>
      <div className="mt-1.5">{children}</div>
      {error && <span className="text-xs text-fill-red mt-1 block">{error}</span>}
    </label>
  );
}

export const inputCls = "w-full h-12 rounded-xl bg-white border border-forest-900/20 px-4 outline-none focus:border-forest-700 focus:ring-3 focus:ring-lime-glow/40 transition";

export function Spinner({ label = t("Loading…") }) {
  return <div className="flex items-center gap-2 text-forest-900/70 p-6 justify-center"><Loader2 className="animate-spin" size={20} /> {label}</div>;
}

export function Empty({ icon: I, title, text }) {
  return (
    <div className="text-center py-10 px-4">
      {I && <div className="mx-auto w-14 h-14 rounded-2xl bg-forest-50 grid place-items-center text-forest-700 mb-3"><I size={26} /></div>}
      <p className="font-bold text-lg">{title}</p>
      {text && <p className="text-sm text-forest-900/70 mt-1">{text}</p>}
    </div>
  );
}

export function PageTitle({ kicker, title, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        {kicker && <p className="text-sm text-forest-900/70">{kicker}</p>}
        <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{title}</h1>
      </div>
      {children}
    </div>
  );
}

export const fmtTime = (s) => (s ? new Date(s).toLocaleString(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—");
export const fmtClock = (s) => (s ? new Date(s).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }) : "—");
