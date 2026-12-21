import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  Users,
  GraduationCap,
  ClipboardCheck,
  CalendarCheck,
  CalendarDays,
  Wallet,
  MessageSquare,
  Settings,
  Search,
  Download,
  RotateCcw,
  Save,
  ShieldCheck,
  Layers,
  Lock,
  UserCheck,
  KeyRound,
} from 'lucide-react';
import { INITIAL_STATE } from './utils/initialData';
import { ROLE_CONFIG } from './utils/rolePermissions';
import { downloadInstitutionReportCSV } from './utils/exportCsv';
import InstitutionManager from './components/InstitutionManager';
import InstitutionDataPanel from './components/InstitutionDataPanel';
import ManagerRegistryPanel from './components/ManagerRegistryPanel';
import LoginModal from './components/LoginModal';
import {
  OverviewDashboard,
  TeachersPanel,
  MessagesPanel,
} from './components/RoleViews';
import { useDebouncedLocalStorage } from './hooks/useDebouncedLocalStorage';
import { hashPassword } from './utils/crypto';

const STORAGE_KEY = 'edupulse_admin_state_v7';

const NAV_ITEMS = [
  { id: 'overview', label: 'Genel Bakış', icon: LayoutGrid },
  { id: 'teachers', label: 'Öğretmenler & Branşlar', icon: Users },
  { id: 'students', label: 'Öğrenciler & Paketler', icon: GraduationCap },
  { id: 'exams', label: 'Sınav Notları', icon: ClipboardCheck },
  { id: 'attendance', label: 'Devamsızlık & Yoklama', icon: CalendarCheck },
  { id: 'schedule', label: 'Ders & Deneme Programı', icon: CalendarDays },
  { id: 'accounting', label: 'Muhasebe (Gelir/Gider)', icon: Wallet },
  { id: 'messages', label: 'Mesaj & Duyurular', icon: MessageSquare, badge: 2 },
  { id: 'settings', label: 'Yönetim & Ayarlar', icon: Settings },
];

const ROLES = [
  'Süper Yönetici',
  'Kurum Yöneticisi',
  'Şube Yöneticisi',
  'Personel',
  'Öğretmen',
  'Veli',
  'Öğrenci',
];

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          Array.isArray(parsed.institutions) &&
          parsed.institutions.length > 0
        ) {
          return {
            ...INITIAL_STATE,
            ...parsed,
            managers:
              Array.isArray(parsed.managers) && parsed.managers.length > 0
                ? parsed.managers
                : INITIAL_STATE.managers,
          };
        }
      }
    } catch {
      // Hatalı kayıt varsa varsayılan veriye dön
    }
    return INITIAL_STATE;
  });

  const [activeNav, setActiveNav] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const rolePermissions =
    ROLE_CONFIG[state.activeRole] || ROLE_CONFIG['Süper Yönetici'];

  const activeManager =
    (state.managers || []).find((m) => m.id === state.activeManagerId) ||
    (state.managers || [])[0];

  const activeInstitution =
    state.institutions.find((i) => i.id === state.selectedInstitutionId) ||
    state.institutions[0];

  const isBranchLocked =
    !rolePermissions.canManageAllBranches &&
    activeManager &&
    activeManager.branch &&
    activeManager.branch !== 'ALL' &&
    activeInstitution.branches.includes(activeManager.branch);

  const effectiveBranchFilter = isBranchLocked
    ? activeManager.branch
    : branchFilter;

  const [adminNameInput, setAdminNameInput] = useState(state.admin.fullName);
  const [institutionNameInput, setInstitutionNameInput] = useState(
    activeInstitution.name
  );
  const [makeupHoursInput, setMakeupHoursInput] = useState(
    activeInstitution.makeupCancelHours
  );
  const [saveToast, setSaveToast] = useState('');

  // LocalStorage debounce (Adım 2)
  useDebouncedLocalStorage(STORAGE_KEY, state, 500);
  // Otomatik migrate: İlk açılışta legacy password'leri hash'e çevir
