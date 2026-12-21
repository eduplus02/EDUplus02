import React, { useState } from 'react';
import {
  Lock,
  User,
  LogIn,
  X,
  KeyRound,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export default function LoginModal({
  isOpen,
  onClose,
  managers,
  institutions,
  onLoginSuccess,
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanUser || !cleanPass) {
      setError('Lütfen kullanıcı adı ve şifre alanlarını doldurun.');
      return;
    }

    const matched = (managers || []).find(
      (m) =>
        (m.username || '').toLowerCase() === cleanUser &&
        String(m.password || m.tempPassword || '') === cleanPass
    );

    if (!matched) {
      setError('Kullanıcı adı veya şifre hatalı. Lütfen tekrar deneyin.');
      return;
    }

    setError('');
    setUsername('');
    setPassword('');
    onLoginSuccess(matched);
    onClose();
  };

  const quickFill = (mgr) => {
    setUsername(mgr.username);
    setPassword(mgr.password || mgr.tempPassword || '');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-indigo-500/30 bg-[#0b1020] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Yönetici Kullanıcı Girişi
              </h3>
              <p className="text-xs text-slate-400">
                Tanımladığınız kullanıcı adı ve şifre ile oturum açın
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Kullanıcı Adı
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Örn: superadmin veya edp.mehmet"
                className="w-full rounded-xl border border-slate-800 bg-[#080d1a] py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Şifre
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Belirlenen şifreyi girin"
                className="w-full rounded-xl border border-slate-800 bg-[#080d1a] py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
          >
            <LogIn className="h-4 w-4" />
            <span>Giriş Yap</span>
          </button>
        </form>

        {/* Kayıtlı Hesaplar Hızlı Test Listesi */}
        <div className="mt-5 border-t border-slate-800/80 pt-4">
          <div className="mb-2 text-[11px] font-semibold text-slate-400">
            Kayıtlı Yönetici Hesapları (Tek Tıkla Doldur):
          </div>
          <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
            {(managers || []).map((mgr) => {
              const inst = (institutions || []).find(
                (i) => i.id === mgr.institutionId
              );
              return (
                <button
                  key={mgr.id}
                  type="button"
                  onClick={() => quickFill(mgr)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-800/80 bg-[#080d1a] px-3 py-2 text-left text-[11px] transition hover:border-indigo-500/40"
                >
                  <div>
                    <div className="font-semibold text-white">
                      {mgr.fullName}{' '}
                      <span className="text-indigo-400">(@{mgr.username})</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {mgr.role} •{' '}
                      {mgr.institutionId === 'ALL'
                        ? 'Tüm Kurumlar'
                        : inst?.name || 'Kurum'}{' '}
                      {mgr.branch !== 'ALL' ? `(${mgr.branch})` : ''}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Şifre: {mgr.password || mgr.tempPassword}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
