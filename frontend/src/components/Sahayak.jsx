import { useEffect, useRef, useState } from "react";
import { Mic, MessageCircleHeart, Send, Volume2, X, Sparkles } from "lucide-react";
import { aiApi } from "../api";
import { errMsg } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useMyLocation } from "../hooks/useMyLocation";

const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

export function speak(text) {
  if (!window.speechSynthesis || !text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "hi-IN";
  u.rate = 0.95;
  const v = window.speechSynthesis.getVoices().find((x) => x.lang?.startsWith("hi"));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

/** Listen once in Hindi and return the text. */
export function listenOnce() {
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error("Voice input is not supported in this browser. Please type instead."));
    const r = new SR();
    r.lang = "hi-IN";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => resolve(e.results[0][0].transcript);
    r.onerror = (e) => reject(new Error(e.error === "not-allowed" ? "Microphone permission denied" : "Could not hear you, try again"));
    r.onend = () => resolve("");
    r.start();
  });
}

const SUGGEST = {
  DRIVER: ["खाली जगह बताओ", "रिज़र्व करो", "मेरा स्टेटस", "QR कैसे स्कैन करें?"],
  TRUCK: ["रंग का मतलब क्या है?", "QR कैसे स्कैन करें?"],
  CITIZEN: ["शिकायत कैसे करें?", "रंग का मतलब क्या है?"],
  ADMIN: ["रंग का मतलब क्या है?", "रिज़र्व क्या है?"],
};

/** Floating "Sahayak" helper: a voice button for drivers plus a simple Hindi chat for everyone. */
export default function Sahayak() {
  const { user, config } = useAuth();
  const loc = useMyLocation();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState([{ from: "bot", text: "नमस्ते! मैं सहायक हूँ। बोलिए या लिखिए, मैं मदद करूँगा।" }]);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, open]);

  const isDriver = user.role === "DRIVER";
  const send = async (q) => {
    const message = (q ?? text).trim();
    if (!message) return;
    setText("");
    setMsgs((m) => [...m, { from: "me", text: message }]);
    setBusy(true);
    try {
      // drivers: try it as a command first (find / reserve / cancel / status); otherwise a help chat
      let r = isDriver ? await aiApi.command(message, loc.pos.lat, loc.pos.lng) : null;
      if (!r || r.intent === "UNKNOWN") r = await aiApi.chat(message, loc.pos.lat, loc.pos.lng);
      setMsgs((m) => [...m, { from: "bot", text: r.reply, ai: r.aiUsed }]);
      speak(r.reply);
      if (["RESERVE", "CANCEL_RESERVATION"].includes(r.intent)) window.dispatchEvent(new Event("wr:refresh"));
    } catch (e) {
      setMsgs((m) => [...m, { from: "bot", text: errMsg(e) }]);
    } finally {
      setBusy(false);
    }
  };

  const mic = async () => {
    setOpen(true);
    setListening(true);
    try {
      const heard = await listenOnce();
      setListening(false);
      if (heard) send(heard);
    } catch (e) {
      setListening(false);
      setMsgs((m) => [...m, { from: "bot", text: e.message }]);
    }
  };

  return (
    <>
      <div className="fixed right-4 bottom-24 lg:bottom-8 z-[1100] flex flex-col items-end gap-3">
        {isDriver && (
          <button onClick={mic} aria-label="Speak to Sahayak"
            className={`relative isolate w-16 h-16 rounded-full bg-lime-glow text-forest-950 grid place-items-center shadow-xl shadow-forest-900/30 ${listening ? "mic-pulse" : ""}`}>
            <Mic size={28} />
          </button>
        )}
        <button onClick={() => setOpen((o) => !o)} aria-label="Open Sahayak chat"
          className="h-14 pl-4 pr-5 rounded-full bg-forest-900 text-white flex items-center gap-2 shadow-xl shadow-forest-900/30 font-semibold">
          {open ? <X size={22} /> : <MessageCircleHeart size={22} />} Sahayak
        </button>
      </div>

      {open && (
        <div className="rise fixed z-[1200] right-4 left-4 sm:left-auto bottom-44 lg:bottom-48 sm:w-[380px] h-[min(520px,60vh)] bg-paper rounded-[28px] shadow-2xl border border-forest-900/10 flex flex-col overflow-hidden">
          <div className="bg-forest-900 route-texture text-white px-5 py-4 flex items-center justify-between">
            <div>
              <p className="font-display font-bold text-lg flex items-center gap-2">Sahayak <Sparkles size={16} className="text-lime-glow" /></p>
              <p className="text-xs text-white/70">{config.aiEnabled ? "AI helper · Hindi / English" : "Simple helper · Hindi / English"}</p>
            </div>
            <button onClick={() => setOpen(false)} className="w-9 h-9 grid place-items-center rounded-full hover:bg-white/10" aria-label="Close"><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                <div className={`hindi max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed ${m.from === "me" ? "bg-forest-900 text-white rounded-br-md" : "bg-white border border-forest-900/10 rounded-bl-md"}`}>
                  {m.text}
                  {m.from === "bot" && i > 0 && (
                    <button onClick={() => speak(m.text)} className="ml-2 align-middle text-forest-700" aria-label="Read aloud"><Volume2 size={15} /></button>
                  )}
                </div>
              </div>
            ))}
            {(busy || listening) && <p className="text-sm text-forest-900/60 hindi">{listening ? "सुन रहा हूँ… बोलिए" : "सोच रहा हूँ…"}</p>}
            <div ref={end} />
          </div>
          <div className="px-3 pb-2 flex gap-2 overflow-x-auto">
            {(SUGGEST[user.role] || []).map((s) => (
              <button key={s} onClick={() => send(s)} className="hindi shrink-0 text-sm px-3 h-8 rounded-full bg-white border border-forest-900/15 hover:bg-forest-50">{s}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="p-3 pt-1 flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="यहाँ लिखें…"
              className="hindi flex-1 h-12 rounded-2xl bg-white border border-forest-900/15 px-4 outline-none focus:border-forest-700" />
            {SR && <button type="button" onClick={mic} className="w-12 h-12 rounded-2xl bg-lime-glow grid place-items-center" aria-label="Speak"><Mic size={20} /></button>}
            <button disabled={busy} className="w-12 h-12 rounded-2xl bg-forest-900 text-white grid place-items-center disabled:opacity-50" aria-label="Send"><Send size={18} /></button>
          </form>
        </div>
      )}
    </>
  );
}
