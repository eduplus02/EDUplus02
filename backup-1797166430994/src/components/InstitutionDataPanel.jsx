import React, { useEffect, useState } from 'react';
import {
  Users,
  BookOpen,
  Wallet,
  CalendarCheck,
  Award,
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  Filter,
  Lock,
  CheckCircle2,
  Clock,
  XCircle,
  BellRing,
  Phone,
  CalendarDays,
  List,
  AlertTriangle,
  RefreshCw,
  Receipt,
  Sparkles,
} from 'lucide-react';

const DAYS_OF_WEEK = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
];

const JS_DAY_TO_TR = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

export default function InstitutionDataPanel({
  institution,
  searchQuery,
  branchFilter,
  onBranchFilterChange,
  rolePermissions,
  activeRole,
  forcedTab,
  onAddStudent,
  onRemoveStudent,
  onCollectStudentInstallment,
  onAddLesson,
  onRemoveLesson,
  onAddMakeupRequest,
  onApproveMakeupRequest,
  onRemoveMakeupRequest,
  onAddAccounting,
  onRemoveAccounting,
  onAddAttendance,
  onRemoveAttendance,
  onQuickMarkAttendance,
  onAddExam,
  onRemoveExam,
}) {
  const [tab, setTab] = useState(forcedTab || 'students');
  const [scheduleViewMode, setScheduleViewMode] = useState('weekly'); // 'weekly' | 'list'

  useEffect(() => {
    if (forcedTab) {
      setTab(forcedTab);
    }
  }, [forcedTab]);

  useEffect(() => {
    if (!rolePermissions.canViewFinancials && tab === 'accounting') {
      setTab('attendance');
    }
  }, [rolePermissions.canViewFinancials, tab]);

  const validBranches =
    Array.isArray(institution.branches) && institution.branches.length > 0
      ? institution.branches
      : ['Merkez Şube'];

  const resolveDefaultBranch = () => {
    if (branchFilter && branchFilter !== 'ALL' && validBranches.includes(branchFilter)) {
      return branchFilter;
    }
    if (institution.activeBranch && validBranches.includes(institution.activeBranch)) {
      return institution.activeBranch;
    }
    return validBranches[0];
  };

  // Öğrenci Formu
  const [studentName, setStudentName] = useState('');
  const [studentGrade, setStudentGrade] = useState('12. Sınıf');
  const [studentBranch, setStudentBranch] = useState(resolveDefaultBranch);
  const [studentPackage, setStudentPackage] = useState('TYT-AYT Paket');
  const [studentTotalLessons, setStudentTotalLessons] = useState(32);
  const [studentParentPhone, setStudentParentPhone] = useState('');
  const [studentDueDate, setStudentDueDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [studentFee, setStudentFee] = useState(30000);
  const [studentPaid, setStudentPaid] = useState(15000);
  const [studentFormMsg, setStudentFormMsg] = useState('');

  // Ders Programı Formu
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonSubject, setLessonSubject] = useState(
    (institution.subjects && institution.subjects[0]) || 'Matematik'
  );
  const [lessonBranch, setLessonBranch] = useState(resolveDefaultBranch);
  const [lessonTeacher, setLessonTeacher] = useState('');
  const [lessonDay, setLessonDay] = useState('Pazartesi');
  const [lessonTime, setLessonTime] = useState('17:00 - 18:30');
  const [lessonCapacity, setLessonCapacity] = useState(12);
  const [lessonConflictWarn, setLessonConflictWarn] = useState('');

  // Telafi & İptal Talebi Formu
  const [mkStudent, setMkStudent] = useState(
    (institution.students && institution.students[0]?.name) || 'Zeynep Kaya'
  );
  const [mkOriginalLesson, setMkOriginalLesson] = useState(
    (institution.lessons && institution.lessons[0]?.title) || 'Haftalık Ders'
  );
  const [mkDay, setMkDay] = useState('Cuma');
  const [mkTime, setMkTime] = useState('17:00 - 18:30');
  const [mkReason, setMkReason] = useState('');

  // Muhasebe Formu
  const [accType, setAccType] = useState('Gelir');
  const [accCategory, setAccCategory] = useState('Öğrenci Taksiti');
  const [accDesc, setAccDesc] = useState('');
  const [accBranch, setAccBranch] = useState(resolveDefaultBranch);
  const [accAmount, setAccAmount] = useState(5000);

  // Yoklama Formu
  const [selectedAttendanceLesson, setSelectedAttendanceLesson] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [attendanceHistoryFilter, setAttendanceHistoryFilter] = useState('DAILY');

  // Deneme Formu
  const [examTitle, setExamTitle] = useState('');
  const [examStudent, setExamStudent] = useState('');
  const [examBranch, setExamBranch] = useState(resolveDefaultBranch);
  const [examSubject, setExamSubject] = useState(
    (institution.subjects && institution.subjects[0]) || 'Matematik'
  );
  const [examScore, setExamScore] = useState('');

  useEffect(() => {
    const targetBranch = resolveDefaultBranch();
    setStudentBranch(targetBranch);
    setLessonBranch(targetBranch);
    setAccBranch(targetBranch);
    setExamBranch(targetBranch);
    if (institution.subjects && institution.subjects.length > 0) {
      setLessonSubject(institution.subjects[0]);
      setExamSubject(institution.subjects[0]);
    }
    if (institution.lessons && institution.lessons.length > 0) {
      setSelectedAttendanceLesson(institution.lessons[0].title);
      setMkOriginalLesson(institution.lessons[0].title);
    } else {
      setSelectedAttendanceLesson('Genel Ders Oturumu');
    }
    if (institution.students && institution.students.length > 0) {
      setMkStudent(institution.students[0].name);
    }
  }, [institution.id, institution.activeBranch, institution.subjects, branchFilter]);

  const q = (searchQuery || '').trim().toLowerCase();

  const matchesBranch = (itemBranch) =>
    branchFilter === 'ALL' || itemBranch === branchFilter;

  const matchesSearch = (values) =>
    !q
      ? true
      : values
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));

  const students = (institution.students || []).filter(
    (s) =>
      matchesBranch(s.branch) &&
      matchesSearch([
        s.name,
        s.grade,
        s.branch,
        s.packageName,
        s.parentPhone,
        s.status,
      ])
  );

  const lessons = (institution.lessons || []).filter(
    (l) =>
      matchesBranch(l.branch) &&
      matchesSearch([l.title, l.subject, l.branch, l.teacher, l.day, l.time])
  );

  const makeupRequests = (institution.makeupRequests || []).filter(
    (m) =>
      matchesBranch(m.branch) &&
      matchesSearch([
        m.studentName,
        m.teacherName,
        m.originalLesson,
        m.requestedDay,
        m.reason,
      ])
  );

  const accounting = (institution.accounting || []).filter(
    (a) =>
      matchesBranch(a.branch) &&
      matchesSearch([
        a.receiptNo,
        a.category,
        a.description,
        a.branch,
        a.type,
      ])
  );

  const attendance = (institution.attendance || []).filter(
    (at) =>
      matchesBranch(at.branch) &&
      matchesSearch([at.studentName, at.lessonTitle, at.branch, at.status, at.note])
  );

  const exams = (institution.exams || []).filter(
    (ex) =>
      matchesBranch(ex.branch) &&
      matchesSearch([ex.examTitle, ex.studentName, ex.branch, ex.subject, ex.score])
  );

  const totalIncome = accounting
    .filter((i) => i.type === 'Gelir')
    .reduce((acc, i) => acc + (Number(i.amount) || 0), 0);

  const totalExpense = accounting
    .filter((i) => i.type === 'Gider')
    .reduce((acc, i) => acc + (Number(i.amount) || 0), 0);

  const netBalance = totalIncome - totalExpense;

  const todayIso = new Date().toISOString().slice(0, 10);
  const studentsWithReceivables = students
    .map((s) => {
      const remaining = Math.max(0, (Number(s.fee) || 0) - (Number(s.paid) || 0));
      const isOverdue = remaining > 0 && s.dueDate && s.dueDate < todayIso;
      return { ...s, remaining, isOverdue };
    })
    .filter((s) => s.remaining > 0);

  const totalReceivableAmount = studentsWithReceivables.reduce(
    (sum, s) => sum + s.remaining,
    0
  );
  const overdueAmount = studentsWithReceivables
    .filter((s) => s.isOverdue)
    .reduce((sum, s) => sum + s.remaining, 0);

  const getDayNameFromDate = (dateStr) => {
    if (!dateStr) return 'Pazartesi';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return JS_DAY_TO_TR[dt.getDay()] || 'Pazartesi';
  };

  const selectedDayName = getDayNameFromDate(attendanceDate);
  const dailyScheduledLessons = lessons.filter((l) => l.day === selectedDayName);

  const dailyAttendanceRecords = attendance.filter(
    (a) => a.date === attendanceDate
  );
  const dailyPresentCount = dailyAttendanceRecords.filter(
    (a) => a.status === 'Katıldı'
  ).length;
  const dailyLateCount = dailyAttendanceRecords.filter(
    (a) => a.status === 'Geç Kaldı'
  ).length;
  const dailyAbsentCount = dailyAttendanceRecords.filter(
    (a) => a.status === 'Gelmedi'
  ).length;

  const displayedAttendanceHistory =
    attendanceHistoryFilter === 'DAILY' ? dailyAttendanceRecords : attendance;

  const uniqueTimeSlots = Array.from(
    new Set(lessons.map((l) => l.time || '17:00 - 18:30'))
  ).sort((a, b) => a.localeCompare(b));

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    if (!rolePermissions.canEditStudents) return;
    const cleanName = studentName.trim();
    if (!cleanName) {
      setStudentFormMsg('Lütfen öğrenci adını ve soyadını yazın.');
      return;
    }
    setStudentFormMsg('');

    const chosenBranch = validBranches.includes(studentBranch)
      ? studentBranch
      : resolveDefaultBranch();
    const feeNum = Number(studentFee) || 0;
    const paidNum = Number(studentPaid) || 0;

    onAddStudent(institution.id, {
      id: `stu-${Date.now()}`,
      name: cleanName,
      grade: studentGrade.trim() || '11. Sınıf',
      branch: chosenBranch,
      packageName: studentPackage.trim() || 'Standart Paket',
      totalLessons: Number(studentTotalLessons) || 32,
      usedLessons: 0,
      makeupCredits: 2,
      dueDate: studentDueDate || todayIso,
      parentPhone: studentParentPhone.trim() || '05XX XXX XX XX',
      fee: feeNum,
      paid: paidNum,
      status: paidNum >= feeNum && feeNum > 0 ? 'Tamamlandı' : 'Aktif',
    });

    setStudentName('');
    setStudentParentPhone('');
  };

  const handleLessonSubmit = (e) => {
    e.preventDefault();
    if (!lessonTitle.trim() || !rolePermissions.canEditLessons) return;
    const chosenBranch = validBranches.includes(lessonBranch)
      ? lessonBranch
      : resolveDefaultBranch();
    const cleanTeacher = lessonTeacher.trim() || 'Öğretmen';
    const cleanTime = lessonTime.trim() || '17:00 - 18:30';

    // Aynı gün + aynı saat + aynı öğretmen veya aynı şube çakışma kontrolü
    const conflict = (institution.lessons || []).find(
      (l) =>
        l.day === lessonDay &&
        l.time === cleanTime &&
        (l.teacher.toLowerCase() === cleanTeacher.toLowerCase() ||
          l.branch === chosenBranch)
    );
    if (conflict) {
      setLessonConflictWarn(
        `Çakışma Uyarısı: ${lessonDay} ${cleanTime} saatinde "${conflict.title}" (${conflict.teacher} - ${conflict.branch}) dersi zaten mevcut! Yine de tabloya eklendi.`
      );
    } else {
      setLessonConflictWarn('');
    }

    onAddLesson(institution.id, {
      id: `les-${Date.now()}`,
      title: lessonTitle.trim(),
      subject:
        lessonSubject ||
        (institution.subjects && institution.subjects[0]) ||
        'Matematik',
      branch: chosenBranch,
      teacher: cleanTeacher,
      day: lessonDay,
      time: cleanTime,
      capacity: Number(lessonCapacity) || 12,
      enrolledCount: 1,
    });
    setLessonTitle('');
    setLessonTeacher('');
  };

  const handleMakeupSubmit = (e) => {
    e.preventDefault();
    if (!onAddMakeupRequest) return;
    const matchedStu = (institution.students || []).find(
      (s) => s.name === mkStudent
    );
    const matchedLesson = (institution.lessons || []).find(
      (l) => l.title === mkOriginalLesson
    );

    onAddMakeupRequest(institution.id, {
      id: `mk-${Date.now()}`,
      createdAt: todayIso,
      studentId: matchedStu?.id || '',
      studentName: mkStudent,
      branch: matchedStu?.branch || resolveDefaultBranch(),
      teacherName: matchedLesson?.teacher || 'Branş Öğretmeni',
      originalLesson: mkOriginalLesson,
      requestedDay: mkDay,
      requestedTime: mkTime.trim() || '17:00 - 18:30',
      reason:
        mkReason.trim() ||
        `En az ${institution.makeupCancelHours} saat önce bildirilen telafi saat seçimi`,
      teacherApproval: activeRole === 'Öğretmen' ? 'Onaylandı' : 'Bekliyor',
      adminApproval: [
        'Süper Yönetici',
        'Kurum Yöneticisi',
        'Şube Yöneticisi',
      ].includes(activeRole)
        ? 'Onaylandı'
        : 'Bekliyor',
    });
    setMkReason('');
  };

  const handleAccountingSubmit = (e) => {
    e.preventDefault();
    if (!rolePermissions.canEditFinancials) return;
    const amountNum = Number(accAmount) || 0;
    if (amountNum <= 0) return;
    const chosenBranch = validBranches.includes(accBranch)
      ? accBranch
      : resolveDefaultBranch();
    const prefix = accType === 'Gelir' ? 'MKB' : 'GDR';
    onAddAccounting(institution.id, {
      id: `acc-${Date.now()}`,
      receiptNo: `${prefix}-2026-${Date.now().toString().slice(-4)}`,
      date: todayIso,
      type: accType,
      category:
        accCategory.trim() || (accType === 'Gelir' ? 'Tahsilat' : 'Gider'),
      description:
        accDesc.trim() || `${institution.name} - ${accCategory.trim() || accType}`,
      branch: chosenBranch,
      amount: amountNum,
    });
    setAccDesc('');
  };

  const handleExamSubmit = (e) => {
    e.preventDefault();
    if (!examTitle.trim() || !rolePermissions.canEditExams) return;
    const cleanStudent =
      examStudent.trim() ||
      (institution.students && institution.students[0]?.name) ||
      'Öğrenci';
    const chosenBranch = validBranches.includes(examBranch)
      ? examBranch
      : resolveDefaultBranch();

    onAddExam(institution.id, {
      id: `exa-${Date.now()}`,
      date: todayIso,
      examTitle: examTitle.trim(),
      studentName: cleanStudent,
      branch: chosenBranch,
      subject:
        examSubject ||
        (institution.subjects && institution.subjects[0]) ||
        'Matematik',
      score: examScore.trim() || '25.0 Net',
    });
    setExamTitle('');
    setExamStudent('');
    setExamScore('');
  };

  const getStudentTodayStatus = (student) => {
    const activeLesson = selectedAttendanceLesson || 'Genel Ders Oturumu';
    const found = (institution.attendance || []).find(
      (a) =>
        a.date === attendanceDate &&
        (a.studentId === student.id || a.studentName === student.name) &&
        a.lessonTitle === activeLesson
    );
    return found || null;
  };

  const canTeacherApproveMakeup = [
    'Öğretmen',
    'Süper Yönetici',
    'Kurum Yöneticisi',
    'Şube Yöneticisi',
  ].includes(activeRole);

  const canAdminApproveMakeup = [
    'Süper Yönetici',
    'Kurum Yöneticisi',
    'Şube Yöneticisi',
  ].includes(activeRole);

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-6 shadow-xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h3 className="text-base font-bold text-white">
            <span className="text-indigo-400">{institution.name}</span> — Kurumsal Veriler
          </h3>
          <p className="text-xs text-slate-400">
            Aktif Rol: <strong className="text-slate-200">{rolePermissions.title}</strong> • Şube:{' '}
            {branchFilter === 'ALL' ? 'Tüm Şubeler' : branchFilter}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#080d1a] px-3 py-1.5">
            <Filter className="h-3.5 w-3.5 text-indigo-400" />
            <span className="text-slate-400">Şube:</span>
            <select
              value={branchFilter}
              onChange={(e) => onBranchFilterChange(e.target.value)}
              className="bg-transparent font-semibold text-white focus:outline-none"
            >
              <option value="ALL" className="bg-[#0d1428]">
                Tüm Şubeler ({validBranches.length})
              </option>
              {validBranches.map((branch) => (
                <option key={branch} value={branch} className="bg-[#0d1428]">
                  {branch}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#080d1a] px-3 py-2">
            <span className="text-slate-400">Öğrenci: </span>
            <span className="font-bold text-white">{students.length}</span>
          </div>

          {rolePermissions.canViewFinancials && (
            <>
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-emerald-300">
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Gelir: <strong>{totalIncome.toLocaleString('tr-TR')} TL</strong>
                </span>
              </div>

              <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-rose-300">
                <span className="inline-flex items-center gap-1">
                  <TrendingDown className="h-3.5 w-3.5" />
                  Gider: <strong>{totalExpense.toLocaleString('tr-TR')} TL</strong>
                </span>
              </div>

              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-indigo-200">
                <span>
                  Net: <strong>{netBalance.toLocaleString('tr-TR')} TL</strong>
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sekmeler */}
      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('students')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'students'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-800 bg-[#080d1a] text-slate-400 hover:text-white'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>Öğrenci Kartları & Paketler ({students.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('lessons')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'lessons'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-800 bg-[#080d1a] text-slate-400 hover:text-white'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>
            Haftalık Program & Telafi ({lessons.length} / {makeupRequests.length})
          </span>
        </button>

        {rolePermissions.canViewFinancials && (
          <button
            type="button"
            onClick={() => setTab('accounting')}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === 'accounting'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-800 bg-[#080d1a] text-slate-400 hover:text-white'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>Muhasebe, Alacak & Makbuz ({accounting.length})</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setTab('attendance')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'attendance'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-800 bg-[#080d1a] text-slate-400 hover:text-white'
          }`}
        >
          <CalendarCheck className="h-3.5 w-3.5" />
          <span>Günlük Yoklama ({students.length} Öğrenci)</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('exams')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'exams'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-800 bg-[#080d1a] text-slate-400 hover:text-white'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>Deneme Sınavları ({exams.length})</span>
        </button>
      </div>

      {/* ÖĞRENCİ KARTLARI, KALAN DERS & TELAFİ HAKKI */}
      {tab === 'students' && (
        <div className="space-y-4">
          {rolePermissions.canEditStudents ? (
            <form
              onSubmit={handleStudentSubmit}
              className="space-y-2.5 rounded-xl border border-slate-800/70 bg-[#080d1a] p-3.5"
            >
              {studentFormMsg && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300">
                  {studentFormMsg}
                </div>
              )}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Öğrenci Ad Soyad *"
                  className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={studentGrade}
                  onChange={(e) => setStudentGrade(e.target.value)}
                  placeholder="Sınıf (12. Sınıf)"
                  className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                <select
                  value={studentBranch}
                  onChange={(e) => setStudentBranch(e.target.value)}
                  className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {validBranches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={studentParentPhone}
                  onChange={(e) => setStudentParentPhone(e.target.value)}
                  placeholder="Veli Telefonu (05XX...)"
                  className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-5">
                <input
                  type="text"
                  value={studentPackage}
                  onChange={(e) => setStudentPackage(e.target.value)}
                  placeholder="Ders Paketi Adı"
                  className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-1.5">
                  <span className="text-[11px] text-slate-400">Paket Ders:</span>
                  <input
                    type="number"
                    min="1"
                    value={studentTotalLessons}
                    onChange={(e) => setStudentTotalLessons(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold text-white focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-1.5">
                  <span className="text-[11px] text-slate-400">Vade:</span>
                  <input
                    type="date"
                    value={studentDueDate}
                    onChange={(e) => setStudentDueDate(e.target.value)}
                    className="w-full bg-transparent text-xs text-white focus:outline-none"
                  />
                </div>
                {rolePermissions.canViewFinancials ? (
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      value={studentFee}
                      onChange={(e) => setStudentFee(e.target.value)}
                      placeholder="Toplam Ücret"
                      className="w-1/2 rounded-lg border border-slate-800 bg-[#0d1428] px-2 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      value={studentPaid}
                      onChange={(e) => setStudentPaid(e.target.value)}
                      placeholder="Peşinat"
                      className="w-1/2 rounded-lg border border-slate-800 bg-[#0d1428] px-2 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="flex items-center rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-[11px] text-slate-500">
                    Ücret gizli
                  </div>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Öğrenci Kartı Oluştur</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-slate-800/70 bg-[#080d1a] px-3.5 py-2.5 text-xs text-slate-400">
              <Lock className="h-3.5 w-3.5 text-indigo-400" />
              <span>Bu rolde öğrenci listesi salt-okunur olarak görüntülenir.</span>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080d1a] text-slate-400">
                <tr>
                  <th className="px-4 py-3">Öğrenci & Sınıf</th>
                  <th className="px-4 py-3">Veli Bilgisi</th>
                  <th className="px-4 py-3">Paket & Kalan Ders</th>
                  <th className="px-4 py-3">Telafi Hakkı</th>
                  {rolePermissions.canViewFinancials && (
                    <th className="px-4 py-3">Aidat & Vade Durumu</th>
                  )}
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]">
                {students.map((stu) => {
                  const totalL = Number(stu.totalLessons) || 32;
                  const usedL = Number(stu.usedLessons) || 0;
                  const remainingL = Math.max(0, totalL - usedL);
                  const progressPct = Math.min(
                    100,
                    Math.round((usedL / totalL) * 100)
                  );
                  const remainingFee = Math.max(
                    0,
                    (Number(stu.fee) || 0) - (Number(stu.paid) || 0)
                  );
                  const isOverdue =
                    remainingFee > 0 && stu.dueDate && stu.dueDate < todayIso;

                  return (
                    <tr key={stu.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{stu.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {stu.grade} •{' '}
                          <span className="text-indigo-300">{stu.branch}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-emerald-400" />
                          {stu.parentPhone || 'Belirtilmedi'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-indigo-300">
                          {stu.packageName}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px]">
                          <span className="font-bold text-emerald-400">
                            Kalan: {remainingL} ders
                          </span>
                          <span className="text-slate-500">
                            ({usedL}/{totalL})
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-indigo-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          <RefreshCw className="h-3 w-3" />
                          {Number(stu.makeupCredits ?? 2)} Hak
                        </span>
                      </td>
                      {rolePermissions.canViewFinancials && (
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-200">
                            {Number(stu.paid).toLocaleString('tr-TR')} /{' '}
                            {Number(stu.fee).toLocaleString('tr-TR')} TL
                          </div>
                          {remainingFee > 0 ? (
                            <div
                              className={`mt-0.5 text-[11px] font-medium ${
                                isOverdue ? 'text-rose-400' : 'text-amber-300'
                              }`}
                            >
                              {isOverdue ? '⚠️ Gecikmiş: ' : 'Kalan: '}
                              {remainingFee.toLocaleString('tr-TR')} TL (Vade:{' '}
                              {stu.dueDate || '-'})
                            </div>
                          ) : (
                            <div className="mt-0.5 text-[11px] text-emerald-400">
                              ✓ Ödeme Tamamlandı
                            </div>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {rolePermissions.canViewFinancials &&
                            rolePermissions.canEditFinancials &&
                            remainingFee > 0 &&
                            onCollectStudentInstallment && (
                              <button
                                type="button"
                                onClick={() =>
                                  onCollectStudentInstallment(
                                    institution.id,
                                    stu,
                                    Math.min(remainingFee, 5000)
                                  )
                                }
                                title="5.000 TL Taksit Tahsil Et & Makbuz Kes"
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950"
                              >
                                <Receipt className="h-3 w-3" />
                                <span>Tahsil Et & Makbuz</span>
                              </button>
                            )}
                          {rolePermissions.canEditStudents ? (
                            <button
                              type="button"
                              onClick={() => onRemoveStudent(institution.id, stu.id)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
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
      )}

      {/* HAFTALIK BÜYÜK DERS PROGRAMI TABLOSU + 2 AŞAMALI TELAFİ & İPTAL TALEPLERİ */}
      {tab === 'lessons' && (
        <div className="space-y-6">
          {/* Üst Görünüm Seçici */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/25 bg-[#080d1a] p-3.5">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="h-4 w-4 text-indigo-400" />
              <div>
                <div className="text-xs font-bold text-white">
                  Haftalık Büyük Ders & Grup Kontenjan Programı
                </div>
                <div className="text-[11px] text-slate-400">
                  Müsait, dolu ve grup kontenjanlı saatler tek tabloda; aynı
                  öğretmen veya şubede çakışma kontrolü aktiftir.
                </div>
              </div>
            </div>

            <div className="inline-flex rounded-xl border border-slate-800 bg-[#0d1428] p-1 text-xs">
              <button
                type="button"
                onClick={() => setScheduleViewMode('weekly')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                  scheduleViewMode === 'weekly'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Haftalık Büyük Tablo</span>
              </button>
              <button
                type="button"
                onClick={() => setScheduleViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                  scheduleViewMode === 'list'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>Liste Görünümü</span>
              </button>
            </div>
          </div>

          {lessonConflictWarn && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              {lessonConflictWarn}
            </div>
          )}

          {rolePermissions.canEditLessons ? (
            <form
              onSubmit={handleLessonSubmit}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800/70 bg-[#080d1a] p-3.5 md:grid-cols-7"
            >
              <input
                type="text"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="Ders / Grup Başlığı *"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <select
                value={lessonSubject}
                onChange={(e) => setLessonSubject(e.target.value)}
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {(institution.subjects || ['Matematik']).map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
              <select
                value={lessonBranch}
                onChange={(e) => setLessonBranch(e.target.value)}
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {validBranches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={lessonTeacher}
                onChange={(e) => setLessonTeacher(e.target.value)}
                placeholder="Öğretmen Adı"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <div className="flex gap-1.5">
                <select
                  value={lessonDay}
                  onChange={(e) => setLessonDay(e.target.value)}
                  className="w-1/2 rounded-lg border border-slate-800 bg-[#0d1428] px-2 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={lessonTime}
                  onChange={(e) => setLessonTime(e.target.value)}
                  placeholder="Saat"
                  className="w-1/2 rounded-lg border border-slate-800 bg-[#0d1428] px-2 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <input
                type="number"
                min="1"
                value={lessonCapacity}
                onChange={(e) => setLessonCapacity(e.target.value)}
                placeholder="Kontenjan"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Dersi Ekle</span>
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-slate-800/70 bg-[#080d1a] px-3.5 py-2.5 text-xs text-slate-400">
              <Lock className="h-3.5 w-3.5 text-indigo-400" />
              <span>Ders programı bu rolde salt-okunur olarak görüntülenir.</span>
            </div>
          )}

          {/* HAFTALIK BÜYÜK TABLO */}
          {scheduleViewMode === 'weekly' && (
            <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-[#080d1a]">
              <table className="min-w-[1100px] w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#060a14] text-slate-300">
                    <th className="w-32 border-r border-slate-800/80 px-3 py-3.5 font-bold text-indigo-300">
                      Saat Dilimi
                    </th>
                    {DAYS_OF_WEEK.map((day) => {
                      const dayCount = lessons.filter((l) => l.day === day).length;
                      const isToday = day === selectedDayName;
                      return (
                        <th
                          key={day}
                          className={`min-w-[145px] border-r border-slate-800/80 px-3 py-3.5 last:border-r-0 ${
                            isToday ? 'bg-indigo-950/40 text-white' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold">{day}</span>
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                              {dayCount} ders
                            </span>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {uniqueTimeSlots.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-8 text-center text-xs text-slate-400"
                      >
                        Henüz haftalık ders programına kayıt eklenmemiş.
                      </td>
                    </tr>
                  ) : (
                    uniqueTimeSlots.map((slot) => (
                      <tr key={slot} className="align-top hover:bg-slate-900/20">
                        <td className="border-r border-slate-800/80 bg-[#070b17] px-3 py-3.5 font-mono text-[11px] font-bold text-indigo-300">
                          {slot}
                        </td>
                        {DAYS_OF_WEEK.map((day) => {
                          const cellLessons = lessons.filter(
                            (l) => l.day === day && l.time === slot
                          );
                          const isToday = day === selectedDayName;
                          return (
                            <td
                              key={`${slot}-${day}`}
                              className={`border-r border-slate-800/70 p-2 last:border-r-0 ${
                                isToday ? 'bg-indigo-950/15' : ''
                              }`}
                            >
                              {cellLessons.length === 0 ? (
                                <div className="flex h-16 items-center justify-center rounded-lg border border-dashed border-emerald-500/20 bg-emerald-500/5 text-[10px] font-medium text-emerald-400/70">
                                  Müsait Saat
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {cellLessons.map((les) => {
                                    const cap = Number(les.capacity) || 12;
                                    const enr = Number(les.enrolledCount) || 8;
                                    return (
                                      <div
                                        key={les.id}
                                        className="group relative rounded-xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 to-[#0d1428] p-2.5 shadow-sm transition hover:border-indigo-400"
                                      >
                                        <div className="flex items-start justify-between gap-1">
                                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                                            {les.subject}
                                          </span>
                                          <div className="flex items-center gap-1">
                                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
                                              {enr}/{cap} kişi
                                            </span>
                                            {rolePermissions.canEditLessons && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onRemoveLesson(
                                                    institution.id,
                                                    les.id
                                                  )
                                                }
                                                className="rounded p-0.5 text-slate-500 opacity-75 transition hover:bg-rose-500/20 hover:text-rose-400 group-hover:opacity-100"
                                              >
                                                <Trash2 className="h-3 w-3" />
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                        <div className="mt-1.5 font-semibold leading-snug text-white">
                                          {les.title}
                                        </div>
                                        <div className="mt-1.5 flex flex-col gap-0.5 text-[10px] text-slate-400">
                                          <span>👨‍🏫 {les.teacher}</span>
                                          <span className="text-emerald-300/90">
                                            📍 {les.branch}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* LİSTE GÖRÜNÜMÜ */}
          {scheduleViewMode === 'list' && (
            <div className="overflow-x-auto rounded-xl border border-slate-800/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#080d1a] text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Gün</th>
                    <th className="px-4 py-3">Saat</th>
                    <th className="px-4 py-3">Ders / Konu</th>
                    <th className="px-4 py-3">Kontenjan</th>
                    <th className="px-4 py-3">Şube</th>
                    <th className="px-4 py-3">Öğretmen</th>
                    <th className="px-4 py-3 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]">
                  {lessons.map((les) => (
                    <tr key={les.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3 font-semibold text-indigo-300">
                        {les.day}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-200">
                        {les.time}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">
                        {les.title}
                      </td>
                      <td className="px-4 py-3 text-amber-300">
                        {les.enrolledCount || 8} / {les.capacity || 12} kişi
                      </td>
                      <td className="px-4 py-3 text-slate-300">{les.branch}</td>
                      <td className="px-4 py-3 text-slate-300">{les.teacher}</td>
                      <td className="px-4 py-3 text-right">
                        {rolePermissions.canEditLessons ? (
                          <button
                            type="button"
                            onClick={() => onRemoveLesson(institution.id, les.id)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            Salt-Okunur
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 2 AŞAMALI İPTAL & TELAFİ TALEPLERİ PANELİ */}
          <div className="rounded-2xl border border-amber-500/25 bg-[#080d1a] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                  <RefreshCw className="h-4 w-4 text-amber-400" />
                  <span>
                    İptal & Telafi Talepleri (Önce Öğretmen Onayı → Sonra Yönetim
                    Onayı)
                  </span>
                </h4>
                <p className="text-xs text-slate-400">
                  Kurum kuralı: Öğrenci dersinden en geç{' '}
                  <strong className="text-amber-300">
                    {institution.makeupCancelHours} saat önce
                  </strong>{' '}
                  iptal edip boş bir saatten telafisini seçer. İki aşama da
                  onaylandığında ders otomatik programa eklenir.
                </p>
              </div>
            </div>

            {/* Telafi Talebi Oluşturma Formu (Tüm Roller Kullanabilir) */}
            <form
              onSubmit={handleMakeupSubmit}
              className="mb-4 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800/80 bg-[#0b1020] p-3 md:grid-cols-6"
            >
              <select
                value={mkStudent}
                onChange={(e) => setMkStudent(e.target.value)}
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {(institution.students || []).map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.branch})
                  </option>
                ))}
              </select>
              <select
                value={mkOriginalLesson}
                onChange={(e) => setMkOriginalLesson(e.target.value)}
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {(institution.lessons || []).map((l) => (
                  <option key={l.id} value={l.title}>
                    {l.title}
                  </option>
                ))}
              </select>
              <select
                value={mkDay}
                onChange={(e) => setMkDay(e.target.value)}
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    Telafi: {d}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={mkTime}
                onChange={(e) => setMkTime(e.target.value)}
                placeholder="Boş Saat (17:00 - 18:30)"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={mkReason}
                onChange={(e) => setMkReason(e.target.value)}
                placeholder="İptal / Telafi Açıklaması..."
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Telafi Saati Seç</span>
              </button>
            </form>

            <div className="overflow-x-auto rounded-xl border border-slate-800/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#060a14] text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Öğrenci & Şube</th>
                    <th className="px-4 py-2.5">İptal Edilen Ders</th>
                    <th className="px-4 py-2.5">Seçilen Telafi Saati</th>
                    <th className="px-4 py-2.5">1. Öğretmen Onayı</th>
                    <th className="px-4 py-2.5">2. Yönetim Onayı</th>
                    <th className="px-4 py-2.5 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]">
                  {makeupRequests.map((mk) => (
                    <tr key={mk.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">
                          {mk.studentName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {mk.branch} • {mk.teacherName}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <div>{mk.originalLesson}</div>
                        <div className="text-[10px] text-slate-500">
                          {mk.reason}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-amber-300">
                        {mk.requestedDay} • {mk.requestedTime}
                      </td>
                      <td className="px-4 py-3">
                        {mk.teacherApproval === 'Onaylandı' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                            ✓ Öğretmen Onayladı
                          </span>
                        ) : canTeacherApproveMakeup && onApproveMakeupRequest ? (
                          <button
                            type="button"
                            onClick={() =>
                              onApproveMakeupRequest(
                                institution.id,
                                mk.id,
                                'teacher'
                              )
                            }
                            className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                          >
                            Öğretmen Onayla
                          </button>
                        ) : (
                          <span className="text-[11px] text-amber-300">
                            Bekliyor
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {mk.adminApproval === 'Onaylandı' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                            ✓ Yönetim Onayladı
                          </span>
                        ) : canAdminApproveMakeup && onApproveMakeupRequest ? (
                          <button
                            type="button"
                            onClick={() =>
                              onApproveMakeupRequest(
                                institution.id,
                                mk.id,
                                'admin'
                              )
                            }
                            className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-emerald-400"
                          >
                            Yönetim Onayla & Programa Ekle
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Yönetim Bekliyor
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canAdminApproveMakeup && onRemoveMakeupRequest && (
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveMakeupRequest(institution.id, mk.id)
                            }
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MUHASEBE, GECİKEN ÖDEMELER & MAKBUZ TAKİBİ */}
      {tab === 'accounting' && rolePermissions.canViewFinancials && (
        <div className="space-y-5">
          {/* Alacaklar & Vadesi Geçen Ödemeler Özeti */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4">
              <div className="text-[11px] text-amber-300">
                Toplam Öğrenci Alacağı
              </div>
              <div className="mt-1 text-xl font-bold text-white">
                {totalReceivableAmount.toLocaleString('tr-TR')} TL
              </div>
              <div className="mt-0.5 text-[11px] text-amber-200/70">
                {studentsWithReceivables.length} öğrencide taksit bakiyesi var
              </div>
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
              <div className="text-[11px] text-rose-300">
                Vadesi Geçen Gecikmiş Tutar
              </div>
              <div className="mt-1 text-xl font-bold text-rose-400">
                {overdueAmount.toLocaleString('tr-TR')} TL
              </div>
              <div className="mt-0.5 text-[11px] text-rose-200/80">
                Otomatik gecikme listesinde işaretli
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
              <div className="text-[11px] text-emerald-300">
                Kesilen Tahsilat Makbuzu
              </div>
              <div className="mt-1 text-xl font-bold text-emerald-400">
                {accounting.filter((a) => a.type === 'Gelir').length} Makbuz
              </div>
              <div className="mt-0.5 text-[11px] text-emerald-200/70">
                Her ödeme makbuz numarasıyla kayıtlı
              </div>
            </div>
          </div>

          {/* Geciken & Kalan Ödemeler Hızlı Tahsilat Listesi */}
          {studentsWithReceivables.length > 0 && (
            <div className="rounded-xl border border-rose-500/25 bg-[#080d1a] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  Kimin Ödemesi Gecikti / Kalan Taksit Listesi (
                  {studentsWithReceivables.length})
                </span>
                <span className="text-[11px] text-slate-400">
                  Tek tıkla tahsilat işleyip makbuz numarası oluşturabilirsiniz
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {studentsWithReceivables.map((stu) => (
                  <div
                    key={stu.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0b1020] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{stu.name}</span>
                        {stu.isOverdue ? (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                            GECİKTİ ({stu.dueDate})
                          </span>
                        ) : (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                            Vade: {stu.dueDate}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {stu.branch} • Kalan Borç:{' '}
                        <strong className="text-white">
                          {stu.remaining.toLocaleString('tr-TR')} TL
                        </strong>
                      </div>
                    </div>

                    {rolePermissions.canEditFinancials &&
                      onCollectStudentInstallment && (
                        <button
                          type="button"
                          onClick={() =>
                            onCollectStudentInstallment(
                              institution.id,
                              stu,
                              stu.remaining
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-emerald-400"
                        >
                          <Receipt className="h-3 w-3" />
                          <span>Tamamını Tahsil Et</span>
                        </button>
                      )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {rolePermissions.canEditFinancials && (
            <form
              onSubmit={handleAccountingSubmit}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800/70 bg-[#080d1a] p-3.5 md:grid-cols-6"
            >
              <select
                value={accType}
                onChange={(e) => setAccType(e.target.value)}
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="Gelir">Gelir (+)</option>
                <option value="Gider">Gider (-)</option>
              </select>
              <input
                type="text"
                value={accCategory}
                onChange={(e) => setAccCategory(e.target.value)}
                placeholder="Kategori (Taksit, Kira...)"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <select
                value={accBranch}
                onChange={(e) => setAccBranch(e.target.value)}
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {validBranches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={accDesc}
                onChange={(e) => setAccDesc(e.target.value)}
                placeholder="Açıklama"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="number"
                value={accAmount}
                onChange={(e) => setAccAmount(e.target.value)}
                placeholder="Tutar (TL)"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Makbuz / Kayıt Ekle</span>
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080d1a] text-slate-400">
                <tr>
                  <th className="px-4 py-3">Makbuz No</th>
                  <th className="px-4 py-3">Tarih</th>
                  <th className="px-4 py-3">Tür</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Şube</th>
                  <th className="px-4 py-3">Açıklama</th>
                  <th className="px-4 py-3">Tutar</th>
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]">
                {accounting.map((item) => {
                  const isIncome = item.type === 'Gelir';
                  return (
                    <tr key={item.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3 font-mono text-[11px] font-semibold text-indigo-300">
                        {item.receiptNo || 'MKB-2026-0400'}
                      </td>
                      <td className="px-4 py-3 text-slate-400">{item.date}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isIncome
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {item.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-200">{item.category}</td>
                      <td className="px-4 py-3 text-slate-300">{item.branch}</td>
                      <td className="px-4 py-3 text-slate-300">
                        {item.description}
                      </td>
                      <td
                        className={`px-4 py-3 font-bold ${
                          isIncome ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {Number(item.amount).toLocaleString('tr-TR')} TL
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onRemoveAccounting(institution.id, item.id)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* GÜNLÜK DEVAMSIZLIK & HIZLI YOKLAMA */}
      {tab === 'attendance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-[#080d1a] p-3.5">
              <div className="text-[11px] text-slate-400">
                Seçili Gün ({attendanceDate} • {selectedDayName})
              </div>
              <div className="mt-1 text-lg font-bold text-white">
                {dailyScheduledLessons.length} Planlı Ders
              </div>
              <div className="mt-0.5 text-[11px] text-indigo-300">
                {dailyScheduledLessons[0]?.title || 'Genel Oturum Aktif'}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
              <div className="text-[11px] text-emerald-300">Bugün Katılan</div>
              <div className="mt-1 text-xl font-bold text-emerald-400">
                {dailyPresentCount} Öğrenci
              </div>
              <div className="mt-0.5 text-[11px] text-emerald-200/70">
                Paket ders sayacından otomatik düşer
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5">
              <div className="text-[11px] text-amber-300">Bugün Geç Kalan</div>
              <div className="mt-1 text-xl font-bold text-amber-400">
                {dailyLateCount} Öğrenci
              </div>
              <div className="mt-0.5 text-[11px] text-amber-200/70">
                Gecikmeli yoklama kaydı
              </div>
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-rose-300">
                <span>Bugün Gelmeyen</span>
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              </div>
              <div className="mt-1 text-xl font-bold text-rose-400">
                {dailyAbsentCount} Öğrenci
              </div>
              <div className="mt-0.5 text-[11px] text-rose-200/80">
                {dailyAbsentCount} veliye otomatik bildirim iletildi
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/25 bg-[#080d1a] p-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Günlük Yoklama Tarihi ({selectedDayName})
                </label>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setAttendanceDate(nextDate);
                    const nextDay = getDayNameFromDate(nextDate);
                    const dayLesson = lessons.find((l) => l.day === nextDay);
                    if (dayLesson) {
                      setSelectedAttendanceLesson(dayLesson.title);
                    }
                  }}
                  className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Yoklama Alınacak Ders Oturumu
                </label>
                <select
                  value={selectedAttendanceLesson}
                  onChange={(e) => setSelectedAttendanceLesson(e.target.value)}
                  className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-1.5 text-xs font-medium text-white focus:border-indigo-500 focus:outline-none"
                >
                  {(institution.lessons || []).map((l) => (
                    <option key={l.id} value={l.title}>
                      [{l.day} {l.time}] {l.title} ({l.branch})
                    </option>
                  ))}
                  <option value="Genel Ders Oturumu">Genel Ders Oturumu</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
              <BellRing className="h-4 w-4 shrink-0 text-rose-400" />
              <span>
                <strong>"Gelmedi"</strong> seçildiğinde veliye otomatik bildirim
                gider; <strong>"Katıldı"</strong> seçildiğinde öğrencinin kalan
                paket ders hakkı güncellenir.
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080d1a] text-slate-400">
                <tr>
                  <th className="px-4 py-3">Öğrenci</th>
                  <th className="px-4 py-3">Sınıf & Şube</th>
                  <th className="px-4 py-3">Veli İletişim</th>
                  <th className="px-4 py-3">Günlük Durum ({attendanceDate})</th>
                  <th className="px-4 py-3 text-right">
                    Tek Tıkla Günlük Yoklama (3 Buton)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]">
                {students.map((stu) => {
                  const currentAtt = getStudentTodayStatus(stu);
                  const status = currentAtt?.status;

                  return (
                    <tr key={stu.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3 font-semibold text-white">
                        {stu.name}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {stu.grade} •{' '}
                        <span className="text-indigo-300">{stu.branch}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-400" />
                          {stu.parentPhone || '05XX XXX XX XX'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {status ? (
                          <div className="flex flex-col gap-0.5">
                            <span
                              className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                status === 'Katıldı'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : status === 'Geç Kaldı'
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {status}
                            </span>
                            {currentAtt?.parentNotified && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-rose-300">
                                <BellRing className="h-2.5 w-2.5" />
                                Veliye bildirim gönderildi
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            Henüz işaretlenmedi
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {rolePermissions.canEditAttendance ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onQuickMarkAttendance(institution.id, {
                                  student: stu,
                                  status: 'Katıldı',
                                  lessonTitle:
                                    selectedAttendanceLesson ||
                                    'Genel Ders Oturumu',
                                  date: attendanceDate,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                status === 'Katıldı'
                                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25'
                                  : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500 hover:text-slate-950'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Katıldı</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onQuickMarkAttendance(institution.id, {
                                  student: stu,
                                  status: 'Geç Kaldı',
                                  lessonTitle:
                                    selectedAttendanceLesson ||
                                    'Genel Ders Oturumu',
                                  date: attendanceDate,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                status === 'Geç Kaldı'
                                  ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/25'
                                  : 'border border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-400 hover:text-slate-950'
                              }`}
                            >
                              <Clock className="h-3.5 w-3.5" />
                              <span>Geç Kaldı</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onQuickMarkAttendance(institution.id, {
                                  student: stu,
                                  status: 'Gelmedi',
                                  lessonTitle:
                                    selectedAttendanceLesson ||
                                    'Genel Ders Oturumu',
                                  date: attendanceDate,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                status === 'Gelmedi'
                                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                                  : 'border border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-600 hover:text-white'
                              }`}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Gelmedi</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            Salt-Okunur
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-300">
                {attendanceHistoryFilter === 'DAILY'
                  ? `${attendanceDate} (${selectedDayName}) Günlük Yoklama & Devamsızlık Listesi (${dailyAttendanceRecords.length})`
                  : `Tüm Tarihlerin Yoklama & Devamsızlık Geçmişi (${attendance.length})`}
              </div>

              <div className="inline-flex rounded-lg border border-slate-800 bg-[#080d1a] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAttendanceHistoryFilter('DAILY')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    attendanceHistoryFilter === 'DAILY'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sadece Seçili Gün ({dailyAttendanceRecords.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAttendanceHistoryFilter('ALL')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    attendanceHistoryFilter === 'ALL'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Tüm Geçmiş ({attendance.length})
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#080d1a] text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Tarih</th>
                    <th className="px-4 py-2.5">Öğrenci</th>
                    <th className="px-4 py-2.5">Şube</th>
                    <th className="px-4 py-2.5">Ders</th>
                    <th className="px-4 py-2.5">Durum</th>
                    <th className="px-4 py-2.5">Veli Bildirimi / Not</th>
                    <th className="px-4 py-2.5 text-right">Sil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]">
                  {displayedAttendanceHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-2.5 text-slate-400">{item.date}</td>
                      <td className="px-4 py-2.5 font-medium text-white">
                        {item.studentName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">{item.branch}</td>
                      <td className="px-4 py-2.5 text-slate-300">
                        {item.lessonTitle}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            item.status === 'Katıldı'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : item.status === 'Geç Kaldı'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">
                        {item.parentNotified && (
                          <span className="mr-1.5 inline-flex items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                            <BellRing className="h-2.5 w-2.5" />
                            Veli Bildirildi
                          </span>
                        )}
                        {item.note}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {rolePermissions.canEditAttendance ? (
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveAttendance(institution.id, item.id)
                            }
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DENEME SINAVLARI */}
      {tab === 'exams' && (
        <div className="space-y-4">
          {rolePermissions.canEditExams ? (
            <form
              onSubmit={handleExamSubmit}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800/70 bg-[#080d1a] p-3.5 md:grid-cols-6"
            >
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Deneme Sınavı Adı *"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={examStudent}
                onChange={(e) => setExamStudent(e.target.value)}
                placeholder="Öğrenci Adı"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <select
                value={examBranch}
                onChange={(e) => setExamBranch(e.target.value)}
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {validBranches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                value={examSubject}
                onChange={(e) => setExamSubject(e.target.value)}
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
                value={examScore}
                onChange={(e) => setExamScore(e.target.value)}
                placeholder="Net / Puan (Örn: 32.5 Net)"
                className="rounded-lg border border-slate-800 bg-[#0d1428] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Sonuç Ekle</span>
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-slate-800/70 bg-[#080d1a] px-3.5 py-2.5 text-xs text-slate-400">
              <Lock className="h-3.5 w-3.5 text-indigo-400" />
              <span>Deneme sınavı sonuçları bu rolde salt-okunur görüntülenir.</span>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080d1a] text-slate-400">
                <tr>
                  <th className="px-4 py-3">Tarih</th>
                  <th className="px-4 py-3">Deneme Sınavı</th>
                  <th className="px-4 py-3">Öğrenci</th>
                  <th className="px-4 py-3">Şube</th>
                  <th className="px-4 py-3">Branş</th>
                  <th className="px-4 py-3">Sonuç</th>
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]">
                {exams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-900/50">
                    <td className="px-4 py-3 text-slate-400">{ex.date}</td>
                    <td className="px-4 py-3 font-medium text-white">{ex.examTitle}</td>
                    <td className="px-4 py-3 text-slate-300">{ex.studentName}</td>
                    <td className="px-4 py-3 text-slate-300">{ex.branch}</td>
                    <td className="px-4 py-3 text-indigo-300">{ex.subject}</td>
                    <td className="px-4 py-3 font-bold text-emerald-400">{ex.score}</td>
                    <td className="px-4 py-3 text-right">
                      {rolePermissions.canEditExams ? (
                        <button
                          type="button"
                          onClick={() => onRemoveExam(institution.id, ex.id)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500">Salt-Okunur</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