useEffect(() => {
  const hasLegacyPasswords = (state.managers || []).some(
    (m) => m.password || m.tempPassword
  );
  if (!hasLegacyPasswords) return;

  (async () => {
    try {
      const updatedManagers = await Promise.all(
        (state.managers || []).map(async (m) => {
          if (m.passwordHash) return m;
          const plain = m.password || m.tempPassword || '123';
          const newHash = await hashPassword(plain);
          const { password, tempPassword, _plainPasswordForToast, ...rest } = m;
          return { ...rest, passwordHash: newHash };
        })
      );

      setState((prev) => ({ ...prev, managers: updatedManagers }));
      console.log('✅ Legacy şifreler otomatik hash\'lendi (toplu migrate)');
    } catch (err) {
      console.error('❌ Toplu migrate hatası:', err);
    }
  })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []); // Sadece mount'ta

  useEffect(() => {
    setAdminNameInput(state.admin.fullName);
    setInstitutionNameInput(activeInstitution.name);
    setMakeupHoursInput(activeInstitution.makeupCancelHours);
    if (!isBranchLocked) {
      setBranchFilter('ALL');
    } else if (activeManager?.branch) {
      setBranchFilter(activeManager.branch);
    }
  }, [
    state.admin.fullName,
    activeInstitution.id,
    activeInstitution.name,
    activeInstitution.makeupCancelHours,
    isBranchLocked,
    activeManager?.branch,
  ]);

  useEffect(() => {
    if (!rolePermissions.allowedNav.includes(activeNav)) {
      setActiveNav(rolePermissions.defaultNav);
    }
  }, [state.activeRole, rolePermissions, activeNav]);

  const triggerToast = (msg) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(''), 3500);
  };

  const updateInstitutionById = (institutionId, updater) => {
    setState((prev) => ({
      ...prev,
      institutions: prev.institutions.map((inst) =>
        inst.id === institutionId ? updater(inst) : inst
      ),
    }));
  };

  const handleSelectInstitution = (institutionId) => {
    if (!rolePermissions.canSwitchInstitution) return;
    setState((prev) => ({
      ...prev,
      selectedInstitutionId: institutionId,
    }));
  };

  const handleBranchChange = (branchName) => {
    if (isBranchLocked) return;
    updateInstitutionById(activeInstitution.id, (inst) => ({
      ...inst,
      activeBranch: branchName,
    }));
  };

  const handleRoleSwitch = (role) => {
    const matchingMgr =
      (state.managers || []).find(
        (m) =>
          m.role === role &&
          (m.institutionId === activeInstitution.id || m.institutionId === 'ALL')
      ) || (state.managers || []).find((m) => m.role === role);

    if (matchingMgr) {
      handleImpersonateManager(matchingMgr);
      return;
    }

    setState((prev) => ({
      ...prev,
      activeRole: role,
      admin: {
        ...prev.admin,
        role,
      },
    }));
    triggerToast(`Portal görünümü "${role}" rolüne geçirildi.`);
  };

  const handleImpersonateManager = (mgr) => {
    const targetInstId =
      mgr.institutionId === 'ALL'
        ? state.selectedInstitutionId
        : mgr.institutionId;
    const targetInst =
      state.institutions.find((i) => i.id === targetInstId) || activeInstitution;
    const nextBranch =
      mgr.branch && mgr.branch !== 'ALL'
        ? mgr.branch
        : targetInst.activeBranch;

    setState((prev) => ({
      ...prev,
      activeRole: mgr.role,
      activeManagerId: mgr.id,
      selectedInstitutionId: targetInst.id,
      admin: {
        fullName: mgr.fullName,
        username: mgr.username,
        email: mgr.email,
        role: mgr.role,
      },
      institutions: prev.institutions.map((inst) =>
        inst.id === targetInst.id ? { ...inst, activeBranch: nextBranch } : inst
      ),
    }));

    setBranchFilter(
      mgr.branch && mgr.branch !== 'ALL' ? mgr.branch : 'ALL'
    );
    triggerToast(
      `Hoş geldiniz ${mgr.fullName} (@${mgr.username}) — ${targetInst.name} (${
        mgr.branch === 'ALL' ? 'Tüm Şubeler' : mgr.branch
      })`
    );
  };

  const handleMigrateLegacyPassword = (managerId, newHash) => {
    setState((prev) => ({
      ...prev,
      managers: (prev.managers || []).map((m) => {
        if (m.id !== managerId) return m;
        const { password, tempPassword, _plainPasswordForToast, ...rest } = m;
        return { ...rest, passwordHash: newHash };
      }),
    }));
  };

  const handleAddManager = (newManager) => {
    const plainPass = newManager._plainPasswordForToast || '';
    const { _plainPasswordForToast, ...managerToSave } = newManager;

    setState((prev) => ({
      ...prev,
      managers: [managerToSave, ...(prev.managers || [])],
    }));

    const targetInst = state.institutions.find(
      (i) => i.id === managerToSave.institutionId
    );
    triggerToast(
      `"${managerToSave.fullName}" (@${managerToSave.username}) oluşturuldu. ` +
      `Şifre: ${plainPass} (bu mesaj 3.5 sn sonra kaybolur — lütfen kullanıcıya iletin!)`
    );
  };

  const handleRemoveManager = (managerId) => {
    setState((prev) => ({
      ...prev,
      managers: (prev.managers || []).filter((m) => m.id !== managerId),
    }));
    triggerToast('Yönetici kaydı sistemden kaldırıldı.');
  };

  const handleAddInstitution = (newInstitution) => {
    setState((prev) => ({
      ...prev,
      institutions: [...prev.institutions, newInstitution],
      selectedInstitutionId: newInstitution.id,
    }));
    return newInstitution;
  };

  const handleRemoveInstitution = (institutionId) => {
    setState((prev) => {
      if (prev.institutions.length <= 1) return prev;
      const remaining = prev.institutions.filter((inst) => inst.id !== institutionId);
      const nextSelectedId =
        prev.selectedInstitutionId === institutionId
          ? remaining[0].id
          : prev.selectedInstitutionId;

      return {
        ...prev,
        institutions: remaining,
        selectedInstitutionId: nextSelectedId,
        managers: (prev.managers || []).filter(
          (m) => m.institutionId !== institutionId
        ),
      };
    });
  };

  const handleAddBranch = (institutionId, branchName) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      branches: [...inst.branches, branchName],
      activeBranch: branchName,
    }));
  };

  const handleRemoveBranch = (institutionId, branchName) => {
    updateInstitutionById(institutionId, (inst) => {
      if (inst.branches.length <= 1) return inst;
      const nextBranches = inst.branches.filter((b) => b !== branchName);
      const nextActive =
        inst.activeBranch === branchName ? nextBranches[0] : inst.activeBranch;
      if (branchFilter === branchName) setBranchFilter('ALL');
      return {
        ...inst,
        branches: nextBranches,
        activeBranch: nextActive,
      };
    });
  };

  const handleAddSubject = (institutionId, subjectName) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      subjects: [...(inst.subjects || []), subjectName],
    }));
  };

  const handleRemoveSubject = (institutionId, subjectName) => {
    updateInstitutionById(institutionId, (inst) => {
      const current = inst.subjects || [];
      if (current.length <= 1) return inst;
      return {
        ...inst,
        subjects: current.filter((s) => s !== subjectName),
      };
    });
  };

  const handleAddStudent = (institutionId, student) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      students: [student, ...(inst.students || [])],
    }));
    triggerToast(`"${student.name}" öğrencisi ${activeInstitution.name} kaydına eklendi.`);
  };

  const handleRemoveStudent = (institutionId, studentId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      students: (inst.students || []).filter((s) => s.id !== studentId),
    }));
    triggerToast('Öğrenci kaydı kaldırıldı.');
  };

  const handleAddLesson = (institutionId, lesson) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      lessons: [lesson, ...(inst.lessons || [])],
    }));
    triggerToast(`"${lesson.title}" dersi programa eklendi.`);
  };

  const handleRemoveLesson = (institutionId, lessonId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      lessons: (inst.lessons || []).filter((l) => l.id !== lessonId),
    }));
    triggerToast('Ders kaydı kaldırıldı.');
  };

  const handleAddAccounting = (institutionId, record) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      accounting: [record, ...(inst.accounting || [])],
    }));
    triggerToast(
      `${record.type} kaydı (${Number(record.amount).toLocaleString('tr-TR')} TL) eklendi.`
    );
  };

  const handleRemoveAccounting = (institutionId, recordId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      accounting: (inst.accounting || []).filter((a) => a.id !== recordId),
    }));
    triggerToast('Muhasebe kaydı silindi.');
  };

  const handleAddAttendance = (institutionId, record) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      attendance: [record, ...(inst.attendance || [])],
    }));
    triggerToast(`${record.studentName} için yoklama (${record.status}) kaydedildi.`);
  };

  const handleQuickMarkAttendance = (
    institutionId,
    { student, status, lessonTitle, date }
  ) => {
    const isAbsent = status === 'Gelmedi';
    const parentPhone = student.parentPhone || 'Kayıtlı Veli Numarası';
    const targetDate = date || new Date().toISOString().slice(0, 10);

    updateInstitutionById(institutionId, (inst) => {
      // ADIM 1: id ile eşleştirme (isim yerine)
      const existingIdx = (inst.attendance || []).findIndex(
        (a) =>
          a.date === targetDate &&
          a.studentId === student.id &&
          a.lessonTitle === lessonTitle
      );

      const newRecord = {
        id:
          existingIdx >= 0
            ? inst.attendance[existingIdx].id
            : `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        date: targetDate,
        studentId: student.id,
        studentName: student.name,
        branch: student.branch || inst.activeBranch,
        lessonTitle,
        status,
        parentNotified: isAbsent,
        note: isAbsent
          ? `Veliye otomatik SMS/bildirim gönderildi (${parentPhone})`
          : status === 'Geç Kaldı'
          ? 'Derse geç katılım işlendi'
          : 'Derse katılım sağladı',
      };

      const updatedAttendance =
        existingIdx >= 0
          ? inst.attendance.map((item, idx) =>
              idx === existingIdx ? newRecord : item
            )
          : [newRecord, ...(inst.attendance || [])];

      const updatedMessages = isAbsent
        ? [
            {
              id: `msg-auto-${Date.now()}`,
              date: targetDate,
              branch: student.branch || inst.activeBranch,
              audience: `Veli (${student.name})`,
              title: `Devamsızlık Bildirimi: ${student.name}`,
              body: `Sayın Veli, öğrenciniz ${student.name} (${targetDate}) tarihli "${lessonTitle}" dersine katılmamıştır. Bilgilendirme ${parentPhone} numarasına otomatik iletildi.`,
            },
            ...(inst.messages || []),
          ]
        : inst.messages || [];

      // ADIM 1: id ile eşleştirme (isim yerine)
      const updatedStudents =
        status === 'Katıldı'
          ? (inst.students || []).map((s) =>
              s.id === student.id
                ? {
                    ...s,
                    usedLessons: Math.min(
                      Number(s.totalLessons) || 32,
                      (Number(s.usedLessons) || 0) + 1
                    ),
                  }
                : s
            )
          : inst.students || [];

      return {
        ...inst,
        students: updatedStudents,
        attendance: updatedAttendance,
        messages: updatedMessages,
      };
    });

    if (isAbsent) {
      triggerToast(
        `${student.name} "Gelmedi" olarak işaretlendi — Veliye (${parentPhone}) otomatik bildirim gönderildi!`
      );
    } else {
      triggerToast(`${student.name} için yoklama: "${status}" kaydedildi.`);
    }
  };

  const handleRemoveAttendance = (institutionId, recordId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      attendance: (inst.attendance || []).filter((a) => a.id !== recordId),
    }));
    triggerToast('Yoklama kaydı silindi.');
  };

  const handleAddExam = (institutionId, record) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      exams: [record, ...(inst.exams || [])],
    }));
    triggerToast(`"${record.examTitle}" deneme sonucu eklendi.`);
  };

  const handleRemoveExam = (institutionId, recordId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      exams: (inst.exams || []).filter((e) => e.id !== recordId),
    }));
    triggerToast('Deneme sonucu silindi.');
  };

  const handleAddTeacher = (institutionId, teacher) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      teachers: [teacher, ...(inst.teachers || [])],
    }));
    triggerToast(`"${teacher.name}" eğitmen kadrosuna eklendi.`);
  };

  const handleRemoveTeacher = (institutionId, teacherId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      teachers: (inst.teachers || []).filter((t) => t.id !== teacherId),
    }));
    triggerToast('Öğretmen kaydı kaldırıldı.');
  };

  const handleAddMessage = (institutionId, msg) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      messages: [msg, ...(inst.messages || [])],
    }));
    triggerToast('Kurum duyurusu yayınlandı.');
  };

  const handleRemoveMessage = (institutionId, msgId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      messages: (inst.messages || []).filter((m) => m.id !== msgId),
    }));
    triggerToast('Duyuru kaldırıldı.');
  };

  const handleCollectStudentInstallment = (institutionId, student, amount) => {
    const payAmt = Number(amount) || 0;
    if (payAmt <= 0) return;
    const receiptNo = `MKB-2026-${Date.now().toString().slice(-4)}`;
    const today = new Date().toISOString().slice(0, 10);

    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      students: (inst.students || []).map((s) => {
        if (s.id !== student.id) return s;
        const nextPaid = Math.min(Number(s.fee) || 0, (Number(s.paid) || 0) + payAmt);
        const isDone = nextPaid >= (Number(s.fee) || 0);
        return {
          ...s,
          paid: nextPaid,
          status: isDone ? 'Tamamlandı' : 'Aktif',
        };
      }),
      accounting: [
        {
          id: `acc-${Date.now()}`,
          receiptNo,
          date: today,
          type: 'Gelir',
          category: 'Öğrenci Taksiti',
          description: `${student.name} - Taksit Tahsilatı (${receiptNo})`,
          branch: student.branch || inst.activeBranch,
          amount: payAmt,
        },
        ...(inst.accounting || []),
      ],
    }));

    triggerToast(
      `${student.name} için ${payAmt.toLocaleString(
        'tr-TR'
      )} TL tahsil edildi ve ${receiptNo} numaralı makbuz kesildi.`
    );
  };

  const handleAddMakeupRequest = (institutionId, request) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      makeupRequests: [request, ...(inst.makeupRequests || [])],
    }));
    triggerToast(
      `${request.studentName} için ${request.requestedDay} ${request.requestedTime} telafi talebi oluşturuldu.`
    );
  };

  const handleApproveMakeupRequest = (institutionId, requestId, stage) => {
    updateInstitutionById(institutionId, (inst) => {
      let approvedItem = null;
      const nextRequests = (inst.makeupRequests || []).map((req) => {
        if (req.id !== requestId) return req;
        const updated = {
          ...req,
          teacherApproval: stage === 'teacher' ? 'Onaylandı' : req.teacherApproval,
          adminApproval: stage === 'admin' ? 'Onaylandı' : req.adminApproval,
        };
        if (
          updated.teacherApproval === 'Onaylandı' &&
          updated.adminApproval === 'Onaylandı'
        ) {
          approvedItem = updated;
        }
        return updated;
      });

      const nextLessons =
        approvedItem && stage === 'admin'
          ? [
              {
                id: `les-mk-${Date.now()}`,
                title: `[Telafi] ${approvedItem.studentName} - ${approvedItem.originalLesson}`,
                subject:
                  (inst.subjects && inst.subjects[0]) || 'Telafi Dersi',
                branch: approvedItem.branch || inst.activeBranch,
                teacher: approvedItem.teacherName || 'Branş Öğretmeni',
                day: approvedItem.requestedDay,
                time: approvedItem.requestedTime,
                capacity: 1,
                enrolledCount: 1,
              },
              ...(inst.lessons || []),
            ]
          : inst.lessons || [];

      // ADIM 1: id ile eşleştirme
      const nextStudents =
        approvedItem && stage === 'admin'
          ? (inst.students || []).map((s) =>
              s.id === approvedItem.studentId
                ? {
                    ...s,
                    makeupCredits: Math.max(0, (Number(s.makeupCredits) || 1) - 1),
                  }
                : s
            )
          : inst.students || [];

      return {
        ...inst,
        makeupRequests: nextRequests,
        lessons: nextLessons,
        students: nextStudents,
      };
    });

    triggerToast(
      stage === 'teacher'
        ? 'Öğretmen telafi saatini onayladı. Yönetim onayı bekleniyor.'
        : 'Yönetim onayladı! Telafi dersi haftalık programa eklendi ve öğrencinin telafi hakkı güncellendi.'
    );
  };

  const handleRemoveMakeupRequest = (institutionId, requestId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      makeupRequests: (inst.makeupRequests || []).filter((r) => r.id !== requestId),
    }));
    triggerToast('Telafi talebi silindi.');
  };

  const handleIncrementTeacherLesson = (institutionId, teacherId) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      teachers: (inst.teachers || []).map((t) =>
        t.id === teacherId
          ? { ...t, completedLessons: (Number(t.completedLessons) || 0) + 1 }
          : t
      ),
    }));
    triggerToast('Öğretmenin verdiği ders sayacına +1 ders işlendi.');
  };

  const handleRecordTeacherPayout = (institutionId, teacher, payoutAmount) => {
    const today = new Date().toISOString().slice(0, 10);
    const receiptNo = `GDR-2026-${Date.now().toString().slice(-4)}`;
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      accounting: [
        {
          id: `acc-tch-${Date.now()}`,
          receiptNo,
          date: today,
          type: 'Gider',
          category: 'Öğretmen Hakedişi',
          description: `${teacher.name} (${teacher.completedLessons} ders x ${teacher.lessonRate} TL)`,
          branch: teacher.branch || inst.activeBranch,
          amount: payoutAmount,
        },
        ...(inst.accounting || []),
      ],
    }));
    triggerToast(
      `${teacher.name} için ${payoutAmount.toLocaleString(
        'tr-TR'
      )} TL hakediş ödemesi muhasebeye gider olarak işlendi.`
    );
  };

  const handleAddHomeworkThread = (institutionId, thread) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      homeworkThreads: [thread, ...(inst.homeworkThreads || [])],
    }));
    triggerToast(
      `${thread.studentName} velisine ödev ve ders notu uygulama içinden iletildi.`
    );
  };

  const handleReplyHomeworkThread = (institutionId, threadId, replyText) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      homeworkThreads: (inst.homeworkThreads || []).map((h) =>
        h.id === threadId
          ? { ...h, parentReply: replyText, status: 'Veli Yanıtladı' }
          : h
      ),
    }));
    triggerToast('Veli yanıtı öğretmene iletildi.');
  };

  const handleSendDirectMessage = (institutionId, payload) => {
    const {
      conversationId,
      studentName,
      studentId,
      branch,
      recipientId,
      recipientName,
      recipientRole,
      recipientDetail,
      senderRole,
      senderName,
      text,
      attachments = [],
    } = payload;

    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const newMsg = {
      id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      senderRole: senderRole || state.activeRole,
      senderName:
        senderName ||
        (state.activeRole === 'Veli'
          ? `${studentName || 'Öğrenci'} Velisi`
          : activeManager?.fullName || state.activeRole),
      text: (text || '').trim(),
      time: nowStr,
      attachments,
    };

    updateInstitutionById(institutionId, (inst) => {
      const existingList = inst.directConversations || [];
      // ADIM 1: studentId ile eşleştirme
      const targetConv = existingList.find(
        (c) =>
          (conversationId && c.id === conversationId) ||
          (c.recipientId === recipientId && c.studentId === studentId)
      );

      if (targetConv) {
        return {
          ...inst,
          directConversations: [
            {
              ...targetConv,
              updatedAt: nowStr,
              messages: [...(targetConv.messages || []), newMsg],
            },
            ...existingList.filter((c) => c.id !== targetConv.id),
          ],
        };
      }

      const createdConv = {
        id: `conv-${Date.now()}`,
        branch: branch || inst.activeBranch,
        studentName: studentName || 'Genel Veli İletişimi',
        studentId: studentId || null,
        parentName: `${studentName || 'Öğrenci'} Velisi`,
        recipientId,
        recipientName,
        recipientRole,
        recipientDetail: recipientDetail || recipientRole,
        updatedAt: nowStr,
        messages: [newMsg],
      };

      return {
        ...inst,
        directConversations: [createdConv, ...existingList],
      };
    });

    triggerToast(
      `${recipientName || 'Alıcı'} ile mesaj (${
        attachments.length > 0 ? `${attachments.length} ek dosya dahil` : 'metin'
      }) iletildi.`
    );
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    if (!rolePermissions.canEditSettings) return;
    setState((prev) => ({
      ...prev,
      admin: {
        ...prev.admin,
        fullName: adminNameInput.trim() || prev.admin.fullName,
      },
      managers: (prev.managers || []).map((m) =>
        m.id === prev.activeManagerId
          ? { ...m, fullName: adminNameInput.trim() || m.fullName }
          : m
      ),
      institutions: prev.institutions.map((inst) =>
        inst.id === activeInstitution.id
          ? {
              ...inst,
              name: institutionNameInput.trim() || inst.name,
              makeupCancelHours: Number(makeupHoursInput) || 6,
            }
          : inst
      ),
    }));
    triggerToast('Ayarlar yerel depolamaya (LocalStorage) kaydedildi.');
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    setBranchFilter('ALL');
    triggerToast('Tüm kurumlar, yöneticiler ve veriler sıfırlandı.');
  };

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    rolePermissions.allowedNav.includes(item.id)
  );

  const forcedDataTab =
    activeNav === 'students'
      ? 'students'
      : activeNav === 'exams'
      ? 'exams'
      : activeNav === 'attendance'
      ? 'attendance'
      : activeNav === 'schedule'
      ? 'lessons'
      : activeNav === 'accounting'
      ? 'accounting'
      : null;

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex">
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        managers={state.managers || []}
        institutions={state.institutions}
        onLoginSuccess={handleImpersonateManager}
        onMigrateLegacyPassword={handleMigrateLegacyPassword}
      />

      <aside className="w-64 shrink-0 border-r border-slate-800/80 bg-[#080c18] flex flex-col justify-between">
        <div>
          <div className="p-4 border-b border-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">
                  {activeInstitution.name}
                </div>
                <div className="text-xs text-slate-400">
                  {state.activeRole} • {activeInstitution.city}
                </div>
              </div>
            </div>

            <div className="mt-3.5">
              <label className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-400">
                <span>Aktif Kurum</span>
                {!rolePermissions.canSwitchInstitution && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-400">
                    <Lock className="h-2.5 w-2.5" /> Kuruma Özel
                  </span>
                )}
              </label>
              <select
                value={activeInstitution.id}
                disabled={!rolePermissions.canSwitchInstitution}
                onChange={(e) => handleSelectInstitution(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs font-medium text-white disabled:opacity-70 focus:border-indigo-500 focus:outline-none"
              >
                {(rolePermissions.canSwitchInstitution
                  ? state.institutions
                  : [activeInstitution]
                ).map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-2.5">
              <label className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-400">
                <span>Aktif Şube</span>
                {isBranchLocked && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-400">
                    <Lock className="h-2.5 w-2.5" /> Şubeye Özel
                  </span>
                )}
              </label>
              <select
                value={
                  isBranchLocked
                    ? activeManager.branch
                    : activeInstitution.activeBranch
                }
                disabled={isBranchLocked}
                onChange={(e) => handleBranchChange(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#0d1428] px-2.5 py-2 text-xs font-medium text-white disabled:opacity-70 focus:border-indigo-500 focus:outline-none"
              >
                {(isBranchLocked
                  ? [activeManager.branch]
                  : activeInstitution.branches
                ).map((branch) => (
                  <option key={branch} value={branch}>
                    {branch}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <nav className="space-y-1 p-3">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              const dynamicBadge =
                item.id === 'messages'
                  ? (activeInstitution.messages || []).length
                  : item.badge;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {dynamicBadge > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {dynamicBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-800/80 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2.5 rounded-xl bg-[#0d1428] p-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">
                {state.admin.fullName}
              </div>
              <div className="truncate text-[11px] text-indigo-300 font-mono">
                @{activeManager?.username || state.admin.username || 'admin'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-600/15 px-3 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-600 hover:text-white"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Kullanıcı Adı & Şifreyle Giriş</span>
          </button>

          <div>
            <label className="mb-1 flex items-center gap-1 text-[10px] text-slate-400">
              <UserCheck className="h-3 w-3 text-indigo-400" />
              <span>Hızlı Yönetici Geçişi</span>
            </label>
            <select
              value={state.activeManagerId || ''}
              onChange={(e) => {
                const found = (state.managers || []).find(
                  (m) => m.id === e.target.value
                );
                if (found) handleImpersonateManager(found);
              }}
              className="w-full rounded-lg border border-slate-800 bg-[#0d1428] px-2 py-1.5 text-[11px] text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              {(state.managers || []).map((mgr) => {
                const inst = state.institutions.find(
                  (i) => i.id === mgr.institutionId
                );
                return (
                  <option key={mgr.id} value={mgr.id}>
                    @{mgr.username} • {mgr.fullName} ({mgr.role}
                    {mgr.institutionId !== 'ALL' && inst
                      ? ` - ${inst.shortCode}`
                      : ''}
                    )
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070b16] px-6 py-3.5">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Öğrenci, ders, yoklama veya deneme ara..."
              className="w-full rounded-xl border border-slate-800 bg-[#0c1224] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ROLES.map((role) => {
              const active = state.activeRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleRoleSwitch(role)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-800 bg-[#0c1224] text-slate-400 hover:text-white'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 space-y-6 p-6">
          {saveToast && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-300">
              {saveToast}
            </div>
          )}

          {activeNav === 'overview' && (
            <>
              <OverviewDashboard
                institution={activeInstitution}
                branchFilter={effectiveBranchFilter}
                rolePermissions={rolePermissions}
                activeRole={state.activeRole}
                onNavigate={setActiveNav}
              />

              {rolePermissions.canManageManagers && (
                <ManagerRegistryPanel
                  institutions={state.institutions}
                  managers={state.managers || []}
                  activeRole={state.activeRole}
                  activeManagerId={state.activeManagerId}
                  activeInstitution={activeInstitution}
                  onAddManager={handleAddManager}
                  onRemoveManager={handleRemoveManager}
                  onImpersonateManager={handleImpersonateManager}
                />
              )}

              <InstitutionDataPanel
                institution={activeInstitution}
                searchQuery={searchQuery}
                branchFilter={effectiveBranchFilter}
                onBranchFilterChange={(val) => {
                  if (!isBranchLocked) setBranchFilter(val);
                }}
                rolePermissions={rolePermissions}
                onAddStudent={handleAddStudent}
                onRemoveStudent={handleRemoveStudent}
                onCollectStudentInstallment={handleCollectStudentInstallment}
                onAddLesson={handleAddLesson}
                onRemoveLesson={handleRemoveLesson}
                activeRole={state.activeRole}
                onAddMakeupRequest={handleAddMakeupRequest}
                onApproveMakeupRequest={handleApproveMakeupRequest}
                onRemoveMakeupRequest={handleRemoveMakeupRequest}
                onAddAccounting={handleAddAccounting}
                onRemoveAccounting={handleRemoveAccounting}
                onAddAttendance={handleAddAttendance}
                onQuickMarkAttendance={handleQuickMarkAttendance}
                onRemoveAttendance={handleRemoveAttendance}
                onAddExam={handleAddExam}
                onRemoveExam={handleRemoveExam}
              />
            </>
          )}

          {activeNav === 'teachers' && (
            <TeachersPanel
              institution={activeInstitution}
              branchFilter={effectiveBranchFilter}
              canEdit={
                rolePermissions.canManageInstitutions ||
                state.activeRole === 'Kurum Yöneticisi' ||
                state.activeRole === 'Şube Yöneticisi'
              }
              onAddTeacher={handleAddTeacher}
              canViewFinancials={rolePermissions.canViewFinancials}
              onRemoveTeacher={handleRemoveTeacher}
              onIncrementTeacherLesson={handleIncrementTeacherLesson}
              onRecordTeacherPayout={handleRecordTeacherPayout}
            />
          )}

          {activeNav === 'messages' && (
            <MessagesPanel
              institution={activeInstitution}
              managers={(state.managers || []).filter(
                (m) =>
                  m.institutionId === activeInstitution.id ||
                  m.institutionId === 'ALL'
              )}
              activeManager={activeManager}
              branchFilter={effectiveBranchFilter}
              canPost={[
                'Süper Yönetici',
                'Kurum Yöneticisi',
                'Şube Yöneticisi',
                'Personel',
                'Öğretmen',
              ].includes(state.activeRole)}
              onAddMessage={handleAddMessage}
              activeRole={state.activeRole}
              onRemoveMessage={handleRemoveMessage}
              onAddHomeworkThread={handleAddHomeworkThread}
              onReplyHomeworkThread={handleReplyHomeworkThread}
              onSendDirectMessage={handleSendDirectMessage}
            />
          )}

          {forcedDataTab && (
            <InstitutionDataPanel
              institution={activeInstitution}
              searchQuery={searchQuery}
              branchFilter={effectiveBranchFilter}
              onBranchFilterChange={(val) => {
                if (!isBranchLocked) setBranchFilter(val);
              }}
              rolePermissions={rolePermissions}
              forcedTab={forcedDataTab}
              onAddStudent={handleAddStudent}
              onRemoveStudent={handleRemoveStudent}
              onCollectStudentInstallment={handleCollectStudentInstallment}
              onAddLesson={handleAddLesson}
              onRemoveLesson={handleRemoveLesson}
              activeRole={state.activeRole}
              onAddMakeupRequest={handleAddMakeupRequest}
              onApproveMakeupRequest={handleApproveMakeupRequest}
              onRemoveMakeupRequest={handleRemoveMakeupRequest}
              onAddAccounting={handleAddAccounting}
              onRemoveAccounting={handleRemoveAccounting}
              onAddAttendance={handleAddAttendance}
              onQuickMarkAttendance={handleQuickMarkAttendance}
              onRemoveAttendance={handleRemoveAttendance}
              onAddExam={handleAddExam}
              onRemoveExam={handleRemoveExam}
            />
          )}

          {activeNav === 'settings' && rolePermissions.canEditSettings && (
            <>
              {rolePermissions.canManageManagers && (
                <ManagerRegistryPanel
                  institutions={state.institutions}
                  managers={state.managers || []}
                  activeRole={state.activeRole}
                  activeManagerId={state.activeManagerId}
                  activeInstitution={activeInstitution}
                  onAddManager={handleAddManager}
                  onRemoveManager={handleRemoveManager}
                  onImpersonateManager={handleImpersonateManager}
                />
              )}

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <form
                  onSubmit={handleSaveSettings}
                  className="rounded-2xl border border-slate-800/80 bg-[#0b1020] p-6 xl:col-span-7"
                >
                  <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        {state.admin.fullName}
                      </h2>
                      <p className="text-xs text-slate-400">
                        @{activeManager?.username || state.admin.username} •{' '}
                        {rolePermissions.title}
                      </p>
                    </div>
                    <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                      Yerel Depolama (LocalStorage)
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-400">
                        Ad Soyad
                      </label>
                      <input
                        type="text"
                        value={adminNameInput}
                        onChange={(e) => setAdminNameInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-800 bg-[#080d1a] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="pt-2">
                      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
                        <Settings className="h-3.5 w-3.5" />
                        <span>Kurum & Ders Kuralları</span>
                      </div>

                      <div className="space-y-3.5">
                        <div>
                          <label className="mb-1.5 block text-xs text-slate-400">
                            Kurum Adı
                          </label>
                          <input
                            type="text"
                            value={institutionNameInput}
                            onChange={(e) => setInstitutionNameInput(e.target.value)}
                            className="w-full rounded-xl border border-slate-800 bg-[#080d1a] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs text-slate-400">
                            Telafi İptal Süre Kuralı (Ders saatinden en geç kaç saat önce)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="72"
                            value={makeupHoursInput}
                            onChange={(e) => setMakeupHoursInput(e.target.value)}
                            className="w-full rounded-xl border border-slate-800 bg-[#080d1a] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2">
                    {rolePermissions.canManageInstitutions ? (
                      <button
                        type="button"
                        onClick={handleResetDemo}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#10172b] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Demo Verilerini Sıfırla</span>
                      </button>
                    ) : (
                      <div />
                    )}

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Ayarları Kaydet</span>
                    </button>
                  </div>
                </form>

                <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0b1020] p-6 xl:col-span-5">
                  <div>
                    <div className="flex items-center gap-2 text-base font-bold text-white">
                      <Layers className="h-4 w-4 text-indigo-400" />
                      <span>Kurum Yapısı & Veri Dışa Aktarma</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Seçili kuruma ait şubeler, branşlar ve tek tıkla Excel (CSV) rapor
                      çıktısı.
                    </p>

                    <div className="mt-5">
                      <div className="mb-2 text-xs font-medium text-slate-400">
                        Aktif Şubeler
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {activeInstitution.branches.map((branch) => {
                          const isCurrentBranch =
                            branch === activeInstitution.activeBranch;
                          return (
                            <button
                              key={branch}
                              type="button"
                              onClick={() => handleBranchChange(branch)}
                              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                                isCurrentBranch
                                  ? 'border-indigo-500 bg-indigo-600/20 text-white'
                                  : 'border-slate-700/80 bg-[#0d1428] text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              {branch}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-5">
                      <div className="mb-2 text-xs font-medium text-slate-400">
                        Tanımlı Branşlar ({activeInstitution.name})
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(activeInstitution.subjects || []).map((subject) => (
                          <span
                            key={subject}
                            className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300"
                          >
                            {subject}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      downloadInstitutionReportCSV(
                        activeInstitution,
                        state.admin,
                        effectiveBranchFilter
                      )
                    }
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      Verileri Excel Olarak İndir (
                      {effectiveBranchFilter === 'ALL'
                        ? 'Tüm Şubeler'
                        : effectiveBranchFilter}
                      )
                    </span>
                  </button>
                </div>
              </div>

              {rolePermissions.canManageInstitutions && (
                <InstitutionManager
                  institutions={state.institutions}
                  selectedInstitutionId={activeInstitution.id}
                  onSelectInstitution={handleSelectInstitution}
                  onAddInstitution={handleAddInstitution}
                  onRemoveInstitution={handleRemoveInstitution}
                  onAddBranch={handleAddBranch}
                  onRemoveBranch={handleRemoveBranch}
                  onAddSubject={handleAddSubject}
                  onRemoveSubject={handleRemoveSubject}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
