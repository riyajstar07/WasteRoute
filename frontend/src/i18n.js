import hi from "./hi.js";

/**
 * English is the source text; hi.js holds the Hindi for each line.
 * t("Report #{id} sent", { id: 5 }) fills the blanks. t() also accepts a finished sentence, such as a message
 * from the server ("Report #5 sent"), and finds the line it was made from. Unknown text stays in English.
 */
export const lang = localStorage.getItem("wr_lang") || (navigator.language?.startsWith("hi") ? "hi" : "en");
document.documentElement.lang = lang;

export function setLang(l) {
  localStorage.setItem("wr_lang", l);
  window.location.reload();
}

const patterns = Object.keys(hi).filter((k) => k.includes("{")).map((k) => {
  const names = [];
  const re = k.split(/(\{\w+\})/).map((part) => {
    if (/^\{\w+\}$/.test(part)) { names.push(part.slice(1, -1)); return "(.+?)"; }
    return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }).join("");
  // the line with the most fixed words wins, so a general line cannot hide a precise one
  return { re: new RegExp(`^${re}$`), names, text: hi[k], fixed: k.replace(/\{\w+\}/g, "").length };
}).sort((a, b) => b.fixed - a.fixed);

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, name) => vars[name] ?? "");

export function t(text, vars) {
  if (typeof text !== "string") return text;
  if (vars) return fill(lang === "hi" ? hi[text] ?? text : text, vars);
  if (lang !== "hi") return text;
  if (hi[text]) return hi[text];
  for (const p of patterns) {
    const m = text.match(p.re);
    if (m) return fill(p.text, Object.fromEntries(p.names.map((name, i) => [name, t(m[i + 1])])));
  }
  return text;
}

export const locale = lang === "hi" ? "hi-IN" : "en-IN";
