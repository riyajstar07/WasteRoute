import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi, publicApi } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("wr_user")); } catch { return null; }
  });
  const [config, setConfig] = useState({ demoLat: 26.8467, demoLng: 80.9462, greenMax: 60, redMin: 80, holdMinutes: 30, checkinRadiusMeters: 200, aiEnabled: false });

  useEffect(() => { publicApi.config().then(setConfig).catch(() => {}); }, []);

  const save = (token, u) => {
    localStorage.setItem("wr_token", token);
    localStorage.setItem("wr_user", JSON.stringify(u));
    setUser(u);
  };
  const login = async (phone, password) => {
    const r = await authApi.login(phone, password);
    save(r.token, r.user);
    return r.user;
  };
  const register = async (body) => {
    const r = await authApi.register(body);
    save(r.token, r.user);
    return r.user;
  };
  const logout = useCallback(() => {
    localStorage.removeItem("wr_token");
    localStorage.removeItem("wr_user");
    setUser(null);
  }, []);
  const refresh = useCallback(async () => {
    const u = await authApi.me();
    localStorage.setItem("wr_user", JSON.stringify(u));
    setUser(u);
  }, []);

  return <AuthContext.Provider value={{ user, config, login, register, logout, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
