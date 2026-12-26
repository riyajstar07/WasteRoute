import { useEffect, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { Bell, LogOut, Map, QrCode, History, Truck, LayoutDashboard, MapPin, Users, MessageSquareWarning, Camera, ListChecks, Gift } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { notificationApi } from "../api";
import Sahayak from "./Sahayak";

const NAV = {
  DRIVER: [
    { to: "/driver", label: "Find space", icon: Map, end: true },
    { to: "/driver/check-in", label: "Check in", icon: QrCode },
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
      <span className={`text-xl font-semibold ${light ? "text-white" : "text-forest-900"}`}>WasteRoute</span>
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
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  const link = ({ isActive }) =>
    `flex items-center gap-3 px-4 h-12 rounded-2xl font-semibold transition ${isActive ? "bg-lime-glow text-forest-950" : "text-white/75 hover:bg-white/10 hover:text-white"}`;

  return (
    <div className="min-h-full lg:flex">
      {/* desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-72 shrink-0 bg-forest-900 text-white p-5 sticky top-0 h-screen">
        <Link to="/"><Logo light /></Link>
        <div className="mt-8 rounded-3xl bg-white/8 p-4 border border-white/10">
          <p className="text-sm text-white/60">{ROLE_NAME[user.role]}</p>
          <p className="text-lg font-bold mt-1">{user.name}</p>
          {user.vehicle && <p className="text-sm text-white/70">{user.vehicle.regNumber} · {user.vehicle.capacityTons} t</p>}
          {user.zoneName && <p className="text-sm text-white/70">{user.zoneName}</p>}
        </div>
        <nav className="mt-6 flex flex-col gap-1.5">
          {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={link}><i.icon size={20} />{i.label}</NavLink>)}
          <NavLink to="/notifications" className={link}>
            <Bell size={20} />Alerts
            {unread > 0 && <span className="ml-auto bg-fill-red text-white text-xs rounded-full px-2 py-0.5">{unread}</span>}
          </NavLink>
        </nav>
        <button onClick={() => { logout(); nav("/login"); }} className="mt-auto flex items-center gap-3 px-4 h-12 rounded-2xl text-white/70 hover:bg-white/10">
          <LogOut size={20} /> Log out
        </button>
      </aside>

      <div className="flex-1 min-w-0">
        {/* mobile top bar */}
        <header className="lg:hidden sticky top-0 z-[1000] bg-forest-900 text-white px-4 h-16 flex items-center justify-between">
          <Logo light />
          <div className="flex items-center gap-1">
            <Link to="/notifications" className="relative w-11 h-11 grid place-items-center rounded-full hover:bg-white/10" aria-label="Alerts">
              <Bell size={21} />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-5 h-5 px-1 grid place-items-center bg-fill-red text-[11px] rounded-full font-bold">{unread}</span>}
            </Link>
            <button onClick={() => { logout(); nav("/login"); }} className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/10" aria-label="Log out"><LogOut size={20} /></button>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-5 lg:py-9 pb-32 lg:pb-12">{children}</main>

        {/* mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-[1000] bg-white/95 backdrop-blur border-t border-forest-900/10 px-2 pb-[env(safe-area-inset-bottom)]">
          <div className="flex justify-around">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end}
                className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 px-3 text-[11px] font-semibold ${isActive ? "text-forest-900" : "text-forest-900/45"}`}>
                {({ isActive }) => (<><span className={`w-12 h-8 grid place-items-center rounded-full ${isActive ? "bg-lime-glow" : ""}`}><i.icon size={20} /></span>{i.label}</>)}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
      <Sahayak />
    </div>
  );
}
