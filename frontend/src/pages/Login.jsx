import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Phone, Lock, User, ArrowRight, Truck, Recycle, MapPinned, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { publicApi } from "../api";
import { errMsg } from "../api/axios";
import { Button, inputCls } from "../components/ui";
import { Logo } from "../components/Layout";
import { homeFor } from "../App";

// Demo accounts created by the backend's DataSeeder (see README). Change them before any real use.
const DEMO = [
  { role: "Driver", phone: "9000000002", pwd: "Demo@1234", icon: Truck },
  { role: "Truck", phone: "9000000004", pwd: "Demo@1234", icon: Recycle },
  { role: "Citizen", phone: "9000000006", pwd: "Demo@1234", icon: MapPinned },
  { role: "Admin", phone: "9000000001", pwd: "Admin@123", icon: ShieldCheck },
];

export default function Login() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", phone: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // Wake the free server as soon as this page opens, and say so if it takes long.
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setStarting(true), 4000);
    const done = () => { clearTimeout(t); setStarting(false); };
    publicApi.config().then(done, done);
    return () => clearTimeout(t);
  }, []);

  const submit = async (e, demo) => {
    e?.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const u = demo ? await login(demo.phone, demo.pwd)
        : mode === "login" ? await login(f.phone, f.password) : await register(f);
      nav(homeFor(u.role));
    } catch (ex) {
      const fe = ex?.response?.data?.fieldErrors;
      setErr(fe?.length ? fe.map((x) => x.message).join(". ") : errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-full grid lg:grid-cols-[1.1fr_1fr]">
      <section className="relative bg-forest-900 text-white p-7 sm:p-12 flex flex-col overflow-hidden">
        <Logo light />
        <div className="my-auto pt-12 pb-8 max-w-xl">
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight">
            Check the dumping point before you drive there.
          </h1>
          <p className="text-white/75 text-lg mt-5 max-w-md">
            Drivers can see which collection point still has room. When a point fills up, the clearing truck
            for that zone gets a message.
          </p>
          <div className="mt-9 grid grid-cols-3 gap-3 max-w-md">
            {[["GREEN", "Space", "#2FA36B"], ["YELLOW", "Filling", "#F2B632"], ["RED", "Truck called", "#E5533D"]].map(([k, l, c]) => (
              <div key={k} className="rounded-2xl bg-white/8 border border-white/10 p-3">
                <div className="h-14 w-10 rounded-b-lg rounded-t-sm border-2 border-white/70 relative overflow-hidden">
                  <div className="absolute inset-x-0 bottom-0" style={{ background: c, height: k === "GREEN" ? "30%" : k === "YELLOW" ? "65%" : "92%" }} />
                </div>
                <p className="text-sm font-semibold mt-2">{l}</p>
              </div>
            ))}
          </div>
        </div>
              </section>

      <section className="p-6 sm:p-12 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="inline-flex rounded-full bg-white border border-forest-900/10 p-1 mb-7">
            {["login", "register"].map((m) => (
              <button key={m} onClick={() => { setMode(m); setErr(""); }}
                className={`px-5 h-10 rounded-full font-semibold ${mode === m ? "bg-forest-900 text-white" : "text-forest-900/60"}`}>
                {m === "login" ? "Log in" : "Citizen sign up"}
              </button>
            ))}
          </div>
          <h2 className="text-3xl font-bold">{mode === "login" ? "Log in" : "Sign up as a citizen"}</h2>
          <p className="text-forest-900/60 mt-1">{mode === "login" ? "Use the phone number given by your municipality." : "Report waste on roads and see free points near you."}</p>

          {starting && (
            <p className="mt-4 rounded-2xl bg-lime-glow/20 px-4 py-3 text-sm">The server is starting. This can take a minute or two. You can log in now and wait.</p>
          )}
          <form onSubmit={submit} className="mt-6 space-y-3">
            {mode === "register" && (
              <div className="relative"><User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-forest-900/40" />
                <input required placeholder="Your name" className={`${inputCls} pl-11`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            )}
            <div className="relative"><Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-forest-900/40" />
              <input required inputMode="numeric" maxLength={10} placeholder="10-digit phone number" className={`${inputCls} pl-11`} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} /></div>
            <div className="relative"><Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-forest-900/40" />
              <input required type="password" placeholder={mode === "register" ? "Password (8+ characters)" : "Password"} className={`${inputCls} pl-11`} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
            {err && <p className="text-sm text-fill-red font-medium">{err}</p>}
            <Button type="submit" loading={busy} className="w-full" size="lg">{mode === "login" ? "Log in" : "Create account"} <ArrowRight size={20} /></Button>
          </form>

          {mode === "login" && (
            <div className="mt-9">
              <p className="text-sm text-forest-900/60 mb-3">Demo accounts</p>
              <div className="grid grid-cols-2 gap-2.5">
                {DEMO.map((d) => (
                  <button key={d.role} onClick={(e) => submit(e, d)} disabled={busy}
                    className="flex items-center gap-3 rounded-2xl bg-white border border-forest-900/10 p-3 text-left hover:border-forest-700 hover:shadow-md transition">
                    <span className="w-10 h-10 rounded-xl bg-forest-50 text-forest-700 grid place-items-center"><d.icon size={20} /></span>
                    <span><span className="block font-semibold">{d.role}</span><span className="text-xs text-forest-900/50">{d.phone}</span></span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
