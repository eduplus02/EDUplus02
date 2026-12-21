import React, { useState, useMemo, useEffect } from 'react';
import {
  Lock,
  User,
  LogIn,
  X,
  KeyRound,
  AlertCircle,
  ShieldCheck,
  Users,
  GraduationCap,
  Eye,
  EyeOff,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { verifyPassword } from '../utils/crypto';
import { useAuth } from '../hooks/useAuth';

// Demo/offline giriş için yerel parola kontrolü (Supabase auth başarısız olduğunda fallback)
async function isLocalPasswordOk(user, password) {
  if (user.tempPassword && password === user.tempPassword) return true;
  if (user.passwordHash && (await verifyPassword(password, user.passwordHash))) return true;
  if (user.password && password === user.password) return true;
  return false;
}

export default function LoginModal({
  isOpen,
  onClose,
  managers,
  institutions,
  onLoginSuccess,
  onMigrateLegacyPassword,
}) {
    const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showKvkkModal, setShowKvkkModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSavedAccounts, setShowSavedAccounts] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Beni Hatırla: LocalStorage'dan kayıtlı kullanıcı adını al
  useEffect(() => {
    const savedUser = localStorage.getItem('remembered_username');
    if (savedUser) {
      setUsername(savedUser);
      setRememberMe(true);
    }
  }, []);

  // Tüm kullanıcıları birleştir: Yönetici + Öğretmen + Öğrenci
  const allUsers = useMemo(() => {
    const list = [];

    // Yöneticiler
    (managers || []).forEach((m) => {
      list.push({
        type: 'manager',
        id: m.id,
        username: m.username,
        passwordHash: m.passwordHash,
        password: m.password,
        tempPassword: m.tempPassword,
        fullName: m.fullName,
        role: m.role,
        institutionId: m.institutionId,
        branch: m.branch,
        email: m.email,
        raw: m,
      });
    });

    // Öğretmenler ve Öğrenciler (kurumlardan)
    (institutions || []).forEach((inst) => {
      (inst.teachers || []).forEach((t) => {
        if (!t.username) return;
        list.push({
          type: 'teacher',
          id: t.id,
          username: t.username,
          passwordHash: t.passwordHash,
          password: t.password,
          fullName: t.name,
          role: 'Öğretmen',
          institutionId: inst.id,
          branch: t.branch,
          subject: t.subject,
          raw: { ...t, institutionId: inst.id },
        });
      });

      (inst.students || []).forEach((s) => {
        if (!s.username) return;
        list.push({
          type: 'student',
          id: s.id,
          username: s.username,
          passwordHash: s.passwordHash,
          fullName: s.name,
          role: 'Veli', // Öğrenciler Veli rolüyle giriş yapar (çocuğunun verilerini görür)
          institutionId: inst.id,
          branch: s.branch,
          raw: { ...s, institutionId: inst.id },
        });
      });
    });

    return list;
  }, [managers, institutions]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanUser || !cleanPass) {
      setError('Lütfen kullanıcı adı ve şifre alanlarını doldurun.');
      return;
    }

    if (!kvkkAccepted) {
      setError('Giriş yapabilmek için KVKK Aydınlatma Metni\'ni kabul etmeniz gerekmektedir.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Beni Hatırla işlemi
      if (rememberMe) {
        localStorage.setItem('remembered_username', cleanUser);
      } else {
        localStorage.removeItem('remembered_username');
      }

      // Supabase Auth ile giriş yap
      const { data, error: authError } = await signIn(cleanUser, cleanPass);

      if (authError) {
        // Supabase auth yanıt vermedi → yerel kullanıcı listesiyle kontrol (demo/offline fallback)
        const localMatch = allUsers.find(
          (u) => (u.username || '').toLowerCase() === cleanUser
        );

        if (localMatch && (await isLocalPasswordOk(localMatch, cleanPass))) {
          onLoginSuccess(localMatch);
          onClose();
          setIsSubmitting(false);
          return;
        }

        console.error('Auth hatası:', authError);
        setError('Kullanıcı adı veya şifre hatalı. Lütfen tekrar deneyin.');
        setIsSubmitting(false);
        return;
      }

      // Auth başarılı → kullanıcı bilgilerini yerel listeden bul
      const candidate = allUsers.find(
        (u) => (u.username || '').toLowerCase() === cleanUser
      );

      setUsername('');
      setPassword('');

      if (candidate) {
        onLoginSuccess(candidate);
        onClose();
      } else if (allUsers.length === 0) {
        // İlk giriş: RLS henüz aktif değil, kullanıcı listesi boş.
        // SIGNED_IN → loadData() rolü ve verileri otomatik kuracak.
        onClose();
        setIsSubmitting(false);
      } else {
        // Auth kullanıcısı var ama uygulamanın kullanıcı listesinde yok.
        // Bilinmeyen bir auth kullanıcıya asla Süper Yönetici verilmez.
        console.warn('Auth kullanıcısı yerel listede yok, erişim reddedildi:', cleanUser);
        setError('Bu hesap uygulamada kayıtlı değil. Lütfen yöneticinizle iletişime geçin.');
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error('Giriş hatası:', err);
      setError('Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-indigo-500/30 bg-[#0b1020] p-4 sm:p-6 shadow-2xl max-h-[95vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="login-dialog-title"
                className="text-base font-bold text-white"
              >
                Kullanıcı Girişi
              </h3>
              <p className="text-xs text-slate-400">
                Yönetici, Öğretmen veya Veli hesabınızla giriş yapın
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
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
            <label
              htmlFor="login-username"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Kullanıcı Adı
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                id="login-username"
                type="text"
                autoFocus
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Örn: superadmin veya ahmet.koc"
                className="w-full rounded-xl border border-slate-800 bg-[#080d1a] py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Şifre
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Belirlenen şifreyi girin"
                className="w-full rounded-xl border border-slate-800 bg-[#080d1a] py-2.5 pl-9 pr-9 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-800 bg-[#080d1a] text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs text-slate-300">Beni Hatırla</span>
              </label>
            </div>

            <div className="flex items-start gap-2">
              <input
                id="kvkk-checkbox"
                type="checkbox"
                checked={kvkkAccepted}
                onChange={(e) => setKvkkAccepted(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-800 bg-[#080d1a] text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="kvkk-checkbox" className="text-[11px] leading-relaxed text-slate-400">
                <button
                  type="button"
                  onClick={() => setShowKvkkModal(true)}
                  className="text-indigo-400 hover:underline"
                >
                  KVKK Aydınlatma Metni
                </button>
                'ni okudum ve kabul ediyorum.
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            <span>{isSubmitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}</span>
          </button>
        </form>

        {/* KVKK Metni Modal */}
        {showKvkkModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
            <div className="w-full max-w-md rounded-2xl border border-indigo-500/30 bg-[#0b1020] p-5 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-indigo-400">
                  <FileText className="h-5 w-5" />
                  <h4 className="font-bold text-white text-sm">KVKK Aydınlatma Metni</h4>
                </div>
                <button
                  onClick={() => setShowKvkkModal(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto pr-2 text-xs leading-relaxed text-slate-300 space-y-3">
                <p><strong>1. Veri Sorumlusu:</strong> EduPulse olarak kişisel verilerinizin güvenliğine önem veriyoruz.</p>
                <p><strong>2. İşleme Amaçları:</strong> Verileriniz, eğitim süreçlerinin yönetimi, iletişim faaliyetlerinin yürütülmesi ve uygulama güvenliğinin sağlanması amacıyla işlenmektedir.</p>
                <p><strong>3. Haklarınız:</strong> KVKK m.11 uyarınca verilerinizin silinmesini, düzeltilmesini veya işlenip işlenmediğini öğrenme hakkına sahipsiniz.</p>
                <p>Bu uygulama demo amaçlı olup, girilen veriler test ortamında tutulmaktadır.</p>
              </div>
              <button
                onClick={() => {
                  setKvkkAccepted(true);
                  setShowKvkkModal(false);
                }}
                className="mt-5 w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
              >
                Okudum, Onaylıyorum
              </button>
            </div>
          </div>
        )}

        {/* Kayıtlı Hesaplar Bölümü (Toggle'lı) */}
        <div className="mt-5 border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => setShowSavedAccounts(!showSavedAccounts)}
            className="flex w-full items-center justify-between text-[11px] font-semibold text-slate-400 hover:text-slate-300 transition"
          >
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-400/70" />
              <span>Hızlı Erişim (Demo Hesaplar)</span>
            </div>
            {showSavedAccounts ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>

          {showSavedAccounts && (
            <div className="mt-3 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {allUsers.slice(0, 15).map((u) => {
                  const inst = (institutions || []).find(
                    (i) => i.id === u.institutionId
                  );
                  const Icon =
                    u.type === 'manager'
                      ? ShieldCheck
                      : u.type === 'teacher'
                      ? Users
                      : GraduationCap;
                  const fillPass =
                    u.password ||
                    u.tempPassword ||
                    (u.raw && (u.raw.password || u.raw.tempPassword)) ||
                    '';
                  return (
                    <button
                      key={`${u.type}-${u.id}`}
                      type="button"
                      onClick={() => {
                        setUsername(u.username);
                        setPassword(fillPass);
                        setError('');
                        setKvkkAccepted(true);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-800/80 bg-[#080d1a] px-3 py-2 text-left text-[10px] transition hover:border-indigo-500/40"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon className="h-3 w-3 shrink-0 text-indigo-400" />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-white">
                            {u.fullName}{' '}
                            <span className="text-indigo-400/80">(@{u.username})</span>
                          </div>
                          <div className="truncate text-[9px] text-slate-500">
                            {u.role} • {inst?.name || 'Sistem'}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 text-indigo-500 text-[9px] font-bold">SEÇ</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-500 italic">
                * Bu bölüm sadece demo süreçlerini hızlandırmak içindir.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}