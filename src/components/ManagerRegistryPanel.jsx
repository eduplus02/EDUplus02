import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  Shield,
  Building2,
  MapPin,
  Trash2,
  KeyRound,
  Mail,
  AtSign,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { hashPassword } from '../utils/crypto';

export default function ManagerRegistryPanel({
  institutions,
  managers,
  activeRole,
  activeManagerId,
  activeInstitution,
  onAddManager,
  onRemoveManager,
}) {
  const isSuperAdmin = activeRole === 'Süper Yönetici';
  const isInstitutionAdmin = activeRole === 'Kurum Yöneticisi';

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState(
    isSuperAdmin ? 'Kurum Yöneticisi' : 'Şube Yöneticisi'
  );
  const [institutionId, setInstitutionId] = useState(activeInstitution.id);
  const [branch, setBranch] = useState('ALL');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isInstitutionAdmin) {
      setInstitutionId(activeInstitution.id);
      setRole('Şube Yöneticisi');
    } else if (isSuperAdmin) {
      if (!institutions.some((i) => i.id === institutionId)) {
        setInstitutionId(activeInstitution.id);
      }
    }
  }, [isSuperAdmin, isInstitutionAdmin, activeInstitution.id, institutions, institutionId]);

  const targetInstitution =
    institutions.find((i) => i.id === institutionId) || activeInstitution;

  useEffect(() => {
    if (role === 'Kurum Yöneticisi') {
      setBranch('ALL');
    } else if (
      role === 'Şube Yöneticisi' &&
      (branch === 'ALL' || !(targetInstitution.branches || []).includes(branch))
    ) {
      setBranch(
        (targetInstitution.branches && targetInstitution.branches[0]) ||
          'Merkez Şube'
      );
    }
  }, [role, targetInstitution, branch]);

  const visibleManagers = isSuperAdmin
    ? managers
    : managers.filter((m) => m.institutionId === activeInstitution.id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const cleanName = fullName.trim();
    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '.');
    const cleanPassword = password.trim();

    if (!cleanName || !cleanUsername || !cleanPassword) {
      setFormError('Ad Soyad, Kullanıcı Adı ve Şifre alanları zorunludur.');
      return;
    }

    if (cleanPassword.length < 3) {
      setFormError('Şifre en az 3 karakter olmalıdır.');
      return;
    }

    const exists = (managers || []).some(
      (m) => (m.username || '').toLowerCase() === cleanUsername
    );
    if (exists) {
      setFormError(
        `"${cleanUsername}" kullanıcı adı zaten kullanımda. Farklı bir kullanıcı adı belirleyin.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const passwordHash = await hashPassword(cleanPassword);

      const assignedRole = isInstitutionAdmin ? 'Şube Yöneticisi' : role;
      const assignedBranch =
        assignedRole === 'Kurum Yöneticisi'
          ? 'ALL'
          : branch === 'ALL'
          ? (targetInstitution.branches && targetInstitution.branches[0]) ||
            'Merkez Şube'
          : branch;

      onAddManager({
        id: `mgr-${Date.now()}`,
        fullName: cleanName,
        username: cleanUsername,
        passwordHash,
        email:
          email.trim() ||
          `${cleanUsername}@${(targetInstitution.shortCode || 'kurum').toLowerCase()}.edu.tr`,
        phone: phone.trim() || 'Belirtilmedi',
        role: assignedRole,
        institutionId: targetInstitution.id,
        branch: assignedBranch,
        status: 'Aktif',
        createdAt: new Date().toISOString().slice(0, 10),
        _plainPasswordForToast: cleanPassword,
      });

      setFullName('');
      setUsername('');
      setPassword('');
      setEmail('');
      setPhone('');
    } catch (err) {
      console.error('Yönetici eklenirken hata:', err);
      setFormError('Şifre işlenirken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-indigo-500/30 bg-[#0b1020]/20 backdrop-blur-md p-6 shadow-xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <Shield className="h-4 w-4 text-indigo-400" />
            <span>
              {isSuperAdmin
                ? 'Süper Yönetici — Kurum & Şube Yöneticisi Tanımlama'
                : `${activeInstitution.name} — Şube Yöneticisi Tanımlama`}
            </span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {isSuperAdmin
              ? 'Her kurum için özel kullanıcı adı ve şifre belirleyerek Kurum Yöneticisi (veya doğrudan Şube Yöneticisi) oluşturabilirsiniz.'
              : 'Kurum Yöneticisi olarak yalnızca kendi kurumunuzun şubelerine kullanıcı adı ve şifre belirleyerek Şube Yöneticisi atayabilirsiniz.'}
          </p>
        </div>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          Kayıtlı Yönetici: {visibleManagers.length}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-6 rounded-xl border border-slate-800/80 bg-[#080d1a]/25 backdrop-blur-sm p-4"
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            {isSuperAdmin
              ? 'Yeni Kurum / Şube Yöneticisi Hesabı Oluştur'
              : `Yeni Şube Yöneticisi Hesabı Oluştur (${activeInstitution.name})`}
          </span>
          <span className="text-[11px] text-slate-400">
            Şifre güvenli şekilde saklanır (SHA-256 hash)
          </span>
        </div>

        {formError && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Yönetici Ad Soyad *
            </label>
            <input
              type="text"
              required
              autoComplete="off"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Örn: Selçuk Arslan"
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Kullanıcı Adı (Giriş İçin) *
            </label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-indigo-400" />
              <input
                type="text"
                required
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Örn: selcuk.yonetici"
                className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm py-2 pl-8 pr-3 text-xs font-medium text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Giriş Şifresi *
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="En az 3 karakter"
                className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm py-2 pl-8 pr-9 text-xs font-medium text-amber-300 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                title={showPassword ? 'Şifreyi Gizle' : 'Şifreyi Göster'}
              >
                {showPassword ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Atanacak Kurum *
            </label>
            <select
              value={targetInstitution.id}
              disabled={!isSuperAdmin}
              onChange={(e) => setInstitutionId(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs font-medium text-white disabled:opacity-65 focus:border-indigo-500 focus:outline-none"
            >
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name} ({inst.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Yetki Seviyesi *
            </label>
            <select
              value={isInstitutionAdmin ? 'Şube Yöneticisi' : role}
              disabled={isInstitutionAdmin}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs font-medium text-white disabled:opacity-65 focus:border-indigo-500 focus:outline-none"
            >
              {isSuperAdmin && (
                <option value="Kurum Yöneticisi">
                  Kurum Yöneticisi (Kurumun Tüm Şubeleri)
                </option>
              )}
              <option value="Şube Yöneticisi">
                Şube Yöneticisi (Tek Şube Yetkili)
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-slate-400">
              Sorumlu Şube & Kayıt *
            </label>
            <div className="flex gap-2">
              <select
                value={
                  (isInstitutionAdmin ? 'Şube Yöneticisi' : role) ===
                  'Kurum Yöneticisi'
                    ? 'ALL'
                    : branch
                }
                disabled={
                  (isInstitutionAdmin ? 'Şube Yöneticisi' : role) ===
                  'Kurum Yöneticisi'
                }
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs font-medium text-white disabled:opacity-65 focus:border-indigo-500 focus:outline-none"
              >
                {(isInstitutionAdmin ? 'Şube Yöneticisi' : role) ===
                'Kurum Yöneticisi' ? (
                  <option value="ALL">Tüm Şubeler (Kurum Geneli)</option>
                ) : (
                  (targetInstitution.branches || []).map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))
                )}
              </select>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60 whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{isSubmitting ? 'Oluşturuluyor...' : 'Oluştur'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <input
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-posta (Opsiyonel — boş bırakılırsa otomatik üretilir)"
              className="w-full rounded-lg border border-slate-800/80 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-1.5 text-[11px] text-slate-300 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <input
              type="tel"
              autoComplete="off"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Telefon (Opsiyonel — Örn: 05XX XXX XX XX)"
              className="w-full rounded-lg border border-slate-800/80 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-1.5 text-[11px] text-slate-300 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-800/80">
        <table className="w-full text-left text-xs min-w-[950px]">
          <thead className="bg-[#080d1a] text-slate-400">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Yönetici</th>
              <th className="px-4 py-3 whitespace-nowrap">Kullanıcı Adı & Güvenlik</th>
              <th className="px-4 py-3 whitespace-nowrap">Yetki Seviyesi</th>
              <th className="px-4 py-3 whitespace-nowrap">Kurum</th>
              <th className="px-4 py-3 whitespace-nowrap">Şube Kapsamı</th>
              <th className="px-4 py-3 text-right whitespace-nowrap">Oturum & İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]">
            {visibleManagers.map((mgr) => {
              const inst = institutions.find((i) => i.id === mgr.institutionId);
              const isCurrentSession = mgr.id === activeManagerId;
              const isSuperRow = mgr.role === 'Süper Yönetici';

              return (
                <tr
                  key={mgr.id}
                  className={
                    isCurrentSession
                      ? 'bg-indigo-950/25'
                      : 'hover:bg-slate-900/50'
                  }
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-semibold text-white">{mgr.fullName}</div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Mail className="h-3 w-3" />
                      <span>{mgr.email}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold text-indigo-300">
                      @{mgr.username}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-emerald-400">
                      <Lock className="h-3 w-3" />
                      <span>SHA-256 ile korumalı</span>
                    </div>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                        mgr.role === 'Süper Yönetici'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : mgr.role === 'Kurum Yöneticisi'
                          ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                          : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      }`}
                    >
                      {mgr.role}
                    </span>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-slate-200">
                      <Building2 className="h-3.5 w-3.5 text-indigo-400" />
                      {mgr.institutionId === 'ALL'
                        ? 'Tüm Kurumlar (Holding)'
                        : inst?.name || 'Silinmiş Kurum'}
                    </span>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                      {mgr.branch === 'ALL' ? 'Tüm Şubeler' : mgr.branch}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                     {isCurrentSession && (
  <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
    Aktif Oturum
  </span>
)}

                      {!isSuperRow && !isCurrentSession && (
                        <button
                          type="button"
                          onClick={() => onRemoveManager(mgr.id)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                          title="Yönetici kaydını sil"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}