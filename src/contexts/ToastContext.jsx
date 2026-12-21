import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((type, message, duration = 4000) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);

    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
    return id;
  }, [removeToast]);

  const toast = {
    success: (msg, dur) => addToast('success', msg, dur),
    error: (msg, dur) => addToast('error', msg, dur),
    warning: (msg, dur) => addToast('warning', msg, dur),
    info: (msg, dur) => addToast('info', msg, dur),
  };

  return (
    <ToastContext.Provider value={{ toast, toasts, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx.toast;
}

// --- Toast Container (UI) ---
function ToastContainer({ toasts, onRemove }) {
  if (toasts.length === 0) return null;

  const styles = {
    success: {
      container: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />,
    },
    error: {
      container: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
      icon: <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />,
    },
    warning: {
      container: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
      icon: <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />,
    },
    info: {
      container: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300',
      icon: <Info className="h-5 w-5 text-indigo-400 shrink-0" />,
    },
  };

   return (
    <div className="fixed left-3 right-3 top-3 z-[9999] flex flex-col gap-2 pointer-events-none sm:left-auto sm:right-4 sm:top-4 sm:max-w-sm">
      {toasts.map((t) => {
        const s = styles[t.type] || styles.info;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-md animate-in slide-in-from-top-2 fade-in duration-200 ${s.container}`}
          >
            {s.icon}
            <span className="flex-1 leading-relaxed">{t.message}</span>
            <button
              type="button"
              onClick={() => onRemove(t.id)}
              className="rounded p-0.5 text-current opacity-60 transition hover:opacity-100 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}