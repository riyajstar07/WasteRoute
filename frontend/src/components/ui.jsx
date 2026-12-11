import { X, Loader2 } from "lucide-react";

export const colourHex = { GREEN: "#2FA36B", YELLOW: "#F2B632", RED: "#E5533D" };
export const colourLabel = { GREEN: "Space available", YELLOW: "Filling up", RED: "Full / truck called" };

export function Button({ variant = "primary", size = "md", className = "", loading, children, ...p }) {
  const v = {
    primary: "bg-forest-900 text-white hover:bg-forest-800 shadow-[0_6px_0_#072219] active:translate-y-[3px] active:shadow-[0_3px_0_#072219]",
    lime: "bg-lime-glow text-forest-950 hover:brightness-95 shadow-[0_6px_0_#7DA51F] active:translate-y-[3px] active:shadow-[0_3px_0_#7DA51F]",
    ghost: "bg-white text-forest-900 border border-forest-900/15 hover:bg-forest-50",
    danger: "bg-fill-red text-white hover:brightness-95",
  }[variant];
  const s = { sm: "h-9 px-3 text-sm rounded-xl", md: "h-12 px-5 rounded-2xl", lg: "h-16 px-6 text-lg rounded-3xl" }[size];
  return (
    <button {...p} disabled={p.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition disabled:opacity-50 disabled:pointer-events-none ${v} ${s} ${className}`}>
      {loading && <Loader2 size={18} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ className = "", children, ...p }) {
  return <div {...p} className={`bg-white rounded-3xl border border-forest-900/8 shadow-[0_1px_0_rgba(14,59,46,.06),0_10px_30px_-18px_rgba(14,59,46,.35)] ${className}`}>{children}</div>;
}

export function Badge({ colour, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ background: `${colourHex[colour] || "#64748b"}1f`, color: colourHex[colour] || "#475569" }}>
      <span className="w-2 h-2 rounded-full" style={{ background: colourHex[colour] || "#64748b" }} />
      {children}
    </span>
  );
}

/** A small "bin" that fills up: the signature visual of the app. */
export function BinMeter({ percent, colour, size = 56 }) {
  const h = size, w = Math.round(size * 0.78);
  return (
    <div className="relative shrink-0" style={{ width: w, height: h }}>
      <div className="absolute inset-x-0 top-0 h-[14%] rounded-md bg-forest-900" />
      <div className="absolute inset-x-[6%] top-[18%] bottom-0 rounded-b-xl rounded-t-md bg-forest-50 overflow-hidden border-2 border-forest-900">
        <div className="absolute inset-x-0 bottom-0 transition-all duration-700" style={{ height: `${Math.min(100, percent)}%`, background: colourHex[colour] }} />
        <div className="absolute inset-0 grid place-items-center text-[11px] font-bold text-forest-950">{percent}%</div>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1500] bg-forest-950/50 backdrop-blur-sm grid place-items-end sm:place-items-center p-0 sm:p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className={`rise bg-paper w-full ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"} max-h-[92vh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] p-5 sm:p-6`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-xl font-bold">{title}</h3>
          <button onClick={onClose} className="w-10 h-10 grid place-items-center rounded-full bg-white border border-forest-900/10" aria-label="Close"><X size={18} /></button>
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

export const inputCls = "w-full h-12 rounded-2xl bg-white border border-forest-900/15 px-4 outline-none focus:border-forest-700 focus:ring-4 focus:ring-lime-glow/40 transition";

export function Spinner({ label = "Loading…" }) {
  return <div className="flex items-center gap-2 text-forest-900/60 p-6 justify-center"><Loader2 className="animate-spin" size={20} /> {label}</div>;
}

export function Empty({ icon: I, title, text }) {
  return (
    <div className="text-center py-10 px-4">
      {I && <div className="mx-auto w-14 h-14 rounded-2xl bg-forest-50 grid place-items-center text-forest-700 mb-3"><I size={26} /></div>}
      <p className="font-display font-bold text-lg">{title}</p>
      {text && <p className="text-sm text-forest-900/60 mt-1">{text}</p>}
    </div>
  );
}

export function PageTitle({ kicker, title, children }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-5">
      <div>
        {kicker && <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest-700">{kicker}</p>}
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">{title}</h1>
      </div>
      {children}
    </div>
  );
}

export const fmtTime = (s) => (s ? new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—");
export const fmtClock = (s) => (s ? new Date(s).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "—");
