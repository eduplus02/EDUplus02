import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Trash2,
  CheckCircle2,
  MapPin,
  Layers,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import { createInstitutionTemplate } from '../utils/initialData';

export default function InstitutionManager({
  institutions,
  selectedInstitutionId,
  onSelectInstitution,
  onAddInstitution,
  onRemoveInstitution,
  onAddBranch,
  onRemoveBranch,
  onAddSubject,
  onRemoveSubject,
  canCreateInstitution = false,
  canManageBranchesAndSubjects = false,
}) {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [branchesText, setBranchesText] = useState('Merkez Şube');
  const [subjectsText, setSubjectsText] = useState('Matematik, Fizik, İngilizce');
  const [makeupHours, setMakeupHours] = useState(6);
  const [seedDemoData, setSeedDemoData] = useState(true);

  const [newBranchName, setNewBranchName] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const activeInstitution =
    institutions.find((item) => item.id === selectedInstitutionId) || institutions[0];

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!canCreateInstitution) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      showFeedback('error', 'Lütfen geçerli bir kurum adı girin.');
      return;
    }

    const parsedBranches = branchesText
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);

    const parsedSubjects = subjectsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const created = createInstitutionTemplate({
      name: trimmedName,
      city,
      branches: parsedBranches,
      subjects: parsedSubjects,
      makeupCancelHours: makeupHours,
      seedDemoData,
    });

    onAddInstitution(created);
    setName('');
    setCity('');
    setBranchesText('Merkez Şube');
    setSubjectsText('Matematik, Fizik, İngilizce');
    setMakeupHours(6);
    showFeedback(
      'success',
      `"${created.name}" kurumu eklendi ve kendi öğrenci/ders/muhasebe verileriyle aktif seçildi.`
    );
  };

  const handleDeleteClick = (inst) => {
    if (!canCreateInstitution) {
      showFeedback('error', 'Yetkisiz işlem: Kurum silme yetkiniz yok.');
      return;
    }

    if (institutions.length <= 1) {
      showFeedback(
        'error',
        'En az 1 kurum sistemde kalmalıdır; son kurum kaldırılamaz.'
      );
      return;
    }

    if (confirmDeleteId === inst.id) {
      onRemoveInstitution(inst.id);
      setConfirmDeleteId(null);
      showFeedback('success', `"${inst.name}" kurumu listeden kaldırıldı.`);
    } else {
      setConfirmDeleteId(inst.id);
    }
  };

  const handleBranchAdd = (e) => {
    e.preventDefault();
    if (!canManageBranchesAndSubjects) {
      showFeedback('error', 'Yetkisiz işlem: Şube ekleme yetkiniz yok.');
      return;
    }
    const cleanBranch = newBranchName.trim();
    if (!cleanBranch || !activeInstitution) return;
    if (activeInstitution.branches.includes(cleanBranch)) {
      showFeedback('error', 'Bu şube adı zaten tanımlı.');
      return;
    }
    onAddBranch(activeInstitution.id, cleanBranch);
    setNewBranchName('');
    showFeedback(
      'success',
      `"${cleanBranch}" şubesi ${activeInstitution.name} bünyesine eklendi.`
    );
  };

  const handleSubjectAdd = (e) => {
    e.preventDefault();
    if (!canManageBranchesAndSubjects) {
      showFeedback('error', 'Yetkisiz işlem: Branş ekleme yetkiniz yok.');
      return;
    }
    const cleanSubject = newSubjectName.trim();
    if (!cleanSubject || !activeInstitution) return;
    if ((activeInstitution.subjects || []).includes(cleanSubject)) {
      showFeedback('error', 'Bu branş adı bu kurumda zaten tanımlı.');
      return;
    }
    onAddSubject(activeInstitution.id, cleanSubject);
    setNewSubjectName('');
    showFeedback(
      'success',
      `"${cleanSubject}" branşı ${activeInstitution.name} bünyesine eklendi.`
    );
  };

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-[#0b1020]/30 backdrop-blur-md p-6 shadow-xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">
              {canCreateInstitution
                ? 'Kurum Ekle / Kaldır, Şube & Branş Yönetimi'
                : 'Şube & Branş Yönetimi'}
            </h3>
            <p className="text-xs text-slate-400">
              {canCreateInstitution
                ? 'Her kurumun kendine ait öğrenci, ders, muhasebe ve branş/şube verileri bağımsız tutulur.'
                : `${activeInstitution.name} kurumuna şube ve branş ekleyebilirsiniz.`}
            </p>
          </div>
        </div>

        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          {institutions.length} Kayıtlı Kurum
        </span>
      </div>

      {feedback && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sol: Yeni Kurum Ekleme Formu (Sadece yetkili roller) */}
        {canCreateInstitution && (
          <form
            onSubmit={handleCreateSubmit}
            className="space-y-3.5 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm p-4 col-span-12 lg:col-span-6"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Yeni Kurum Oluştur
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">Kurum Adı *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: Başarı Koleji & Kurs Merkezi"
                className="min-w-0 rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Şehir / İl</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Örn: Adıyaman / Kayseri"
                  className="min-w-0 rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Telafi İptal Kuralı (Saat)
                </label>
                <input
                  type="number"
                  min="1"
                  max="72"
                  value={makeupHours}
                  onChange={(e) => setMakeupHours(e.target.value)}
                  className="min-w-0 rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Başlangıç Şubeleri (Virgülle ayırın)
              </label>
              <input
                type="text"
                value={branchesText}
                onChange={(e) => setBranchesText(e.target.value)}
                placeholder="Merkez Şube, Doğu Kampüsü"
                className="min-w-0 rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Branşlar (Virgülle ayırın)
              </label>
              <input
                type="text"
                value={subjectsText}
                onChange={(e) => setSubjectsText(e.target.value)}
                placeholder="Matematik, Fizik, Yazılım"
                className="min-w-0 rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={seedDemoData}
                onChange={(e) => setSeedDemoData(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-[#0d1428]/25 backdrop-blur-sm text-indigo-600 focus:ring-indigo-500"
              />
              <span>Kurum için başlangıç örnek öğrenci, ders ve muhasebe kaydı oluştur</span>
            </label>

            <button
              type="submit"
              className="mt-1 flex min-w-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              <span>Kurumu Sisteme Ekle</span>
            </button>
          </form>
        )}

        {/* Sağ: Mevcut Kurumlar Listesi, Şubeler & Branşlar */}
        <div
          className={`col-span-12 flex flex-col justify-between space-y-4 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm p-4 ${
    canCreateInstitution ? 'lg:col-span-6' : 'lg:col-span-12'
          }`}
        >
          <div>
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {canCreateInstitution
                ? 'Kayıtlı Kurumlar (Seç veya Kaldır)'
                : 'Aktif Kurum'}
            </div>

            <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {institutions.map((inst) => {
                const isSelected = inst.id === activeInstitution?.id;
                const isConfirming = confirmDeleteId === inst.id;

                return (
                  <div
                    key={inst.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition ${
                      isSelected
                        ? 'border-indigo-500/60 bg-indigo-500/10'
                        : 'border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!canCreateInstitution) return;
                        onSelectInstitution(inst.id);
                        setConfirmDeleteId(null);
                      }}
                      disabled={!canCreateInstitution}
                      className="min-w-0 flex-1 text-left disabled:cursor-default"
                    >
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-white">
                          {inst.name}
                        </span>
                        {isSelected && (
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                            AKTİF
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-500" />
                          {inst.city}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3 w-3 text-slate-500" />
                          {inst.branches.length} şube
                        </span>
                        <span>{(inst.students || []).length} öğrenci</span>
                        <span>{(inst.accounting || []).length} muhasebe kaydı</span>
                      </div>
                    </button>

                    {canCreateInstitution && (
                      <button
                        type="button"
                        onClick={() => handleDeleteClick(inst)}
                        onMouseLeave={() => {
                          if (isConfirming) setConfirmDeleteId(null);
                        }}
                        title={
                          isConfirming
                            ? 'Silmeyi onaylamak için tekrar tıklayın'
                            : 'Kurumu kaldır'
                        }
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                          isConfirming
                            ? 'bg-rose-600 text-white hover:bg-rose-500'
                            : 'border border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-300'
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{isConfirming ? 'Onayla' : 'Kaldır'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {activeInstitution && canManageBranchesAndSubjects && (
            <div className="space-y-4 border-t border-slate-800/80 pt-3.5">
              {/* Şubeler */}
              <div>
                <div className="mb-2 text-xs font-medium text-slate-300">
                  <span className="text-indigo-400">{activeInstitution.name}</span> — Şubeler
                </div>

                <div className="mb-2 flex flex-wrap gap-1.5">
                  {activeInstitution.branches.map((branch) => (
                    <span
                      key={branch}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-1 text-xs text-slate-200"
                    >
                      <span>{branch}</span>
                      {activeInstitution.branches.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveBranch(activeInstitution.id, branch)}
                          className="text-slate-400 transition hover:text-rose-400"
                          title="Şubeyi sil"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                <form onSubmit={handleBranchAdd} className="flex gap-2">
                  <input
                    type="text"
                    value={newBranchName}
                    onChange={(e) => setNewBranchName(e.target.value)}
                    placeholder="Yeni şube adı ekle..."
                    className="flex-1 rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/25"
                  >
                    + Şube Ekle
                  </button>
                </form>
              </div>

              {/* Kuruma Özel Branşlar */}
              <div className="border-t border-slate-800/60 pt-3">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
                  <span>
                    <span className="text-indigo-400">{activeInstitution.name}</span> — Branşlar
                  </span>
                </div>

                <div className="mb-2 flex flex-wrap gap-1.5">
                  {(activeInstitution.subjects || []).map((subject) => (
                    <span
                      key={subject}
                      className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs text-indigo-200"
                    >
                      <span>{subject}</span>
                      {(activeInstitution.subjects || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveSubject(activeInstitution.id, subject)}
                          className="text-indigo-300/70 transition hover:text-rose-400"
                          title="Branşı kaldır"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                <form onSubmit={handleSubjectAdd} className="flex gap-2">
                  <input
                    type="text"
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="Kuruma yeni branş ekle (örn: Kimya, Robotik)..."
                    className="flex-1 rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/25"
                  >
                    + Branş Ekle
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}