import { Languages } from "lucide-react";
import { lang, setLang } from "../i18n";

/** Switches the whole app between Hindi and English. The button shows the language you will get. */
export default function LangButton({ className = "" }) {
  const next = lang === "hi" ? "en" : "hi";
  return (
    <button type="button" lang={next} onClick={() => setLang(next)} className={`inline-flex items-center gap-1.5 h-10 px-2.5 rounded-xl text-sm font-semibold transition ${className}`}>
      <Languages size={18} /> {next === "hi" ? "हिंदी" : "English"}
    </button>
  );
}
