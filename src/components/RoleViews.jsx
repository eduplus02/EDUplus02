import React, { useState } from 'react';
import {
  Users,
  GraduationCap,
  CalendarCheck,
  Wallet,
  Award,
  Plus,
  Trash2,
  MessageSquare,
  ShieldAlert,
  BookOpen,
  FileText,
  Send,
  Moon,
  QrCode,
  Share2,
  Calculator,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Paperclip,
  Image as ImageIcon,
  X,
  UserCheck,
  Building2,
  Download,
} from 'lucide-react';
import { uploadFile, formatFileSize } from '../lib/storage';

const JS_DAY_TO_TR = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

export function OverviewDashboard({
  institution,
  branchFilter,
  rolePermissions,
  activeRole,
  onNavigate,
  onPayTeacherSalary,
}) {
  const filterByBranch = (list) =>
    (list || []).filter(
      (item) => branchFilter === 'ALL' || item.branch === branchFilter
    );

  const students = filterByBranch(institution.students);
  const teachers = filterByBranch(institution.teachers);
  const lessons = filterByBranch(institution.lessons);
  const accounting = filterByBranch(institution.accounting);
  const attendance = filterByBranch(institution.attendance);
  const exams = filterByBranch(institution.exams);
  const makeupRequests = filterByBranch(institution.makeupRequests);

  const todayTr = JS_DAY_TO_TR[new Date().getDay()] || 'Cumartesi';
  const todayLessons = lessons.filter((l) => l.day === todayTr);

  const totalIncome = accounting
    .filter((a) => a.type === 'Gelir')
    .reduce((s, a) => s + (Number(a.amount) || 0), 0);
  const totalExpense = accounting
    .filter((a) => a.type === 'Gider')
    .reduce((s, a) => s + (Number(a.amount) || 0), 0);

  const todayIso = new Date().toISOString().slice(0, 10);
  const overdueStudents = students.filter((s) => {
    const remaining = (Number(s.fee) || 0) - (Number(s.paid) || 0);
    return remaining > 0 && s.dueDate && s.dueDate < todayIso;
  });

  const totalReceivable = students.reduce((sum, s) => {
    const rem = (Number(s.fee) || 0) - (Number(s.paid) || 0);
    return sum + (rem > 0 ? rem : 0);
  }, 0);

  const pendingMakeups = makeupRequests.filter(
    (m) => m.teacherApproval === 'Bekliyor' || m.adminApproval === 'Bekliyor'
  );

  const presentCount = attendance.filter((a) => a.status === 'Katıldı').length;
  const attendanceRate =
    attendance.length > 0
      ? Math.round((presentCount / attendance.length) * 100)
      : 100;

  const qrPortalUrl = `https://app.edupulse.edu.tr/giris/${institution.shortCode.toLowerCase()}`;

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(
      `${institution.name} (${
        branchFilter === 'ALL' ? institution.activeBranch : branchFilter
      }) Öğrenci & Veli Portalı Giriş Bağlantısı: ${qrPortalUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-[#0b1020] via-[#0f1730] to-[#0b1020] p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
              {rolePermissions.title}
            </span>
            <span className="text-xs text-slate-400">
              • {institution.name} (
              {branchFilter === 'ALL' ? 'Tüm Şubeler' : branchFilter})
            </span>
          </div>
          <h2 className="mt-1.5 text-lg font-bold text-white">
            Günün Özeti Tek Bakışta ({todayTr})
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {rolePermissions.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rolePermissions.canEditStudents && (
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Yeni Öğrenci</span>
            </button>
          )}
          {rolePermissions.canEditFinancials && (
            <button
              type="button"
              onClick={() => onNavigate('accounting')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Gelir / Gider</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-400 hover:text-slate-950"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Telafi Talepleri ({pendingMakeups.length})</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('students')}
          className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-5 text-left transition hover:border-indigo-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Kayıtlı Öğrenci & Paket
            </span>
            <GraduationCap className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">{students.length}</div>
          <div className="mt-1 text-[11px] text-slate-400">
            {teachers.length} eğitmen • {lessons.length} haftalık oturum
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-5 text-left transition hover:border-indigo-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Devam & Telafi Durumu
            </span>
            <CalendarCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">
            %{attendanceRate}
          </div>
          <div className="mt-1 text-[11px] text-amber-300">
            {pendingMakeups.length} bekleyen telafi talebi
          </div>
        </button>

        {rolePermissions.canViewFinancials ? (
          <button
            type="button"
            onClick={() => onNavigate('accounting')}
            className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-5 text-left transition hover:border-indigo-500/40"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Net Kurum Bakiyesi
              </span>
              <Wallet className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-white">
              {(totalIncome - totalExpense).toLocaleString('tr-TR')} TL
            </div>
            <div className="mt-1 text-[11px] text-emerald-400">
              +{totalIncome.toLocaleString('tr-TR')} TL gelir / -
              {totalExpense.toLocaleString('tr-TR')} TL gider
            </div>
          </button>
        ) : (
          <div className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Finansal Veriler
              </span>
              <ShieldAlert className="h-4 w-4 text-slate-500" />
            </div>
            <div className="mt-2 text-sm font-semibold text-slate-300">
              {activeRole} Rolünde Gizli
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Muhasebe verileri yalnızca Yönetici ve Personel rollerine açıktır.
            </div>
          </div>
        )}

        {rolePermissions.canViewFinancials ? (
          <button
            type="button"
            onClick={() => onNavigate('accounting')}
            className="rounded-2xl border border-rose-500/25 bg-[#0b1020] p-5 text-left transition hover:border-rose-500/50"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-rose-300">
                Toplam Alacak & Gecikenler
              </span>
              <AlertTriangle className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-400">
              {totalReceivable.toLocaleString('tr-TR')} TL
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {overdueStudents.length} öğrencinin taksit vadesi geçmiş
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-5 text-left transition hover:border-indigo-500/40"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Ödev & Ders Notları
              </span>
              <FileText className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-white">
              {(institution.homeworkThreads || []).length}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Veli-Öğretmen güvenli iletişim akışı
            </div>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Bugünün Dersleri ({todayTr}) & Aktif Program
            </h3>
            <span className="text-xs text-indigo-300">
              {todayLessons.length > 0
                ? `${todayLessons.length} bugün`
                : `${lessons.length} haftalık`}
            </span>
          </div>
          <div className="space-y-2.5">
            {(todayLessons.length > 0 ? todayLessons : lessons)
              .slice(0, 4)
              .map((les) => (
                <div
                  key={les.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800/70 bg-[#080d1a] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{les.title}</div>
                    <div className="text-slate-400">
                      {les.teacher} • {les.branch} • Kontenjan:{' '}
                      {les.enrolledCount || 8}/{les.capacity || 15}
                    </div>
                  </div>
                  <span className="rounded-lg bg-indigo-500/15 px-2.5 py-1 font-medium text-indigo-300 whitespace-nowrap">
                    {les.day} {les.time}
                  </span>
                </div>
              ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-5 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Son Deneme Sınavı Sonuçları
            </h3>
            <Award className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="space-y-2.5">
            {exams.length === 0 ? (
              <p className="text-xs text-slate-500">
                Bu filtre için sınav kaydı bulunamadı.
              </p>
            ) : (
              exams.slice(0, 4).map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800/70 bg-[#080d1a] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{ex.studentName}</div>
                    <div className="text-slate-400">
                      {ex.examTitle} • {ex.subject} ({ex.branch})
                    </div>
                  </div>
                  <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-300 whitespace-nowrap">
                    {ex.score}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-indigo-500/25 bg-[#0b1020] p-5 lg:col-span-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">
                Giriş Karekodu (QR)
              </span>
              <QrCode className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Kurum girişine asılan karekod veya WhatsApp bağlantısı ile veli ve
              öğrenciler kendi ekranlarına doğrudan girer.
            </p>

            <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-800 bg-[#080d1a] p-3">
              <div className="grid h-14 w-14 shrink-0 grid-cols-4 gap-0.5 rounded-lg bg-white p-1.5">
                {[1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1].map(
                  (cell, idx) => (
                    <div
                      key={idx}
                      className={cell ? 'bg-slate-950' : 'bg-white'}
                    />
                  )
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-white">
                  {institution.shortCode} Portal Kodu
                </div>
                <div className="truncate font-mono text-[10px] text-indigo-300">
                  {qrPortalUrl}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>WhatsApp'tan Giriş Bilgisi Gönder</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function TeachersPanel({
  institution,
  branchFilter,
  canEdit,
  canViewFinancials,
  onAddTeacher,
  onRemoveTeacher,
  onIncrementTeacherLesson,
  onRecordTeacherPayout,
}) {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState(
    (institution.subjects && institution.subjects[0]) || 'Matematik'
  );
  const [selectedBranches, setSelectedBranches] = useState(
    [branchFilter !== 'ALL' ? branchFilter : institution.activeBranch]
  );
  const [weeklyHours, setWeeklyHours] = useState(20);
  const [lessonRate, setLessonRate] = useState(600);

  const toggleBranch = (b) =>
    setSelectedBranches((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );

  const teachers = (institution.teachers || []).filter((t) => {
    if (branchFilter === 'ALL') return true;
    const list = String(t.branch || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return list.includes(branchFilter);
  });

  const totalMonthlyPayout = teachers.reduce(
    (sum, t) =>
      sum + (Number(t.completedLessons) || 0) * (Number(t.lessonRate) || 600),
    0
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !canEdit || selectedBranches.length === 0) return;
    onAddTeacher(institution.id, {
      id: `tch-${Date.now()}`,
      name: name.trim(),
      subject,
      branch: selectedBranches.join(', '),
      weeklyHours: Number(weeklyHours) || 20,
      completedLessons: 0,
      lessonRate: Number(lessonRate) || 600,
      status: 'Aktif',
    });
    setName('');
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0b1020] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <Users className="h-4 w-4 text-indigo-400" />
            <span>
              {institution.name} — Öğretmenler, Ders Sayacı & Hakediş Hesabı
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            Her öğretmenin verdiği ders sayısı otomatik sayılır; ay sonu hakediş
            ödemesi tek dokunuşla muhasebeye aktarılır.
          </p>
        </div>

        {canViewFinancials && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
            <Calculator className="h-4 w-4 text-emerald-400" />
            <span>
              Toplam Ay Sonu Öğretmen Hakedişi:{' '}
              <strong>{totalMonthlyPayout.toLocaleString('tr-TR')} TL</strong>
            </span>
          </div>
        )}
      </div>

      {canEdit && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800/70 bg-[#080d1a] p-4 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Öğretmen Ad Soyad *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Kutay Elderviş"
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Ders (Branş)
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              {(institution.subjects || ['Matematik']).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Branş / Şube <span className="text-slate-500">(birden fazla seçilebilir)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(institution.branches || []).map((b) => {
                const active = selectedBranches.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBranch(b)}
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                        : 'border-slate-800 bg-[#0d1428] text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {b}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Haftalık Ders Saati
            </label>
            <input
              type="number"
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Ders Başı Ücret (TL)
            </label>
            <input
              type="number"
              value={lessonRate}
              onChange={(e) => setLessonRate(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 whitespace-nowrap sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Öğretmen Ekle</span>
          </button>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-800/80">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead className="bg-[#080d1a] text-slate-400">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Öğretmen</th>
              <th className="px-4 py-3 whitespace-nowrap">Branş & Şube</th>
              <th className="px-4 py-3 whitespace-nowrap">Bu Ay Verilen Ders</th>
              {canViewFinancials && (
                <th className="px-4 py-3 whitespace-nowrap">Ders Başı Ücret</th>
              )}
              {canViewFinancials && (
                <th className="px-4 py-3 whitespace-nowrap">Otomatik Hakediş</th>
              )}
              <th className="px-4 py-3 text-right whitespace-nowrap">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {teachers.map((t) => {
              const completed = Number(t.completedLessons) || 0;
              const rate = Number(t.lessonRate) || 600;
              const payout = completed * rate;

              return (
                <tr key={t.id} className="hover:bg-slate-900/50">
                  <td className="px-4 py-3 font-medium text-white whitespace-nowrap">
                    {t.name}
                  </td>
                  <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                    <span className="font-semibold text-indigo-300">
                      {t.subject}
                    </span>{' '}
                    • {t.branch}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <span className="rounded-lg bg-indigo-500/15 px-2.5 py-1 font-bold text-indigo-200">
                        {completed} Ders
                      </span>
                      {canEdit && onIncrementTeacherLesson && (
                        <button
                          type="button"
                          onClick={() =>
                            onIncrementTeacherLesson(institution.id, t.id)
                          }
                          className="rounded-lg border border-slate-700 bg-[#0d1428] px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-indigo-500 hover:text-white"
                        >
                          +1 Ders İşle
                        </button>
                      )}
                    </div>
                  </td>
                  {canViewFinancials && (
                    <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                      {rate.toLocaleString('tr-TR')} TL
                    </td>
                  )}
                  {canViewFinancials && (
                    <td className="px-4 py-3 font-bold text-emerald-400 whitespace-nowrap">
                      {payout.toLocaleString('tr-TR')} TL
                    </td>
                  )}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {canViewFinancials &&
                        canEdit &&
                        payout > 0 &&
                        onRecordTeacherPayout && (
                          <button
                            type="button"
                            onClick={() =>
                              onRecordTeacherPayout(institution.id, t, payout)
                            }
                            className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
                          >
                            Hakedişi Gider Yaz
                          </button>
                        )}
                      {canEdit ? (
                        <button
                          type="button"
                          onClick={() => onRemoveTeacher(institution.id, t.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          Salt-Okunur
                        </span>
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

export function MessagesPanel({
  institution,
  managers = [],
  activeManager,
  activeManagerId,
  branchFilter,
  canPost,
  activeRole,
  onAddMessage,
  onRemoveMessage,
  onAddHomeworkThread,
  onReplyHomeworkThread,
  onSendDirectMessage,
}) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState('Veli & Öğrenci');
  const [branch, setBranch] = useState(
    branchFilter !== 'ALL' ? branchFilter : institution.activeBranch
  );

  const [hwStudent, setHwStudent] = useState(
    (institution.students && institution.students[0]?.name) || 'Zeynep Kaya'
  );
  const [hwSubject, setHwSubject] = useState(
    (institution.subjects && institution.subjects[0]) || 'Matematik'
  );
  const [hwTitle, setHwTitle] = useState('');
  const [hwNote, setHwNote] = useState('');
  const [replyInputs, setReplyInputs] = useState({});

  const availableStudents = (institution.students || []).filter(
    (s) => branchFilter === 'ALL' || s.branch === branchFilter
  );

  const [selectedStudentName, setSelectedStudentName] = useState(
    availableStudents[0]?.name ||
      (institution.students && institution.students[0]?.name) ||
      'Zeynep Kaya'
  );

  const recipientOptions = React.useMemo(() => {
    const list = [];

    const institutionTeachers = institution.teachers || [];
    const institutionStudents = institution.students || [];
    const institutionLessons = institution.lessons || [];

    // ==================== VELİ ====================
    if (activeRole === 'Veli') {
      // Veli'nin çocuğunu bul
      const childName = selectedStudentName || 'Zeynep Kaya';
      const child = institutionStudents.find((s) => s.name === childName);

      if (!child) return list;

      // Öğrenci çoklu seçim ("," ile birleşmiş) olabileceği için böl
      const childBranches = new Set(
        (child.branch || '')
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean)
      );
      const childBranchLabel = childBranches.size
        ? [...childBranches][0]
        : child.branch;

      // 1. Çocuğun branşındaki öğretmenler (App.jsx Veli'ye yalnızca bu listeyi verir)
      institutionTeachers.forEach((t) => {
        list.push({
          id: t.id,
          name: t.name,
          role: 'Öğretmen',
          branch: t.branch,
          detail: `${t.subject || 'Branş Öğretmeni'} • ${t.branch}`,
        });
      });

      // 2. Çocuğun şubesindeki şube yöneticileri
      const childBranchManagers = (managers || []).filter(
        (m) =>
          m.role === 'Şube Yöneticisi' &&
          (m.institutionId === institution.id || m.institutionId === 'ALL') &&
          (childBranches.has(m.branch) || m.branch === 'ALL')
      );

      childBranchManagers.forEach((m) => {
        list.push({
          id: m.id,
          name: m.fullName,
          role: 'Şube Yöneticisi',
          branch: m.branch === 'ALL' ? childBranchLabel : m.branch,
          detail: `${m.branch === 'ALL' ? childBranchLabel : m.branch} Şube Yöneticisi`,
        });
      });

      return list;
    }

    // ==================== ÖĞRETMEN ====================
    if (activeRole === 'Öğretmen') {
      // Öğretmenin adını bul
      let teacherName = activeManager?.fullName;
      const loggedTeacher = institutionTeachers.find(
        (t) => t.id === activeManagerId
      );
      if (loggedTeacher) {
        teacherName = loggedTeacher.name;
      }

      // Öğretmenin dersine giren öğrenciler
      const teacherStudents = institutionStudents.filter(
        (s) =>
          s.teacherName === teacherName ||
          s.teacherId === activeManagerId ||
          institutionLessons.some(
            (l) =>
              l.teacher === teacherName &&
              l.branch === s.branch &&
              l.subject === s.subject
          )
      );

      // Bu öğrencilerin velileri
      const studentNames = new Set(teacherStudents.map((s) => s.name));

      const veliEntries = [];
      studentNames.forEach((studentName) => {
        const student = teacherStudents.find((s) => s.name === studentName);
        if (!student) return;

        veliEntries.push({
          id: `veli-${student.id}`,
          name: `${student.name} Velisi`,
          role: 'Veli',
          branch: student.branch,
          detail: `${student.name} Velisi • ${student.branch}`,
          studentName: student.name,
          studentId: student.id,
        });
      });
      list.push(...veliEntries);

      // 2. Öğretmenin branşındaki şube yöneticileri
      const teacherBranch =
        loggedTeacher?.branch ||
        (activeManager?.id === activeManagerId ? activeManager.branch : null) ||
        institution.activeBranch ||
        '';
      const teacherBranches = new Set(
        teacherBranch
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean)
      );
      const teacherBranchLabel = teacherBranches.size
        ? [...teacherBranches][0]
        : institution.activeBranch;

      const teacherBranchManagers = (managers || []).filter(
        (m) =>
          m.role === 'Şube Yöneticisi' &&
          (m.institutionId === institution.id || m.institutionId === 'ALL') &&
          (teacherBranches.has(m.branch) || m.branch === 'ALL')
      );

      teacherBranchManagers.forEach((m) => {
        list.push({
          id: m.id,
          name: m.fullName,
          role: 'Şube Yöneticisi',
          branch: m.branch === 'ALL' ? teacherBranchLabel : m.branch,
          detail: `${m.branch === 'ALL' ? teacherBranchLabel : m.branch} Şube Yöneticisi`,
        });
      });

      // 3. Tüm velilere toplu mesaj seçeneği
      if (veliEntries.length > 0) {
        list.unshift({
          id: 'all-veli',
          name: 'Tüm Veliler',
          role: 'Tüm Veliler',
          branch: teacherBranchLabel || institution.activeBranch,
          detail: `Tüm Veliler • ${teacherBranchLabel || institution.activeBranch}`,
          recipients: veliEntries,
        });
      }

      return list;
    }

    // ==================== ŞUBE YÖNETİCİSİ ====================
    if (activeRole === 'Şube Yöneticisi') {
      const managerBranch =
        activeManager?.branch && activeManager.branch !== 'ALL'
          ? activeManager.branch
          : institution.activeBranch;

      // 0. Tüm velilere toplu mesaj seçeneği
      const branchStudents = institutionStudents.filter(
        (s) => s.branch === managerBranch
      );

      if (branchStudents.length > 0) {
        list.unshift({
          id: 'all-veli',
          name: 'Tüm Veliler',
          role: 'Tüm Veliler',
          branch: managerBranch,
          detail: `Tüm Veliler • ${managerBranch}`,
          recipients: branchStudents.map((s) => ({
            id: `veli-${s.id}`,
            name: `${s.name} Velisi`,
            role: 'Veli',
            branch: s.branch,
            detail: `${s.name} Velisi • ${s.branch}`,
            studentName: s.name,
            studentId: s.id,
          })),
        });
      }

      // 1. Şubedeki tüm veliler
      branchStudents.forEach((student) => {
        list.push({
          id: `veli-${student.id}`,
          name: `${student.name} Velisi`,
          role: 'Veli',
          branch: student.branch,
          detail: `${student.name} Velisi • ${student.branch}`,
          studentName: student.name,
          studentId: student.id,
        });
      });

      // 2. Şubedeki tüm öğretmenler
      const branchTeachers = institutionTeachers.filter(
        (t) => t.branch === managerBranch
      );

      branchTeachers.forEach((t) => {
        list.push({
          id: t.id,
          name: t.name,
          role: 'Öğretmen',
          branch: t.branch,
          detail: `${t.subject || 'Branş Öğretmeni'} • ${t.branch}`,
        });
      });

      // 3. Kurum Yöneticisi
      const kurumYoneticisi = (managers || []).filter(
        (m) =>
          m.role === 'Kurum Yöneticisi' &&
          (m.institutionId === institution.id || m.institutionId === 'ALL')
      );

      kurumYoneticisi.forEach((m) => {
        list.push({
          id: m.id,
          name: m.fullName,
          role: 'Kurum Yöneticisi',
          branch: 'ALL',
          detail: `Kurum Yöneticisi • ${institution.name}`,
        });
      });

      return list;
    }

    // ==================== KURUM YÖNETİCİSİ ====================
    if (activeRole === 'Kurum Yöneticisi') {
      // 1. Tüm veliler
      institutionStudents.forEach((student) => {
        list.push({
          id: `veli-${student.id}`,
          name: `${student.name} Velisi`,
          role: 'Veli',
          branch: student.branch,
          detail: `${student.name} Velisi • ${student.branch}`,
          studentName: student.name,
          studentId: student.id,
        });
      });

      // 2. Tüm öğretmenler
      institutionTeachers.forEach((t) => {
        list.push({
          id: t.id,
          name: t.name,
          role: 'Öğretmen',
          branch: t.branch,
          detail: `${t.subject || 'Branş Öğretmeni'} • ${t.branch}`,
        });
      });

      // 3. Tüm şube yöneticileri
      const subeYoneticileri = (managers || []).filter(
        (m) =>
          m.role === 'Şube Yöneticisi' &&
          (m.institutionId === institution.id || m.institutionId === 'ALL')
      );

      subeYoneticileri.forEach((m) => {
        list.push({
          id: m.id,
          name: m.fullName,
          role: 'Şube Yöneticisi',
          branch: m.branch,
          detail: `${m.branch === 'ALL' ? 'Tüm Şubeler' : m.branch} Şube Yöneticisi`,
        });
      });

      return list;
    }

    // ==================== SÜPER YÖNETİCİ ====================
    if (activeRole === 'Süper Yönetici') {
      // 1. Tüm veliler
      institutionStudents.forEach((student) => {
        list.push({
          id: `veli-${student.id}`,
          name: `${student.name} Velisi`,
          role: 'Veli',
          branch: student.branch,
          detail: `${student.name} Velisi • ${student.branch}`,
          studentName: student.name,
          studentId: student.id,
        });
      });

      // 2. Tüm öğretmenler
      institutionTeachers.forEach((t) => {
        list.push({
          id: t.id,
          name: t.name,
          role: 'Öğretmen',
          branch: t.branch,
          detail: `${t.subject || 'Branş Öğretmeni'} • ${t.branch}`,
        });
      });

      // 3. Tüm şube yöneticileri
      const allSube = (managers || []).filter(
        (m) =>
          m.role === 'Şube Yöneticisi' &&
          (m.institutionId === institution.id || m.institutionId === 'ALL')
      );

      allSube.forEach((m) => {
        list.push({
          id: m.id,
          name: m.fullName,
          role: 'Şube Yöneticisi',
          branch: m.branch,
          detail: `${m.branch === 'ALL' ? 'Tüm Şubeler' : m.branch} Şube Yöneticisi`,
        });
      });

      // 4. Tüm kurum yöneticileri
      const allKurum = (managers || []).filter(
        (m) =>
          m.role === 'Kurum Yöneticisi' &&
          (m.institutionId === institution.id || m.institutionId === 'ALL')
      );

      allKurum.forEach((m) => {
        list.push({
          id: m.id,
          name: m.fullName,
          role: 'Kurum Yöneticisi',
          branch: 'ALL',
          detail: `Kurum Yöneticisi • ${institution.name}`,
        });
      });

      return list;
    }

    return list;
  }, [
        institution,
    managers,
    branchFilter,
    activeRole,
    selectedStudentName,
    activeManager,
    activeManagerId,
  ]);

  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const activeRecipient =
    recipientOptions.find((r) => r.id === selectedRecipientId) ||
    recipientOptions[0] ||
    null;

  const directConversations = (institution.directConversations || []).filter(
    (c) => {
      if (branchFilter !== 'ALL' && c.branch !== branchFilter) return false;
      if (activeRole === 'Veli') {
        return !selectedStudentName || c.studentName === selectedStudentName;
      }
      if (activeRole === 'Öğretmen') {
        return recipientOptions.some(
          (o) =>
            c.recipientId === o.id ||
            (c.studentName && o.name === `${c.studentName} Velisi`)
        );
      }
      return true;
    }
  );

  const [activeConvId, setActiveConvId] = useState(
    directConversations[0]?.id || ''
  );
  const [chatText, setChatText] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [fileError, setFileError] = useState('');
  const [previewImage, setPreviewImage] = useState(null);

  const activeConversation =
    directConversations.find((c) => c.id === activeConvId) ||
    directConversations.find(
      (c) =>
        activeRecipient &&
        c.recipientId === activeRecipient.id &&
        c.studentName === selectedStudentName
    ) ||
    null;

  const messages = (institution.messages || []).filter(
    (m) => branchFilter === 'ALL' || m.branch === branchFilter
  );

  const homeworkThreads = (institution.homeworkThreads || []).filter(
    (h) => branchFilter === 'ALL' || h.branch === branchFilter
  );

  const handleSelectFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setFileError('');

    const maxBytes = 4 * 1024 * 1024;

    for (const file of files) {
      if (file.size > maxBytes) {
        setFileError(
          `"${file.name}" dosyası 4 MB sınırını aşıyor. Daha küçük bir dosya/fotoğraf seçin.`
        );
        continue;
      }

      try {
        const isImage = (file.type || '').startsWith('image/');
        const uploaded = await uploadFile(file, 'messages');

        setPendingAttachments((prev) => [
          ...prev,
          {
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: uploaded.name,
            type: uploaded.type,
            size: uploaded.size,
            isImage,
            url: uploaded.url,
            path: uploaded.path,
          },
        ]);
      } catch (err) {
        console.error('Dosya yükleme hatası:', err);
        setFileError(`"${file.name}" yüklenemedi: ${err.message}`);
      }
    }

    e.target.value = '';
  };

  const handleRemovePendingAttachment = (attId) => {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== attId));
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!onSendDirectMessage) return;
    if (!chatText.trim() && pendingAttachments.length === 0) return;

    const targetRecipient =
      activeRecipient?.id === 'all-veli'
        ? activeRecipient
        : activeConversation && activeConvId
        ? {
            id: activeConversation.recipientId,
            name: activeConversation.recipientName,
            role: activeConversation.recipientRole,
            detail: activeConversation.recipientDetail,
            branch: activeConversation.branch,
          }
        : activeRecipient;

    if (!targetRecipient) return;

    const studentObj = (institution.students || []).find(
      (s) => s.name === (activeConversation?.studentName || selectedStudentName)
    );

    const isParentSender = activeRole === 'Veli';
    const senderName = isParentSender
      ? `${studentObj?.name || selectedStudentName || 'Öğrenci'} Velisi`
      : activeManager?.fullName ||
        (activeRole === 'Öğretmen'
          ? targetRecipient.role === 'Öğretmen'
            ? targetRecipient.name
            : 'Branş Öğretmeni'
          : `${activeRole}`);

    const recipients =
      targetRecipient.id === 'all-veli' && targetRecipient.recipients
        ? targetRecipient.recipients
        : [targetRecipient];

    recipients.forEach((recipient) => {
      onSendDirectMessage(institution.id, {
        conversationId: recipient.id === 'all-veli'
          ? null
          : activeConversation?.id || null,
        studentName:
          recipient.studentName ||
          activeConversation?.studentName ||
          selectedStudentName ||
          'Genel Veli İletişimi',
        studentId: recipient.studentId ?? studentObj?.id ?? null,
        branch:
          recipient.branch ||
          activeConversation?.branch ||
          studentObj?.branch ||
          institution.activeBranch,
        recipientId: recipient.id,
        recipientName: recipient.name,
        recipientRole: recipient.role,
        recipientDetail: recipient.detail,
        senderRole: activeRole,
        senderName,
        text: chatText.trim(),
        attachments: pendingAttachments,
      });
    });

    setChatText('');
    setPendingAttachments([]);
    setFileError('');
  };

  const handleStartOrSelectRecipient = (recId) => {
    setSelectedRecipientId(recId);
    const existing = directConversations.find(
      (c) =>
        c.recipientId === recId &&
        (!selectedStudentName || c.studentName === selectedStudentName)
    );
    setActiveConvId(existing ? existing.id : '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || !canPost) return;
    onAddMessage(institution.id, {
      id: `msg-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      branch,
      audience,
      title: title.trim(),
      body: body.trim(),
      readBy: [],
    });
    setTitle('');
    setBody('');
  };

  const handleHomeworkSubmit = (e) => {
    e.preventDefault();
    if (!hwTitle.trim() || !onAddHomeworkThread) return;
    const matchedStudent = (institution.students || []).find(
      (s) => s.name === hwStudent
    );
    onAddHomeworkThread(institution.id, {
      id: `hw-${Date.now()}`,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      branch: matchedStudent?.branch || branch,
      studentName: hwStudent,
      teacherName:
        (institution.teachers && institution.teachers[0]?.name) ||
        'Branş Öğretmeni',
      subject: hwSubject,
      homeworkTitle: hwTitle.trim(),
      teacherNote:
        hwNote.trim() ||
        'Ders çalışma notu ve ödev kâğıdı uygulama üzerinden paylaşıldı.',
      parentReply: '',
      status: 'İletildi',
    });
    setHwTitle('');
    setHwNote('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-indigo-500/30 bg-[#0b1020] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <MessageSquare className="h-4 w-4 text-indigo-400" />
              <span>
                {activeRole === 'Veli'
                  ? 'Veli — Öğretmen & Şube Yöneticisi Birebir Mesajlaşma'
                  : activeRole === 'Öğretmen'
                  ? 'Öğretmen — Veli & Şube Yöneticisi Birebir Mesajlaşma'
                  : `${activeRole} — Birebir Mesajlaşma`}
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {activeRole === 'Veli'
                ? 'Veli istediği öğretmeni veya şube yöneticisini seçerek doğrudan mesajlaşabilir; fotoğraf, PDF ve çalışma dosyası gönderebilir.'
                : activeRole === 'Öğretmen'
                ? 'Öğretmen velileri ve şube yöneticisini seçerek doğrudan mesajlaşabilir; fotoğraf, PDF ve çalışma dosyası gönderebilir.'
                : 'İstediğiniz kişiyi seçerek doğrudan mesajlaşabilir; fotoğraf, PDF ve çalışma dosyası gönderebilirsiniz.'}
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-medium text-indigo-200">
            <Moon className="h-3.5 w-3.5 text-indigo-400" />
            <span>
              Sessiz Saatler: {institution.quietHoursStart || '22:00'} –{' '}
              {institution.quietHoursEnd || '08:00'}
            </span>
          </div>
        </div>

        <div className="mb-4 rounded-xl border border-slate-800/80 bg-[#080d1a] p-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Mesajlaşmak İstediğiniz Kişiyi Seçin
            </label>
            <select
              value={activeRecipient?.id || ''}
              onChange={(e) => handleStartOrSelectRecipient(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              {recipientOptions.filter((r) => r.role === 'Öğretmen').length >
                0 && (
                <optgroup label="👨‍🏫 Branş Öğretmenleri">
                  {recipientOptions
                    .filter((r) => r.role === 'Öğretmen')
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.detail}
                      </option>
                    ))}
                </optgroup>
              )}
              {recipientOptions.filter((r) => r.role === 'Tüm Veliler')
                .length > 0 && (
                <optgroup label="👨‍👩‍👧 Tüm Veliler">
                  {recipientOptions
                    .filter((r) => r.role === 'Tüm Veliler')
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.detail}
                      </option>
                    ))}
                </optgroup>
              )}
              {recipientOptions.filter((r) => r.role === 'Şube Yöneticisi')
                .length > 0 && (
                <optgroup label="🏢 Şube Yöneticileri">
                  {recipientOptions
                    .filter((r) => r.role === 'Şube Yöneticisi')
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.detail}
                      </option>
                    ))}
                </optgroup>
              )}
              {recipientOptions.filter((r) => r.role === 'Veli').length >
                0 && (
                <optgroup label="👨‍👩‍👧 Veli Kayıtları">
                  {recipientOptions
                    .filter((r) => r.role === 'Veli')
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.detail}
                      </option>
                    ))}
                </optgroup>
              )}
              {recipientOptions.filter((r) => r.role === 'Kurum Yöneticisi')
                .length > 0 && (
                <optgroup label="🏛️ Kurum Yöneticileri">
                  {recipientOptions
                    .filter((r) => r.role === 'Kurum Yöneticisi')
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.detail}
                      </option>
                    ))}
                </optgroup>
              )}
              {recipientOptions.length === 0 && (
                <option value="">Seçilecek kişi bulunamadı</option>
              )}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 rounded-xl border border-slate-800/80 bg-[#080d1a] p-3 lg:col-span-4">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Görüşmeler ({directConversations.length})
              </span>
              <button
                type="button"
                onClick={() => setActiveConvId('')}
                className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-500/25"
              >
                + Yeni Mesaj
              </button>
            </div>

            <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
              {directConversations.map((conv) => {
                const lastMsg =
                  conv.messages && conv.messages[conv.messages.length - 1];
                const isSelected = activeConversation?.id === conv.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(conv.id);
                      setSelectedRecipientId(conv.recipientId);
                      if (conv.studentName)
                        setSelectedStudentName(conv.studentName);
                    }}
                    className={`w-full rounded-xl border p-2.5 text-left transition ${
                      isSelected
                        ? 'border-indigo-500/60 bg-indigo-500/15'
                        : 'border-slate-800/70 bg-[#0b1224] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-bold text-white">
                        {conv.recipientName}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                          conv.recipientRole === 'Şube Yöneticisi'
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {conv.recipientRole}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      Öğrenci:{' '}
                      <span className="text-slate-200">{conv.studentName}</span> •{' '}
                      {conv.branch}
                    </div>
                    {lastMsg && (
                      <p className="mt-1 truncate text-[11px] text-slate-400">
                        {lastMsg.text ||
                          `📎 ${lastMsg.attachments?.length || 1} dosya eklendi`}
                      </p>
                    )}
                  </button>
                );
              })}

              {directConversations.length === 0 && (
                <div className="rounded-lg border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                  Henüz görüşme yok. Yukarıdan öğretmen veya şube yöneticisi
                  seçip ilk mesajı gönderin.
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#080d1a] p-4 lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                  {(activeConversation?.recipientRole ||
                    activeRecipient?.role) === 'Şube Yöneticisi' ? (
                    <Building2 className="h-4 w-4" />
                  ) : (
                    <UserCheck className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white truncate max-w-[200px]">
                      {activeConversation?.recipientName ||
                        activeRecipient?.name ||
                        'Alıcı Seçiniz'}
                    </span>
                    <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-300 whitespace-nowrap shrink-0">
                      {activeConversation?.recipientRole ||
                        activeRecipient?.role ||
                        'Öğretmen'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {activeConversation?.recipientDetail ||
                      activeRecipient?.detail}{' '}
                    • Öğrenci:{' '}
                    <strong className="text-slate-200">
                      {activeConversation?.studentName || selectedStudentName}
                    </strong>
                  </p>
                </div>
              </div>

              <span className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 whitespace-nowrap">
                Aktif Rol: {activeRole}
              </span>
            </div>

            <div className="mb-3 max-h-72 min-h-[180px] space-y-2.5 overflow-y-auto pr-1">
              {(activeConversation?.messages || []).length === 0 ? (
                <div className="flex h-40 flex-col items-center justify-center text-center text-xs text-slate-500">
                  <MessageSquare className="mb-1.5 h-6 w-6 text-slate-600" />
                  <p>
                    <strong>{activeRecipient?.name || 'Seçili kişi'}</strong> ile
                    yeni görüşme başlatıyorsunuz.
                  </p>
                  <p className="mt-0.5 text-[11px]">
                    Mesaj yazabilir, aşağıdan fotoğraf veya PDF/belge
                    ekleyebilirsiniz.
                  </p>
                </div>
              ) : (
                (activeConversation?.messages || []).map((msg) => {
                  const isMine = msg.senderRole === activeRole;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs ${
                          isMine
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-800 bg-[#0f172a] text-slate-200'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-4 text-[10px] opacity-80 border-b border-white/10 pb-1">
                          <span className="font-semibold truncate">
                            {msg.senderName} ({msg.senderRole})
                          </span>
                          <span className="whitespace-nowrap shrink-0">
                            {msg.time}
                          </span>
                        </div>

                        {msg.text && (
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {msg.text}
                          </p>
                        )}

                        {Array.isArray(msg.attachments) &&
                          msg.attachments.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {msg.attachments.map((att) =>
                                att.isImage && att.url ? (
                                  <div
                                    key={att.id}
                                    className="overflow-hidden rounded-xl border border-white/15 bg-black/25"
                                  >
                                    <img
                                      src={att.url}
                                      alt={att.name}
                                      onClick={() => setPreviewImage(att)}
                                      className="max-h-44 w-full cursor-pointer object-cover transition hover:opacity-90"
                                    />
                                    <div className="flex items-center justify-between px-2.5 py-1 text-[10px]">
                                      <span className="truncate">{att.name}</span>
                                      <a
                                        href={att.url}
                                        download={att.name}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="ml-2 inline-flex items-center gap-1 font-semibold underline whitespace-nowrap"
                                      >
                                        <Download className="h-3 w-3" />
                                        İndir
                                      </a>
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    key={att.id}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-black/25 px-2.5 py-1.5 text-[11px]"
                                  >
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <FileText className="h-3.5 w-3.5 shrink-0" />
                                      <span className="truncate font-medium">
                                        {att.name}
                                      </span>
                                      {att.size ? (
                                        <span className="shrink-0 text-[10px] opacity-75">
                                          ({formatFileSize(att.size)})
                                        </span>
                                      ) : null}
                                    </div>
                                    {att.url ? (
                                      <a
                                        href={att.url}
                                        download={att.name}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex shrink-0 items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-[10px] font-semibold hover:bg-white/25 whitespace-nowrap"
                                      >
                                        <Download className="h-3 w-3" />
                                        İndir
                                      </a>
                                    ) : (
                                      <span className="shrink-0 text-[10px] opacity-75">
                                        Kurum Eki
                                      </span>
                                    )}
                                  </div>
                                )
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {pendingAttachments.length > 0 && (
              <div className="mb-2.5 flex flex-wrap gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-2">
                {pendingAttachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0d1428] px-2.5 py-1 text-[11px] text-slate-200"
                  >
                    {att.isImage && att.url ? (
                      <img
                        src={att.url}
                        alt={att.name}
                        className="h-6 w-6 rounded object-cover"
                      />
                    ) : (
                      <FileText className="h-3.5 w-3.5 text-indigo-400" />
                    )}
                    <span className="max-w-[140px] truncate">{att.name}</span>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">
                      {formatFileSize(att.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemovePendingAttachment(att.id)}
                      className="rounded p-0.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {fileError && (
              <p className="mb-2 text-[11px] text-rose-400">{fileError}</p>
            )}

            <form
  onSubmit={handleSendChat}
  className="flex flex-col gap-2 sm:flex-row sm:items-center"
>
  {/* Fotoğraf + Dosya butonları — mobilde yan yana, masaüstünde yan yana */}
  <div className="flex gap-2 sm:contents">
    <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0d1428] px-2.5 py-2 text-xs font-medium text-slate-200 hover:border-indigo-500 hover:text-white sm:flex-none">
      <ImageIcon className="h-3.5 w-3.5 text-emerald-400" />
      <span>Fotoğraf</span>
      <input type="file" accept="image/*" multiple onChange={handleSelectFiles} className="hidden" />
    </label>
    <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0d1428] px-2.5 py-2 text-xs font-medium text-slate-200 hover:border-indigo-500 hover:text-white sm:flex-none">
      <Paperclip className="h-3.5 w-3.5 text-amber-400" />
      <span>Dosya</span>
      <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp" multiple onChange={handleSelectFiles} className="hidden" />
    </label>
  </div>

  <input
    type="text"
    value={chatText}
    onChange={(e) => setChatText(e.target.value)}
    placeholder={`${
      activeConversation?.recipientName ||
      activeRecipient?.name ||
      'Seçili kişiye'
    } mesajınızı yazın...`}
    className="w-full flex-1 rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none sm:min-w-[180px]"
  />

  <button
    type="submit"
    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 sm:w-auto"
  >
    <Send className="h-3.5 w-3.5" />
    <span>Gönder</span>
  </button>
</form>
          </div>
        </div>
      </div>

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl border border-slate-700 bg-[#0b1020] p-3"
          >
            <div className="mb-2 flex items-center justify-between text-xs text-slate-300">
              <span className="font-semibold">{previewImage.name}</span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewImage.url}
              alt={previewImage.name}
              className="max-h-[78vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-indigo-500/25 bg-[#0b1020] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <BookOpen className="h-4 w-4 text-indigo-400" />
              <span>
                Veli & Öğretmen Güvenli Mesajlaşma — Ders Notu & Ödev Akışı
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Telefon numarası paylaşmadan ders notu ve çalışma kâğıdı
              paylaşılır; yönetim tüm akışı denetleyebilir.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-medium text-indigo-200">
            <Moon className="h-3.5 w-3.5 text-indigo-400" />
            <span>
              Gece Sessiz Saat Koruması: {institution.quietHoursStart || '22:00'}{' '}
              – {institution.quietHoursEnd || '08:00'} bildirim gitmez
            </span>
          </div>
        </div>

        {canPost && (
          <form
            onSubmit={handleHomeworkSubmit}
            className="mb-5 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800/70 bg-[#080d1a] p-3.5 md:grid-cols-5"
          >
            <select
              value={hwStudent}
              onChange={(e) => setHwStudent(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              {(institution.students || []).map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.branch})
                </option>
              ))}
            </select>
            <select
              value={hwSubject}
              onChange={(e) => setHwSubject(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              {(institution.subjects || ['Matematik']).map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={hwTitle}
              onChange={(e) => setHwTitle(e.target.value)}
              placeholder="Ödev / Çalışma Kâğıdı Başlığı *"
              className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              value={hwNote}
              onChange={(e) => setHwNote(e.target.value)}
              placeholder="Öğretmen Ders Notu..."
              className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Veliye Ödev Gönder</span>
            </button>
          </form>
        )}

        <div className="space-y-3">
          {homeworkThreads.map((hw) => (
            <div
              key={hw.id}
              className="rounded-xl border border-slate-800/80 bg-[#080d1a] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-semibold text-indigo-300">
                    {hw.subject}
                  </span>
                  <span className="font-semibold text-white">
                    Öğrenci: {hw.studentName}
                  </span>
                  <span>• Öğretmen: {hw.teacherName}</span>
                  <span>• {hw.date}</span>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 whitespace-nowrap">
                  {hw.status}
                </span>
              </div>

              <h4 className="mt-2 text-sm font-bold text-white">
                📄 {hw.homeworkTitle}
              </h4>
              <p className="mt-1 text-xs text-slate-300">{hw.teacherNote}</p>

              {hw.parentReply ? (
                <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                  <strong>Veli Cevabı:</strong> {hw.parentReply}
                </div>
              ) : (
                (activeRole === 'Veli' || canPost) &&
                onReplyHomeworkThread && (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={replyInputs[hw.id] || ''}
                      onChange={(e) =>
                        setReplyInputs((prev) => ({
                          ...prev,
                          [hw.id]: e.target.value,
                        }))
                      }
                      placeholder="Veli yanıtı yazın (numara paylaşılmadan iletilir)..."
                      className="flex-1 rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = (replyInputs[hw.id] || '').trim();
                        if (!val) return;
                        onReplyHomeworkThread(institution.id, hw.id, val);
                        setReplyInputs((prev) => ({ ...prev, [hw.id]: '' }));
                      }}
                      className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                    >
                      Yanıtla
                    </button>
                  </div>
                )
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-6">
        <div className="mb-4 flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-indigo-400" />
          <h3 className="text-base font-bold text-white">
            {institution.name} — Kurum Duyuruları & Otomatik Yoklama Bildirimleri
          </h3>
        </div>

        {canPost && (
          <form
            onSubmit={handleSubmit}
            className="mb-5 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800/70 bg-[#080d1a] p-3.5 md:grid-cols-5"
          >
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Duyuru Başlığı *"
              className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Duyuru İçeriği *"
              className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none md:col-span-2"
            />
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              {(institution.branches || []).map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Duyuru Yayınla</span>
            </button>
          </form>
        )}

        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#080d1a] p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-indigo-300">
                    {m.branch}
                  </span>
                  <span>{m.audience}</span>
                  <span>• {m.date}</span>
                </div>
                <h4 className="mt-1.5 text-sm font-bold text-white">
                  {m.title}
                </h4>
                <p className="mt-1 text-xs text-slate-300">{m.body}</p>
              </div>
              {canPost && (
                <button
                  type="button"
                  onClick={() => onRemoveMessage(institution.id, m.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}