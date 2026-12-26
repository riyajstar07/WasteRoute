import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { t } from "../i18n";

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, type = "success") => {
    const id = Math.random();
    setItems((x) => [...x, { id, message, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4200);
  }, []);
  const icon = { success: CheckCircle2, error: AlertTriangle, info: Info };
  const color = { success: "bg-forest-900 text-white", error: "bg-fill-red text-white", info: "bg-white text-ink" };
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2000] flex flex-col gap-2 w-[92%] max-w-md pointer-events-none">
        {items.map((item) => {
          const I = icon[item.type];
          return (
            <div key={item.id} className={`rise pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 shadow-xl ${color[item.type]}`}>
              <I size={20} className="shrink-0 mt-0.5" />
              <p className="text-sm font-medium hindi">{t(item.message)}</p>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
