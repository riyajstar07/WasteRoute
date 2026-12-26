import { useEffect, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { Bell, LogOut, Map, QrCode, History, Truck, LayoutDashboard, MapPin, Users, MessageSquareWarning, Camera, ListChecks, Gift, Building2, PackageCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { notificationApi } from "../api";
import LangButton from "./LangButton";
import Sahayak from "./Sahayak";
import { t } from "../i18n";

const NAV = {
  DRIVER: [
    { to: "/driver", label: "Find space", icon: Map, end: true },
    { to: "/driver/check-in", label: "Check in", icon: QrCode },
    { to: "/driver/pickups", label: "Pickups", icon: PackageCheck },
    { to: "/driver/trips", label: "My trips", icon: History },
    { to: "/rewards", label: "Rewards", icon: Gift },
  ],
  TRUCK: [
    { to: "/truck", label: "To clear", icon: Truck, end: true },
    { to: "/truck/history", label: "History", icon: History },
    { to: "/rewards", label: "Rewards", icon: Gift },
  ],
  CITIZEN: [
    { to: "/citizen", label: "Map", icon: Map, end: true },
    { to: "/citizen/report", label: "Report", icon: Camera },
    { to: "/citizen/reports", label: "My reports", icon: ListChecks },
    { to: "/citizen/society", label: "Society", icon: Building2 },
    { to: "/rewards", label: "Rewards", icon: Gift },
  ],
  ADMIN: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/points", label: "Points", icon: MapPin },
    { to: "/admin/fleet", label: "Fleet & users", icon: Users },
    { to: "/admin/complaints", label: "Complaints", icon: MessageSquareWarning },
    { to: "/admin/rewards", label: "Rewards", icon: Gift },
  ],
};
const ROLE_NAME = { DRIVER: "Van driver", TRUCK: "Clearing truck", CITIZEN: "Citizen", ADMIN: "Municipality admin" };

export function Logo({ light }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/logo.svg" alt="" className="w-9 h-9" />
      <span className={`text-lg sm:text-xl font-semibold ${light ? "text-white" : "text-forest-900"}`}>{t("WasteRoute")}</span>
    </span>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [unread, setUnread] = useState(0);
  const items = NAV[user.role] || [];

  useEffect(() => {
    const load = () => notificationApi.list().then((d) => setUnread(d.unread)).catch(() => {});
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, []);

  const leave = () => { logout(); nav("/login"); };
  const link = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 h-11 rounded-xl font-medium transition ${isActive ? "bg-white text-forest-900" : "text-white/80 hover:bg-white/10 hover:text-white"}`;

  return (
    <div className="min-h-full lg:flex">
      {/* desktop sidebar */}
      <aside className="hidden lg:flex print:hidden! flex-col w-64 shrink-0 bg-forest-900 text-white p-4 sticky top-0 h-screen overflow-y-auto">
        <Link to="/" className="px-2 pt-2"><Logo light /></Link>
        <nav className="mt-8 flex flex-col gap-1">
          {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={link}><i.icon size={20} />{t(i.label)}</NavLink>)}
          <NavLink to="/notifications" className={link}>
            <Bell size={20} />{t("Alerts")}
            {unread > 0 && <span className="ml-auto min-w-6 text-center bg-fill-red text-white text-xs font-semibold rounded-full px-2 py-0.5">{unread}</span>}
          </NavLink>
        </nav>
        <div className="mt-auto pt-6">
          <div className="border-t border-white/15 px-2 pt-4 pb-3">
            <p className="font-semibold">{user.name}</p>
            <p className="text-sm text-white/70">{t(ROLE_NAME[user.role])}{user.zoneName ? ` · ${user.zoneName}` : ""}</p>
            {user.vehicle && <p className="text-sm text-white/70">{t("{regNumber} · {capacityTons} t", { regNumber: user.vehicle.regNumber, capacityTons: user.vehicle.capacityTons })}</p>}
          </div>
          <div className="flex justify-between">
            <LangButton className="text-white/80 hover:bg-white/10 hover:text-white" />
            <button onClick={leave} className="inline-flex items-center gap-2 h-10 px-3 rounded-xl text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white"><LogOut size={18} /> {t("Log out")}</button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        {/* mobile top bar */}
        <header className="lg:hidden print:hidden sticky top-0 z-[1000] bg-forest-900 text-white pl-4 pr-2 h-16 flex items-center justify-between">
          <Logo light />
          <div className="flex items-center">
            <LangButton className="hover:bg-white/10" />
            <Link to="/notifications" className="relative w-11 h-11 grid place-items-center rounded-full hover:bg-white/10" aria-label={t("Alerts")}>
              <Bell size={21} />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-5 h-5 px-1 grid place-items-center bg-fill-red text-[11px] rounded-full font-bold">{unread}</span>}
            </Link>
            <button onClick={leave} className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/10" aria-label={t("Log out")}><LogOut size={20} /></button>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-5 lg:py-9 pb-32 lg:pb-12">{children}</main>

        {/* mobile bottom nav */}
        <nav className="lg:hidden print:hidden fixed bottom-0 inset-x-0 z-[1000] bg-white/95 backdrop-blur border-t border-forest-900/10 px-2 pb-[env(safe-area-inset-bottom)]">
          <div className="flex justify-around">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end}
                className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 px-2 text-xs font-semibold ${isActive ? "text-forest-900" : "text-forest-900/65"}`}>
                {({ isActive }) => (<><span className={`w-12 h-8 grid place-items-center rounded-full ${isActive ? "bg-lime-glow" : ""}`}><i.icon size={20} /></span>{t(i.label)}</>)}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
      <div className="print:hidden"><Sahayak /></div>
    </div>
  );
}
