import React, { useEffect, useState, useMemo } from 'react';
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
  X,
  RefreshCw,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '../contexts/ToastContext';
import { studentSchema } from '../utils/validationSchemas';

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
  const toast = useToast();
  const [tab, setTab] = useState(forcedTab || 'students');
  const [scheduleViewMode, setScheduleViewMode] = useState('weekly');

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

  const studentForm = useForm({
    resolver: zodResolver(studentSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      grade: '12. Sınıf',
      branch: resolveDefaultBranch(),
      parentPhone: '',
      packageName: 'TYT-AYT Paket',
      subject: (institution.subjects && institution.subjects[0]) || 'Matematik',
      teacherId: '',
      totalLessons: 32,
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      fee: 30000,
      paid: 15000,
    },
  });

  // Branş değişince öğretmeni sıfırla
  const watchedSubject = studentForm.watch('subject');
  useEffect(() => {
    if (watchedSubject) {
      const firstTeacher = (institution.teachers || []).find(
        (t) => t.subject === watchedSubject
      );
      studentForm.setValue('teacherId', firstTeacher?.id || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedSubject]);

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

  const [mkStudent, setMkStudent] = useState(
    (institution.students && institution.students[0]?.name) || ''
  );
  const [mkOriginalLesson, setMkOriginalLesson] = useState(
    (institution.lessons && institution.lessons[0]?.title) || 'Haftalık Ders'
  );
  const [mkDay, setMkDay] = useState('Cuma');
  const [mkTime, setMkTime] = useState('17:00 - 18:30');
  const [mkReason, setMkReason] = useState('');

  const [accType, setAccType] = useState('Gelir');
  const [accCategory, setAccCategory] = useState('Öğrenci Taksiti');
  const [accDesc, setAccDesc] = useState('');
  const [accBranch, setAccBranch] = useState(resolveDefaultBranch);
  const [accAmount, setAccAmount] = useState(5000);

  const [selectedAttendanceLesson, setSelectedAttendanceLesson] = useState('');
  const [attendanceStatuses, setAttendanceStatuses] = useState({});
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [attendanceHistoryFilter, setAttendanceHistoryFilter] = useState('DAILY');
  const [selectedHistoryStudent, setSelectedHistoryStudent] = useState('');
  const [attendanceModalStudent, setAttendanceModalStudent] = useState(null);

  const [examTitle, setExamTitle] = useState('');
  const [examStudent, setExamStudent] = useState('');
  const [examBranch, setExamBranch] = useState(resolveDefaultBranch);
  const [examSubject, setExamSubject] = useState(
    (institution.subjects && institution.subjects[0]) || 'Matematik'
  );
  const [examScore, setExamScore] = useState('');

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

  useEffect(() => {
    const targetBranch = resolveDefaultBranch();
    studentForm.setValue('branch', targetBranch);
    if (institution.subjects && institution.subjects.length > 0) {
      studentForm.setValue('subject', institution.subjects[0]);
    }
    if (institution.teachers && institution.teachers.length > 0) {
      const firstMatch = institution.teachers.find(
        (t) => t.subject === (institution.subjects?.[0] || 'Matematik')
      );
      studentForm.setValue('teacherId', firstMatch?.id || institution.teachers[0].id);
    }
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
      setExamStudent(institution.students[0].name);
    } else {
      setMkStudent('');
      setExamStudent('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [institution.id, institution.activeBranch, institution.subjects, institution.teachers, branchFilter]);

  const q = (searchQuery || '').trim().toLowerCase();

 // 🔥 ESNEK ŞUBE EŞLEŞTİRME (App.jsx ile aynı mantık)
const normalizeBranch = (v) => String(v || '').trim().toLowerCase();

// 🔥 ESNEK ŞUBE EŞLEŞTİRME (App.jsx ile aynı mantık)
const normBranch = (v) => String(v || '').trim().toLowerCase();

const matchesBranch = (itemBranch) => {
  if (branchFilter === 'ALL' || !branchFilter) return true;
  if (!itemBranch) return true; // branch boşsa gizleme
  const ib = normBranch(itemBranch);
  const tb = normBranch(branchFilter);
  if (ib === tb) return true;
  return ib.split(' ')[0] === tb.split(' ')[0];
};


  const matchesSearch = (values) =>
    !q
      ? true
      : values
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));

  const students = useMemo(
    () =>
      (institution.students || []).filter(
        (s) =>
          matchesBranch(s.branch) &&
          matchesSearch([
            s.name,
            s.grade,
            s.branch,
            s.packageName,
            s.parentPhone,
            s.status,
            s.subject,
            s.teacherName,
          ])
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [institution.students, branchFilter, searchQuery]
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

  // 🔥 Rol + Şube bazlı, formlarda kullanılacak öğrenci listesi
  // App.jsx içindeki filteredInstitution.students zaten Veli için tek kişi,
  // Öğretmen için kendi öğrencileri, Yönetici için şube filtresine göre gelir.
  // institution.students zaten App.jsx tarafından rol + şube bazlı filtrelenmiş gelir.
// Burada tekrar filtrelemek veri kaybettiriyor.
const eligibleStudents = useMemo(() => {
  return institution.students || [];
}, [institution.students]);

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

  const [selectedStudentBranches, setSelectedStudentBranches] = useState(
    [resolveDefaultBranch()]
  );
  const [selectedStudentTeachers, setSelectedStudentTeachers] = useState([]);

  const toggleStudentBranch = (b) =>
    setSelectedStudentBranches((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );

  const toggleStudentTeacher = (id) =>
    setSelectedStudentTeachers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const handleStudentSubmit = studentForm.handleSubmit((data) => {
    if (!rolePermissions.canEditStudents) return;

    const chosenBranches =
      selectedStudentBranches.length > 0
        ? selectedStudentBranches
        : [resolveDefaultBranch()];
    const chosenBranch = chosenBranches.join(', ');

    const selectedTeachers = (institution.teachers || []).filter((t) =>
      selectedStudentTeachers.includes(t.id)
    );
    const teacherIds = selectedTeachers.map((t) => t.id);
    const teacherNames = selectedTeachers.map((t) => t.name).join(', ');

    onAddStudent(institution.id, {
      id: `stu-${Date.now()}`,
      name: data.name.trim(),
      grade: data.grade.trim() || '11. Sınıf',
      branch: chosenBranch,
      packageName: data.packageName.trim() || 'Standart Paket',
      totalLessons: Number(data.totalLessons) || 32,
      usedLessons: 0,
      makeupCredits: 2,
      dueDate: data.dueDate || todayIso,
      parentPhone: data.parentPhone.trim(),
      fee: Number(data.fee) || 0,
      paid: Number(data.paid) || 0,
      subject: data.subject,
      teacherId: teacherIds.join(', '),
      teacherName: teacherNames || 'Atanmadı',
      status:
        Number(data.paid) >= Number(data.fee) && Number(data.fee) > 0
          ? 'Tamamlandı'
          : 'Aktif',
    });

    studentForm.reset({
      name: '',
      grade: '12. Sınıf',
      parentPhone: '',
      packageName: 'TYT-AYT Paket',
      subject: (institution.subjects && institution.subjects[0]) || 'Matematik',
      totalLessons: 32,
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      fee: 30000,
      paid: 15000,
    });
  });

  const handleLessonSubmit = (e) => {
    e.preventDefault();
    if (!lessonTitle.trim() || !rolePermissions.canEditLessons) return;
    const chosenBranch = validBranches.includes(lessonBranch)
      ? lessonBranch
      : resolveDefaultBranch();
    const cleanTeacher = lessonTeacher.trim() || 'Öğretmen';
    const cleanTime = lessonTime.trim() || '17:00 - 18:30';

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
    const matchedStu = eligibleStudents.find((s) => s.name === mkStudent);
    if (!matchedStu) return;
    const matchedLesson = (institution.lessons || []).find(
      (l) => l.title === mkOriginalLesson
    );

    onAddMakeupRequest(institution.id, {
      id: `mk-${Date.now()}`,
      createdAt: todayIso,
      studentId: matchedStu?.id || '',
      studentName: matchedStu.name,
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

  // 🔥 DENEME SINAVI KAYDI: Sadece yetkili listedeki öğrenci seçilebilir
  const handleExamSubmit = (e) => {
    e.preventDefault();
    if (!examTitle.trim() || !rolePermissions.canEditExams) return;

    const cleanStudentName =
      examStudent.trim() ||
      eligibleStudents[0]?.name ||
      '';

    const matchedStudent = eligibleStudents.find(
      (s) => s.name === cleanStudentName
    );

    if (!matchedStudent) {
      return;
    }

    const chosenBranch = matchedStudent.branch || (validBranches.includes(examBranch)
      ? examBranch
      : resolveDefaultBranch());

    onAddExam(institution.id, {
      id: `exa-${Date.now()}`,
      date: todayIso,
      examTitle: examTitle.trim(),
      studentName: matchedStudent.name,
      branch: chosenBranch,
      subject:
        examSubject ||
        (institution.subjects && institution.subjects[0]) ||
        'Matematik',
      score: examScore.trim() || '25.0 Net',
    });
    setExamTitle('');
    setExamStudent(eligibleStudents[0]?.name || '');
    setExamScore('');
  };

  const getStudentTodayStatus = (student) => {
    const activeLesson = selectedAttendanceLesson || 'Genel Ders Oturumu';
    const found = (institution.attendance || []).find(
      (a) =>
        a.date === attendanceDate &&
        a.studentId === student.id &&
        a.lessonTitle === activeLesson
    );
    return found ? found.status : null;
  };

  useEffect(() => {
    if (!selectedAttendanceLesson) {
      setAttendanceStatuses({});
      return;
    }
    const activeLesson = selectedAttendanceLesson || 'Genel Ders Oturumu';
    const next = {};
    (students || []).forEach((s) => {
      const existing = (institution.attendance || []).find(
        (a) =>
          a.date === attendanceDate &&
          a.studentId === s.id &&
          a.lessonTitle === activeLesson
      );
      next[s.id] = existing ? existing.status : 'Katıldı';
    });
    setAttendanceStatuses(next);
  }, [selectedAttendanceLesson, attendanceDate, students, institution.attendance]);

  const handleSaveAttendance = () => {
    if (!selectedAttendanceLesson) {
      toast.error('Lütfen bir ders seçin.');
      return;
    }
    const activeLesson = selectedAttendanceLesson || 'Genel Ders Oturumu';
    const targetDate = attendanceDate || new Date().toISOString().slice(0, 10);

    (students || []).forEach((student) => {
      const status = attendanceStatuses[student.id] || 'Katıldı';
      const existingIdx = (institution.attendance || []).findIndex(
        (a) =>
          a.date === targetDate &&
          a.studentId === student.id &&
          a.lessonTitle === activeLesson
      );

      const newRecord = {
        id:
          existingIdx >= 0
            ? institution.attendance[existingIdx].id
            : `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        date: targetDate,
        studentId: student.id,
        studentName: student.name,
        branch: student.branch || institution.activeBranch,
        lessonTitle: activeLesson,
        status,
        parentNotified: status === 'Gelmedi',
        note: status === 'Gelmedi'
          ? `Veliye otomatik SMS/bildirim gönderildi (${student.parentPhone || 'Kayıtlı Veli Numarası'})`
          : status === 'Geç Kaldı'
          ? 'Derse geç katılım işlendi'
          : 'Derse katılım sağladı',
      };

      onAddAttendance(institution.id, newRecord);
    });

    const absentCount = Object.values(attendanceStatuses).filter(
      (s) => s === 'Gelmedi'
    ).length;
    if (absentCount > 0) {
      toast.warning(
        `${absentCount} öğrenci "Gelmedi" olarak işaretlendi — velilere otomatik bildirim gönderildi!`
      );
    } else {
      toast.success(`Tüm öğrenciler için yoklama kaydedildi (${targetDate}).`);
    }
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
    <div className="rounded-2xl border border-slate-800/80 bg-[#0b1020]/30 backdrop-blur-md p-6 shadow-xl">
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
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm px-3 py-1.5">
            <Filter className="h-3.5 w-3.5 text-indigo-400" />
            <span className="text-slate-400">Şube:</span>
            <select
              value={branchFilter}
              onChange={(e) => onBranchFilterChange(e.target.value)}
              className="bg-transparent font-semibold text-white focus:outline-none"
            >
              <option value="ALL" className="bg-[#0d1428]/25 backdrop-blur-sm">
                Tüm Şubeler ({validBranches.length})
              </option>
              {validBranches.map((branch) => (
                <option key={branch} value={branch} className="bg-[#0d1428]/25 backdrop-blur-sm">
                  {branch}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm px-3 py-2">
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

      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('students')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'students'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm text-slate-400 hover:text-white'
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
              : 'border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm text-slate-400 hover:text-white'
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
                : 'border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm text-slate-400 hover:text-white'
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
              : 'border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm text-slate-400 hover:text-white'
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
              : 'border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm text-slate-400 hover:text-white'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>Deneme Sınavları ({exams.length})</span>
        </button>
      </div>

      {tab === 'students' && (
        <div className="space-y-4">
          {rolePermissions.canEditStudents ? (
            <form
              onSubmit={handleStudentSubmit}
              className="space-y-3 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Öğrenci Ad Soyad *
                  </label>
                  <input
                    type="text"
                    {...studentForm.register('name')}
                    placeholder="Örn: Ali Veli"
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      studentForm.formState.errors.name
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  />
                  {studentForm.formState.errors.name && (
                    <p className="mt-1 text-[10px] text-rose-400">
                      {studentForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Sınıf
                  </label>
                  <input
                    type="text"
                    {...studentForm.register('grade')}
                    placeholder="12. Sınıf"
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      studentForm.formState.errors.grade
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  />
                  {studentForm.formState.errors.grade && (
                    <p className="mt-1 text-[10px] text-rose-400">
                      {studentForm.formState.errors.grade.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Veli Telefonu
                  </label>
                  <input
                    type="text"
                    {...studentForm.register('parentPhone')}
                    placeholder="05XX..."
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      studentForm.formState.errors.parentPhone
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  />
                  {studentForm.formState.errors.parentPhone && (
                    <p className="mt-1 text-[10px] text-rose-400">
                      {studentForm.formState.errors.parentPhone.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Paket Adı
                  </label>
                  <input
                    type="text"
                    {...studentForm.register('packageName')}
                    placeholder="TYT-AYT Paket"
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      studentForm.formState.errors.packageName
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  />
                  {studentForm.formState.errors.packageName && (
                    <p className="mt-1 text-[10px] text-rose-400">
                      {studentForm.formState.errors.packageName.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Ders (Branş)
                  </label>
                  <select
                    {...studentForm.register('subject')}
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none ${
                      studentForm.formState.errors.subject
                        ? 'border-rose-500'
                        : 'border-slate-800 focus:border-indigo-500'
                    }`}
                  >
                    {(institution.subjects || ['Matematik']).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                  {studentForm.formState.errors.subject && (
                    <p className="mt-1 text-[10px] text-rose-400">
                      {studentForm.formState.errors.subject.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Branş / Şube <span className="text-slate-500">(birden fazla seçilebilir)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {validBranches.map((b) => {
                      const active = selectedStudentBranches.includes(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => toggleStudentBranch(b)}
                          className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                            active
                              ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                              : 'border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {b}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Öğretmenler <span className="text-slate-500">(birden fazla seçilebilir)</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(institution.teachers || [])
                    .filter(
                      (t) =>
                        !studentForm.watch('subject') ||
                        t.subject === studentForm.watch('subject')
                    )
                    .map((t) => {
                      const active = selectedStudentTeachers.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleStudentTeacher(t.id)}
                          className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                            active
                              ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                              : 'border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {t.name} ({t.subject})
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Toplam Ders
                  </label>
                  <input
                    type="number"
                    min="1"
                    {...studentForm.register('totalLessons')}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                  {studentForm.formState.errors.totalLessons && (
                    <p className="mt-1 text-[10px] text-rose-400">
                      {studentForm.formState.errors.totalLessons.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Vade Tarihi
                  </label>
                  <input
                    type="date"
                    {...studentForm.register('dueDate')}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                  {studentForm.formState.errors.dueDate && (
                    <p className="mt-1 text-[10px] text-rose-400">
                      {studentForm.formState.errors.dueDate.message}
                    </p>
                  )}
                </div>

                {rolePermissions.canViewFinancials ? (
                  <>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        Toplam Ücret (TL)
                      </label>
                      <input
                        type="number"
                        {...studentForm.register('fee')}
                        placeholder="30000"
                        className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                          studentForm.formState.errors.fee
                            ? 'border-rose-500'
                            : 'border-slate-800 focus:border-indigo-500'
                        }`}
                      />
                      {studentForm.formState.errors.fee && (
                        <p className="mt-1 text-[10px] text-rose-400">
                          {studentForm.formState.errors.fee.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        Peşinat (TL)
                      </label>
                      <input
                        type="number"
                        {...studentForm.register('paid')}
                        placeholder="15000"
                        className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                          studentForm.formState.errors.paid
                            ? 'border-rose-500'
                            : 'border-slate-800 focus:border-indigo-500'
                        }`}
                      />
                      {studentForm.formState.errors.paid && (
                        <p className="mt-1 text-[10px] text-rose-400">
                          {studentForm.formState.errors.paid.message}
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-[11px] text-slate-500">
                    Ücret gizli
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50 whitespace-nowrap"
                disabled={studentForm.formState.isSubmitting}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Öğrenci Ekle</span>
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm px-3.5 py-2.5 text-xs text-slate-400">
              <Lock className="h-3.5 w-3.5 text-indigo-400" />
              <span>Bu rolde öğrenci ekleme yetkiniz yok. Sadece listeyi görüntüleyebilirsiniz.</span>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full text-left text-xs min-w-[950px]">
              <thead className="bg-[#080d1a]/25 backdrop-blur-sm text-slate-400">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Öğrenci & Sınıf</th>
                  <th className="px-4 py-3 whitespace-nowrap">Veli Bilgisi</th>
                  <th className="px-4 py-3 whitespace-nowrap">Branş & Öğretmen</th>
                  <th className="px-4 py-3 whitespace-nowrap">Paket & Kalan Ders</th>
                  <th className="px-4 py-3 whitespace-nowrap text-center">Telafi Hakkı</th>
                  {rolePermissions.canViewFinancials && (
                    <th className="px-4 py-3 whitespace-nowrap">Aidat & Vade Durumu</th>
                  )}
                  <th className="px-4 py-3 text-right whitespace-nowrap">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]/30 backdrop-blur-md">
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
                        <div className="font-semibold text-white whitespace-nowrap">{stu.name}</div>
                        <div className="text-[11px] text-slate-400 whitespace-nowrap">
                          {stu.grade} •{' '}
                          <span className="text-indigo-300">{stu.branch}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-emerald-400" />
                          {stu.parentPhone || 'Belirtilmedi'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                        <div className="font-semibold text-indigo-300">
                          {stu.subject || 'Belirtilmedi'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {stu.teacherName || 'Öğretmen atanmadı'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-indigo-300 whitespace-nowrap">
                          {stu.packageName}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] whitespace-nowrap">
                          <span className="font-bold text-emerald-400">
                            Kalan: {remainingL} ders
                          </span>
                          <span className="text-slate-500">
                            ({usedL}/{totalL})
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-indigo-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center justify-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 whitespace-nowrap">
                          <RefreshCw className="h-3 w-3" />
                          {Number(stu.makeupCredits ?? 2)} Hak
                        </span>
                      </td>
                      {rolePermissions.canViewFinancials && (
                        <td className="px-4 py-3 whitespace-nowrap">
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
                        <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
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
                                <span>Tahsil Et</span>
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

      {tab === 'lessons' && (
        <div className="space-y-6">
          {rolePermissions.canEditLessons && (
            <form
              onSubmit={handleLessonSubmit}
              className="space-y-3 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm p-4"
            >
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
                <div>
                  <input
                    type="text"
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="Ders Başlığı *"
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      lessonTitle.trim() ? '' : 'border-rose-500'
                    }`}
                  />
                  {lessonConflictWarn && (
                    <p className="mt-1 text-[10px] text-rose-400">
                      {lessonConflictWarn}
                    </p>
                  )}
                </div>

                <div>
                  <select
                    value={lessonSubject}
                    onChange={(e) => setLessonSubject(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    {(institution.subjects || ['Matematik']).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={lessonBranch}
                    onChange={(e) => setLessonBranch(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    {validBranches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={lessonDay}
                    onChange={(e) => setLessonDay(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    {['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
                <div>
                  <select
                    value={lessonTeacher}
                    onChange={(e) => setLessonTeacher(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    {['', ...(institution.teachers || [])].map((t) => (
                      <option key={t.id || t.name || ''} value={t.id || t.name || ''}>
                        {t.name || t.subject || 'Öğretmen'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={lessonCapacity}
                    onChange={(e) => setLessonCapacity(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value={6}>6</option>
                    <option value={12}>12</option>
                    <option value={20}>20</option>
                    <option value={30}>30</option>
                  </select>
                </div>

                <div>
                  <input
                    type="text"
                    value={lessonTime}
                    onChange={(e) => setLessonTime(e.target.value)}
                    placeholder="Saat (17:00 - 18:30)"
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      lessonTime.trim() ? '' : 'border-rose-500'
                    }`}
                  />
                </div>

                <div>
                  <select
                    value={mkStudent}
                    onChange={(e) => setMkStudent(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="">Öğrenci Seçin</option>
                    {eligibleStudents.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.grade})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {lessonConflictWarn && (
                <div className="mt-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
                  {lessonConflictWarn}
                </div>
              )}

              <div className="mt-3">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                  disabled={studentForm.formState.isSubmitting}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Ders Ekle</span>
                </button>
              </div>
            </form>
          )}

          {(activeRole === 'Veli' || rolePermissions.canEditLessons || rolePermissions.canEditAttendance) &&
            onAddMakeupRequest &&
            eligibleStudents.length > 0 && (
              <form
                onSubmit={handleMakeupSubmit}
                className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4"
              >
                <h4 className="text-base font-bold text-amber-300">
                  Telafi Talebi Oluştur
                </h4>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
                  <div>
                    <select
                      value={mkStudent}
                      onChange={(e) => setMkStudent(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="">Öğrenci Seçin</option>
                      {eligibleStudents.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <select
                      value={mkOriginalLesson}
                      onChange={(e) => setMkOriginalLesson(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                    >
                      {lessons.length === 0 && (
                        <option value="Haftalık Ders">
                          Haftalık Ders (programda görünmüyor)
                        </option>
                      )}
                      {lessons.map((l) => (
                        <option key={l.id || l.title} value={l.title}>
                          {l.title} • {l.subject || 'Branş'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <select
                      value={mkDay}
                      onChange={(e) => setMkDay(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                    >
                      {['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={mkTime}
                      onChange={(e) => setMkTime(e.target.value)}
                      placeholder="Saat (17:00 - 18:30)"
                      className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={mkReason}
                  onChange={(e) => setMkReason(e.target.value)}
                  placeholder="Sebep (örn. mazeret, iş seyahati...)"
                  className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />

                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] text-slate-500">
                    Veli / Öğrenci için: talebi öğretmen ve yönetici onaya gönderir.
                    Öğretmen: öğretmen onayı otomatik, yönetici onayı bekler.
                  </p>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-amber-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Telafi Talebi Gönder</span>
                  </button>
                </div>
              </form>
            )}

          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-base font-bold text-white">Haftalık Ders Programı</h4>
              <div className="inline-flex items-center rounded-lg border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setScheduleViewMode('weekly')}
                  className={`rounded-md px-3 py-1.5 font-semibold transition ${
                    scheduleViewMode === 'weekly'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Haftalık Izgara
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleViewMode('list')}
                  className={`rounded-md px-3 py-1.5 font-semibold transition ${
                    scheduleViewMode === 'list'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Liste
                </button>
              </div>
            </div>

            {lessons.length === 0 && makeupRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm p-6 text-center text-sm text-slate-400">
                Henüz ders eklenmedi. Yukarıdaki formdan <strong className="text-indigo-300">Ders Ekle</strong> butonu ile ilk dersinizi ekleyin.
              </div>
            ) : scheduleViewMode === 'weekly' ? (
              <div className="overflow-x-auto rounded-xl border border-slate-800/80">
                <table className="w-full min-w-[900px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#080d1a]/25 backdrop-blur-sm">
                      <th className="border-b border-r border-slate-800 px-3 py-2.5 text-left font-semibold text-slate-400">
                        Saat
                      </th>
                      {DAYS_OF_WEEK.map((day) => (
                        <th
                          key={day}
                          className="border-b border-r border-slate-800 px-3 py-2.5 text-center font-semibold text-indigo-300 last:border-r-0"
                        >
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {uniqueTimeSlots.map((slot) => (
                      <tr key={slot} className="bg-[#0b1020]/30 backdrop-blur-md">
                        <td className="border-b border-r border-slate-800 px-3 py-2.5 font-semibold whitespace-nowrap text-slate-300">
                          {slot}
                        </td>
                        {DAYS_OF_WEEK.map((day) => {
                          const dayLessons = lessons.filter(
                            (l) =>
                              (l.day === day || getDayNameFromDate(l.day) === day) &&
                              (l.time || '17:00 - 18:30') === slot
                          );
                          return (
                            <td
                              key={day}
                              className="border-b border-r border-slate-800/70 px-2 py-2 align-top last:border-r-0"
                            >
                              <div className="space-y-1.5">
                                {dayLessons.map((l) => (
                                  <div
                                    key={l.id || `${l.title}-${l.day}-${l.time}`}
                                    className="group relative rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2"
                                  >
                                    <div className="flex items-start justify-between gap-1">
                                      <div className="min-w-0">
                                        <div className="truncate font-semibold text-indigo-200">
                                          {l.title}
                                        </div>
                                        <div className="truncate text-[10px] text-slate-400">
                                          {l.teacher || 'Öğretmen'} • {l.subject || 'Branş'}
                                        </div>
                                        <div className="mt-0.5 text-[10px] text-slate-500">
                                          {l.branch} • {l.capacity || 12} kapasite
                                        </div>
                                      </div>
                                      {rolePermissions.canEditLessons && onRemoveLesson && (
                                        <button
                                          type="button"
                                          onClick={() => onRemoveLesson(institution.id, l.id)}
                                          className="rounded p-0.5 text-slate-500 opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-400"
                                          title="Dersi Sil"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-800/80">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="bg-[#080d1a]/25 backdrop-blur-sm text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Ders</th>
                      <th className="px-4 py-3">Branş</th>
                      <th className="px-4 py-3">Şube</th>
                      <th className="px-4 py-3">Gün</th>
                      <th className="px-4 py-3">Saat</th>
                      <th className="px-4 py-3">Öğretmen</th>
                      <th className="px-4 py-3 text-center">Kapasite</th>
                      {rolePermissions.canEditLessons && onRemoveLesson && (
                        <th className="px-4 py-3 text-right">İşlem</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]/30 backdrop-blur-md">
                    {lessons.map((l) => (
                      <tr key={l.id || `${l.title}-${l.day}-${l.time}`} className="hover:bg-slate-900/50">
                        <td className="px-4 py-2.5 font-semibold text-white">{l.title}</td>
                        <td className="px-4 py-2.5 text-indigo-300">{l.subject || 'Branş'}</td>
                        <td className="px-4 py-2.5 text-slate-300">{l.branch}</td>
                        <td className="px-4 py-2.5 text-slate-300">{getDayNameFromDate(l.day)}</td>
                        <td className="px-4 py-2.5 text-slate-300">{l.time || '17:00 - 18:30'}</td>
                        <td className="px-4 py-2.5 text-slate-300">{l.teacher || 'Öğretmen'}</td>
                        <td className="px-4 py-2.5 text-center text-slate-300">
                          {l.enrolledCount || 0}/{l.capacity || 12}
                        </td>
                        {rolePermissions.canEditLessons && onRemoveLesson && (
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => onRemoveLesson(institution.id, l.id)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                              title="Dersi Sil"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {makeupRequests.length > 0 && (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
                <h5 className="mb-3 text-sm font-bold text-amber-300">
                  Telafi Talepleri ({makeupRequests.length})
                </h5>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-xs">
                    <thead className="text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Öğrenci</th>
                        <th className="px-3 py-2">Şube</th>
                        <th className="px-3 py-2">Öğretmen</th>
                        <th className="px-3 py-2">Ders</th>
                        <th className="px-3 py-2">Talep Günü/Saati</th>
                        <th className="px-3 py-2">Sebep</th>
                        <th className="px-3 py-2 text-center">Durum</th>
                        <th className="px-3 py-2 text-right">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {makeupRequests.map((m) => (
                        <tr key={m.id || `${m.studentName}-${m.requestedDay}`} className="hover:bg-slate-900/40">
                          <td className="px-3 py-2.5 font-semibold text-white">{m.studentName}</td>
                          <td className="px-3 py-2.5 text-slate-300">{m.branch}</td>
                          <td className="px-3 py-2.5 text-slate-300">{m.teacherName || 'Branş Öğretmeni'}</td>
                          <td className="px-3 py-2.5 text-indigo-300">{m.originalLesson}</td>
                          <td className="px-3 py-2.5 text-slate-300">
                            {m.requestedDay} {m.requestedTime}
                          </td>
                          <td className="px-3 py-2.5 text-slate-400">{m.reason}</td>
                          <td className="px-3 py-2.5 text-center">
                            {m.teacherApproval === 'Onaylandı' && m.adminApproval === 'Onaylandı' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" /> Onaylandı
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                <Clock className="h-3 w-3" /> Bekliyor
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              {canTeacherApproveMakeup && m.teacherApproval !== 'Onaylandı' && onApproveMakeupRequest && (
                                <button
                                  type="button"
                                  onClick={() => onApproveMakeupRequest(institution.id, m.id, 'teacher')}
                                  className="rounded bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950"
                                >
                                  Öğrt. Onay
                                </button>
                              )}
                              {canAdminApproveMakeup && m.adminApproval !== 'Onaylandı' && onApproveMakeupRequest && (
                                <button
                                  type="button"
                                  onClick={() => onApproveMakeupRequest(institution.id, m.id, 'admin')}
                                  className="rounded bg-indigo-500/15 px-2 py-1 text-[10px] font-semibold text-indigo-300 hover:bg-indigo-500 hover:text-slate-950"
                                >
                                  Yön. Onay
                                </button>
                              )}
                              {onRemoveMakeupRequest && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveMakeupRequest(institution.id, m.id)}
                                  className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'accounting' && rolePermissions.canViewFinancials && (
        <div className="space-y-6">
          {rolePermissions.canEditFinancials && (
            <form
              onSubmit={handleAccountingSubmit}
              className="space-y-3 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm p-4"
            >
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-6">
                <div>
                  <select
                    value={accType}
                    onChange={(e) => setAccType(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="Gelir">Gelir</option>
                    <option value="Gider">Gider</option>
                  </select>
                </div>

                <div>
                  <select
                    value={accCategory}
                    onChange={(e) => setAccCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="Öğrenci Taksiti">Öğrenci Taksiti</option>
                    <option value="Aidat">Aidat</option>
                    <option value="Kira">Kira</option>
                    <option value="Diğer">Diğer</option>
                  </select>
                </div>

                <div>
                  <input
                    type="text"
                    value={accDesc}
                    onChange={(e) => setAccDesc(e.target.value)}
                    placeholder="Açıklama"
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      accDesc.trim()
                        ? 'border-slate-800 focus:border-indigo-500'
                        : 'border-rose-500'
                    }`}
                  />
                </div>

                <div>
                  <select
                    value={accBranch}
                    onChange={(e) => setAccBranch(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    {validBranches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <input
                    type="number"
                    value={accAmount}
                    onChange={(e) => setAccAmount(Number(e.target.value))}
                    min={0}
                    placeholder="Tutar"
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      accAmount > 0
                        ? 'border-slate-800 focus:border-indigo-500'
                        : 'border-rose-500'
                    }`}
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                    disabled={studentForm.formState.isSubmitting}
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    <span>Kaydet</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="mt-4 p-4 rounded-lg bg-slate-800/50 border border-slate-800/30 text-sm">
            <h4 className="font-bold text-white mb-3">Muhasebe Kayıtları</h4>
            <p className="text-slate-400">
              Gelir ve gider kayıtları burada yönetilir. <span className="font-medium text-indigo-300">Muhasebe ekle</span> butonu ile yeni kayıt eklenebilir.
            </p>
            {accounting.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-700/50">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <span className="text-slate-400">Toplam Gelir:</span>
                  <strong className="text-emerald-400">{totalIncome.toLocaleString('tr-TR')} TL</strong>
                  <span className="text-slate-400"> | Toplam Gider:</span>
                  <strong className="text-rose-400">{totalExpense.toLocaleString('tr-TR')} TL</strong>
                </div>
                <div className="mt-2 sm:mt-0">
                  <span className="text-slate-400">Bakiye:</span>
                  <strong className="text-indigo-300 font-bold">{netBalance.toLocaleString('tr-TR')} TL</strong>
                </div>

                {/* 🔥 Tek tek muhasebe kayıtları (açıklamalarıyla) */}
                <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
                  {accounting
                    .slice()
                    .sort((x, y) => (y.createdAt || '').localeCompare(x.createdAt || ''))
                    .map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/50 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                a.type === 'Gelir'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {a.type}
                            </span>
                            <span className="truncate text-xs font-medium text-white">
                              {a.description}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[10px] text-slate-500">
                            {a.date} • {a.branch} • {a.receiptNo}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`text-xs font-bold ${
                              a.type === 'Gelir' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {Number(a.amount).toLocaleString('tr-TR')} TL
                          </span>
                          {rolePermissions.canEditFinancials && (
                            <button
                              type="button"
                              onClick={() => onRemoveAccounting(institution.id, a.id)}
                              className="text-slate-500 transition hover:text-rose-400"
                              title="Kaydı sil"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="space-y-6">
          {rolePermissions.canEditAttendance && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveAttendance();
              }}
              className="space-y-3 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm p-4"
            >
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
                <div>
                  <select
                    value={selectedAttendanceLesson}
                    onChange={(e) => setSelectedAttendanceLesson(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="">Ders Seçin</option>
                    {lessons.map((l) => (
                      <option key={l.id || l.title} value={l.title}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className={`w-full rounded-lg border bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none ${
                      attendanceDate ? '' : 'border-rose-500'
                    }`}
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={!selectedAttendanceLesson || students.length === 0}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Tümünü Kaydet</span>
                  </button>
                </div>
              </div>

              <div className="mt-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Durum Seçenekleri
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      (students || []).forEach((s) =>
                        setAttendanceStatuses((prev) => ({ ...prev, [s.id]: 'Katıldı' }))
                      )
                    }
                    className="flex-1 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-2 py-1.5 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-500/10"
                  >
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Hepsini Katıldı
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      (students || []).forEach((s) =>
                        setAttendanceStatuses((prev) => ({ ...prev, [s.id]: 'Gelmedi' }))
                      )
                    }
                    className="flex-1 rounded-lg border border-rose-500/30 bg-rose-500/5 px-2 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10"
                  >
                    <XCircle className="h-3 w-3 mr-1" />
                    Hepsini Gelmedi
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Yoklama İzgarası: Öğrenci × Durum */}
          <div className="mt-2 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm overflow-hidden">
            <div className="border-b border-slate-800/50 bg-[#0c1224]/50 px-4 py-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 text-indigo-400" />
                  <h4 className="font-bold text-white text-sm">
                    Öğrenci Bazlı Yoklama —{' '}
                    <span className="text-indigo-400">
                      {selectedAttendanceLesson || 'Ders Seçin'}
                    </span>{' '}
                    • {attendanceDate}
                  </h4>
                </div>
                <div className="text-xs text-slate-400">
                  {students.length} öğrenci
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800/50">
                    <th className="text-left px-4 py-3 text-slate-400 font-semibold text-[10px] uppercase tracking-wider">
                      Öğrenci
                    </th>
                    <th className="text-center px-4 py-3 text-slate-400 font-semibold text-[10px] uppercase tracking-wider">
                      Şube
                    </th>
                    <th className="text-center px-4 py-3 text-slate-400 font-semibold text-[10px] uppercase tracking-wider">
                      Durum
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {(students || []).map((student) => {
                    const currentStatus = attendanceStatuses[student.id] || 'Katıldı';
                    const statusColors = {
                      Katıldı: 'border-emerald-500/20 bg-emerald-500/5 text-emerald-400',
                      'Geç Kaldı': 'border-indigo-500/20 bg-indigo-500/5 text-indigo-400',
                      Gelmedi: 'border-rose-500/20 bg-rose-500/5 text-rose-400',
                    };
                    return (
                      <tr
                        key={student.id}
                        className="cursor-pointer transition"
                        onClick={() => setAttendanceModalStudent({ name: student.name, id: student.id })}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(30,41,59,0.3)')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '')}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex-shrink-0 h-8 w-8 rounded-full bg-[#0d1428]/25 backdrop-blur-sm border border-slate-700/50 flex items-center justify-center">
                              <Users className="h-4 w-4 text-slate-400" />
                            </div>
                            <div>
                              <div className="text-white font-medium text-sm">
                                {student.name}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {student.parentPhone || 'Veli numarası yok'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-700 text-[10px] font-medium text-slate-300">
                            {student.branch || institution.activeBranch || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {activeRole === 'Veli' ? (
                              <span
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border ${statusColors[currentStatus]}`}
                              >
                                {currentStatus === 'Katıldı' ? '✓ Katıldı' : currentStatus === 'Geç Kaldı' ? '≈ Geç' : '✗ Gelmedi'}
                              </span>
                            ) : (
                              ['Katıldı', 'Geç Kaldı', 'Gelmedi'].map((status) => (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAttendanceStatuses((prev) => ({
                                      ...prev,
                                      [student.id]: status,
                                    }));
                                  }}
                                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all duration-200 border ${
                                    currentStatus === status
                                      ? statusColors[status]
                                      : 'border-transparent bg-slate-800/50 text-slate-400 hover:bg-slate-700 hover:text-white'
                                  }`}
                                >
                                  {status === 'Katıldı' ? '✓ Katıldı' : status === 'Geç Kaldı' ? '≈ Geç' : '✗ Gelmedi'}
                                </button>
                              ))
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {activeRole !== 'Veli' && (
              <div className="border-t border-slate-800/50 bg-[#0c1224]/50 px-4 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      Özet
                    </span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-emerald-400 font-bold">
                        {Object.values(attendanceStatuses).filter((s) => s === 'Katıldı').length} Katıldı
                      </span>
                      <span className="text-indigo-400 font-bold">
                        {Object.values(attendanceStatuses).filter((s) => s === 'Geç Kaldı').length} Geç Kaldı
                      </span>
                      <span className="text-rose-400 font-bold">
                        {Object.values(attendanceStatuses).filter((s) => s === 'Gelmedi').length} Gelmedi
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-xs">
                      {students.length} öğrenci
                    </span>
                    <button
                      type="button"
                      disabled={!selectedAttendanceLesson || students.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600"
                      onClick={handleSaveAttendance}
                    >
                      Kaydet
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Geçmiş Kayıtlar Tablosu */}
          <div className="mt-4 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm overflow-hidden">
            <div className="border-b border-slate-800/50 bg-[#0c1224]/50 px-4 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-bold text-white text-sm">
                  <List className="h-4 w-4 mr-2 text-indigo-400" />
                  Yoklama Geçmişi
                </h4>
                <div className="flex gap-2">
                  <select
                    value={attendanceHistoryFilter}
                    onChange={(e) => setAttendanceHistoryFilter(e.target.value)}
                    className="rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2 py-1 text-xs text-white focus:outline-none"
                  >
                    <option value="DAILY">Günlük</option>
                    <option value="ALL">Tümü</option>
                  </select>
                  {activeRole !== 'Veli' && (
                    <select
                      value={selectedHistoryStudent}
                      onChange={(e) => setSelectedHistoryStudent(e.target.value)}
                      className="rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2 py-1 text-xs text-white focus:outline-none"
                    >
                      <option value="">Tüm Öğrenciler</option>
                      {(students || []).map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800/50">
                    <th className="text-left px-4 py-2.5 text-slate-400 font-semibold text-[10px] uppercase tracking-wider">
                      Tarih
                    </th>
                    <th className="text-left px-4 py-2.5 text-slate-400 font-semibold text-[10px] uppercase tracking-wider">
                      Ders
                    </th>
                    <th className="text-left px-4 py-2.5 text-slate-400 font-semibold text-[10px] uppercase tracking-wider">
                      Öğrenci
                    </th>
                    <th className="text-center px-4 py-2.5 text-slate-400 font-semibold text-[10px] uppercase tracking-wider">
                      Durum
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {(() => {
                    const records =
                      attendanceHistoryFilter === 'DAILY'
                        ? dailyAttendanceRecords
                        : attendance;
                    const filteredRecords =
                      selectedHistoryStudent && selectedHistoryStudent !== ''
                        ? records.filter((a) => a.studentName === selectedHistoryStudent)
                        : records;
                    if (filteredRecords.length === 0) {
                      return (
                        <tr>
                          <td colSpan="4" className="px-4 py-4 text-center text-slate-500 text-xs">
                            Henüz yoklama kaydı bulunmuyor.
                          </td>
                        </tr>
                      );
                    }
                    return filteredRecords.map((a) => (
                      <tr
                        key={`${a.date}-${a.studentId}-${a.lessonTitle}`}
                        className="hover:bg-slate-800/30 transition"
                      >
                        <td className="px-4 py-2.5 text-slate-300">{a.date}</td>
                        <td className="px-4 py-2.5 text-slate-300">
                          {a.lessonTitle}
                        </td>
                        <td className="px-4 py-2.5 text-slate-300">
                          {a.studentName}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-700 text-[10px] font-medium ${
                              a.status === 'Katıldı'
                                ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400'
                                : a.status === 'Geç Kaldı'
                                ? 'border-indigo-500/30 bg-indigo-500/5 text-indigo-400'
                                : 'border-rose-500/30 bg-rose-500/5 text-rose-400'
                            }`}
                          >
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DENEME SINAVLARI ==================== */}
      {tab === 'exams' && (
        <div className="space-y-4">
          {rolePermissions.canEditExams && (
            <form
              onSubmit={handleExamSubmit}
              className="space-y-2.5 rounded-xl border border-slate-800/70 bg-[#080d1a]/25 backdrop-blur-sm p-3.5"
            >
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-6">
                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="Deneme Sınavı Adı *"
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* 🔥 ÖĞRENCİ SEÇİMİ: Sadece yetkili/rol bazlı öğrenciler */}
                <div>
                  <select
                    value={examStudent}
                    onChange={(e) => setExamStudent(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Öğrenci Seçin</option>
                    {eligibleStudents.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={examBranch}
                    onChange={(e) => setExamBranch(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {validBranches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={examSubject}
                    onChange={(e) => setExamSubject(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {(institution.subjects || ['Matematik']).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={examScore}
                    onChange={(e) => setExamScore(e.target.value)}
                    placeholder="Net / Puan (Örn: 25.0 Net)"
                    className="w-full rounded-lg border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-2.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Ekle</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-[#080d1a]/25 backdrop-blur-sm text-slate-400">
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
              <tbody className="divide-y divide-slate-800/70 bg-[#0b1020]/30 backdrop-blur-md">
                {exams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-900/50">
                    <td className="px-4 py-3 text-slate-400">{ex.date}</td>
                    <td className="px-4 py-3 font-semibold text-white">{ex.examTitle}</td>
                    <td className="px-4 py-3 text-slate-200">{ex.studentName}</td>
                    <td className="px-4 py-3 text-indigo-300">{ex.branch}</td>
                    <td className="px-4 py-3 text-slate-300">{ex.subject}</td>
                    <td className="px-4 py-3 font-bold text-emerald-400">{ex.score}</td>
                    <td className="px-4 py-3 text-right">
                      {rolePermissions.canEditExams && (
                        <button
                          type="button"
                          onClick={() => onRemoveExam(institution.id, ex.id)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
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
      )}

      {/* Öğrenci Yoklama Geçmişi Modal */}
      {attendanceModalStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setAttendanceModalStudent(null)}
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setAttendanceModalStudent(null)}
          />
          <div
            className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-800 bg-[#0d1428]/25 backdrop-blur-sm px-4 py-3">
              <div className="flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">
                  {attendanceModalStudent.name} — Yoklama Geçmişi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAttendanceModalStudent(null)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const records = (institution.attendance || []).filter(
                (a) => a.studentName === attendanceModalStudent.name
              );
              if (records.length === 0) {
                return (
                  <div className="px-4 py-10 text-center text-sm text-slate-500">
                    Bu öğrenci için henüz yoklama kaydı bulunmuyor.
                  </div>
                );
              }
              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-800/50">
                        <th className="px-4 py-2.5 text-left text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Tarih</th>
                        <th className="px-4 py-2.5 text-left text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Ders</th>
                        <th className="px-4 py-2.5 text-left text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Şube</th>
                        <th className="px-4 py-2.5 text-center text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Durum</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {records.map((a) => (
                        <tr key={`${a.date}-${a.studentId}-${a.lessonTitle}`} className="hover:bg-slate-800/30 transition">
                          <td className="px-4 py-2.5 text-slate-300">{a.date}</td>
                          <td className="px-4 py-2.5 text-slate-300">{a.lessonTitle}</td>
                          <td className="px-4 py-2.5 text-slate-300">{a.branch || '—'}</td>
                          <td className="px-4 py-2.5 text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-medium ${
                                a.status === 'Katıldı'
                                  ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400'
                                  : a.status === 'Geç Kaldı'
                                  ? 'border-indigo-500/30 bg-indigo-500/5 text-indigo-400'
                                  : 'border-rose-500/30 bg-rose-500/5 text-rose-400'
                              }`}
                            >
                              {a.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}

            <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3">
              <span className="text-[11px] text-slate-500">
                Toplam {(institution.attendance || []).filter((a) => a.studentName === attendanceModalStudent.name).length} kayıt
              </span>
              <button
                type="button"
                onClick={() => setAttendanceModalStudent(null)}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-700"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}