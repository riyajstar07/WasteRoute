import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import DriverHome from "./pages/driver/DriverHome";
import CheckIn from "./pages/driver/CheckIn";
import Trips from "./pages/driver/Trips";
import TruckHome from "./pages/truck/TruckHome";
import TruckHistory from "./pages/truck/TruckHistory";
import CitizenHome from "./pages/citizen/CitizenHome";
import Report from "./pages/citizen/Report";
import MyReports from "./pages/citizen/MyReports";
import Dashboard from "./pages/admin/Dashboard";
import AdminPoints from "./pages/admin/AdminPoints";
import AdminFleet from "./pages/admin/AdminFleet";
import AdminComplaints from "./pages/admin/AdminComplaints";
import AdminRewards from "./pages/admin/AdminRewards";
import Society from "./pages/citizen/Society";
import Pickups from "./pages/driver/Pickups";
import Receipt from "./pages/Receipt";
import Rewards from "./pages/Rewards";
import Notifications from "./pages/Notifications";

export const homeFor = (role) => ({ DRIVER: "/driver", TRUCK: "/truck", ADMIN: "/admin", CITIZEN: "/citizen" }[role] || "/login");

function Guard({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homeFor(user.role)} replace /> : <Login />} />
      <Route path="/driver" element={<Guard role="DRIVER"><DriverHome /></Guard>} />
      <Route path="/driver/check-in" element={<Guard role="DRIVER"><CheckIn /></Guard>} />
      <Route path="/driver/trips" element={<Guard role="DRIVER"><Trips /></Guard>} />
      <Route path="/driver/pickups" element={<Guard role="DRIVER"><Pickups /></Guard>} />
      <Route path="/truck" element={<Guard role="TRUCK"><TruckHome /></Guard>} />
      <Route path="/truck/history" element={<Guard role="TRUCK"><TruckHistory /></Guard>} />
      <Route path="/citizen" element={<Guard role="CITIZEN"><CitizenHome /></Guard>} />
      <Route path="/citizen/report" element={<Guard role="CITIZEN"><Report /></Guard>} />
      <Route path="/citizen/reports" element={<Guard role="CITIZEN"><MyReports /></Guard>} />
      <Route path="/citizen/society" element={<Guard role="CITIZEN"><Society /></Guard>} />
      <Route path="/admin" element={<Guard role="ADMIN"><Dashboard /></Guard>} />
      <Route path="/admin/points" element={<Guard role="ADMIN"><AdminPoints /></Guard>} />
      <Route path="/admin/fleet" element={<Guard role="ADMIN"><AdminFleet /></Guard>} />
      <Route path="/admin/complaints" element={<Guard role="ADMIN"><AdminComplaints /></Guard>} />
      <Route path="/admin/rewards" element={<Guard role="ADMIN"><AdminRewards /></Guard>} />
      <Route path="/rewards" element={user?.role === "ADMIN" ? <Navigate to="/admin/rewards" replace /> : <Guard><Rewards /></Guard>} />
      <Route path="/notifications" element={<Guard><Notifications /></Guard>} />
      <Route path="/receipt/:token" element={<Receipt />} />
      <Route path="*" element={<Navigate to={user ? homeFor(user.role) : "/login"} replace />} />
    </Routes>
  );
}
