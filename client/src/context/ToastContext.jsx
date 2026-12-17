import { createContext, useCallback, useContext, useState } from 'react';

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const toast = useCallback((title, type = 'ok', text = '') => {
    const id = Math.random();
    setList((l) => [...l, { id, title, type, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="toasts" aria-live="polite">
        {list.map((t) => (<div key={t.id} className={`toast ${t.type}`}><b>{t.title}</b>{t.text}</div>))}
      </div>
    </Ctx.Provider>
  );
}
