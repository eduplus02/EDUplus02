import React, { useEffect, useState, useMemo } from 'react';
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
  KeyRound,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { ROLE_CONFIG } from './utils/rolePermissions';
import { downloadInstitutionReportCSV } from './utils/exportCsv';
import InstitutionManager from './components/InstitutionManager';
import InstitutionDataPanel from './components/InstitutionDataPanel';
import ManagerRegistryPanel from './components/ManagerRegistryPanel';
import LoginModal from './components/LoginModal';
import ChangePasswordModal from './components/ChangePasswordModal';
import { useSupabaseRealtime } from './hooks/useSupabaseRealtime';
import { useSupabaseSync } from './hooks/useSupabaseSync';
import {
  OverviewDashboard,
  TeachersPanel,
  MessagesPanel,
} from './components/RoleViews';
import { useAppStore } from './store/useAppStore';
import { useCollections } from './hooks/useCollections';
import { useToast } from './contexts/ToastContext';
import { hashPassword } from './utils/crypto';
import { generateAllAutoReminders } from './utils/autoReminders';
import { supabase } from './lib/supabaseClient';
import { uploadBackground } from './lib/storage';

const NAV_ITEMS = [
  { id: 'overview', label: 'Genel Bakış', icon: LayoutGrid },
  { id: 'teachers', label: 'Öğretmenler & Branşlar', icon: Users },
  { id: 'students', label: 'Öğrenciler & Paketler', icon: GraduationCap },
  { id: 'exams', label: 'Sınav Notları', icon: ClipboardCheck },
  { id: 'attendance', label: 'Devamsızlık & Yoklama', icon: CalendarCheck },
  { id: 'schedule', label: 'Ders & Deneme Programı', icon: CalendarDays },
  { id: 'accounting', label: 'Muhasebe (Gelir/Gider)', icon: Wallet },
  { id: 'messages', label: 'Mesajlaşma', icon: MessageSquare, badge: 2 },
  { id: 'settings', label: 'Yönetim & Ayarlar', icon: Settings },
];

export default function App() {
  // ==================== STORE ====================
  const activeRole = useAppStore((s) => s.activeRole);
  const activeManagerId = useAppStore((s) => s.activeManagerId);
  const selectedInstitutionId = useAppStore((s) => s.selectedInstitutionId);
  const admin = useAppStore((s) => s.admin);
  const managers = useAppStore((s) => s.managers);
  const institutions = useAppStore((s) => s.institutions);

  const selectInstitution = useAppStore((s) => s.selectInstitution);
  const impersonateManager = useAppStore((s) => s.impersonateManager);
  const setActiveRole = useAppStore((s) => s.setActiveRole);
  const addManager = useAppStore((s) => s.addManager);
  const removeManager = useAppStore((s) => s.removeManager);
  const setManagers = useAppStore((s) => s.setManagers);
  const migrateLegacyPassword = useAppStore((s) => s.migrateLegacyPassword);
  const bulkMigrateLegacyPasswords = useAppStore((s) => s.bulkMigrateLegacyPasswords);
  const changePassword = useAppStore((s) => s.changePassword);
  const updateInstitutionById = useAppStore((s) => s.updateInstitutionById);
  const addInstitution = useAppStore((s) => s.addInstitution);
  const removeInstitution = useAppStore((s) => s.removeInstitution);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const addBranch = useAppStore((s) => s.addBranch);
  const removeBranch = useAppStore((s) => s.removeBranch);
  const addSubject = useAppStore((s) => s.addSubject);
  const removeSubject = useAppStore((s) => s.removeSubject);
  const setActiveBranch = useAppStore((s) => s.setActiveBranch);
  const markMessagesAsRead = useAppStore((s) => s.markMessagesAsRead);
  const addTeacherWithCredentials = useAppStore((s) => s.addTeacherWithCredentials);
  const addStudentWithCredentials = useAppStore((s) => s.addStudentWithCredentials);
  const setState = useAppStore((s) => s.setState);
  const updateReminderSettings = useAppStore((s) => s.updateReminderSettings);
  const appendAutoReminderMessages = useAppStore((s) => s.appendAutoReminderMessages);

  // ==================== TÜRETİLMİŞ DEĞERLER ====================
  // Rol çözülmezse hata durumu veya oturumun açılmasını bekle
  // Oturum yoksa Süper Yönetici varsayılan rol olmamalı!
  const rolePermissions = ROLE_CONFIG[activeRole] || {
    title: 'Oturum Gerekli',
    description: 'Yetki gerek. Lütfen oturum açın.',
    allowedNav: ['overview'],
    canSwitchInstitution: false,
    canManageAllBranches: false,
    canManageManagers: false,
    canManageInstitutions: false,
    canEditSettings: false,
    canExportCsv: false,
    canViewFinancials: false,
    canEditFinancials: false,
    canEditStudents: false,
    canEditLessons: false,
    canEditAttendance: false,
    canEditExams: false,
    defaultNav: 'overview',
  };

  // Direct conversation için veli erişimi kontrolü
  // Veli kendi öğrencisinin sohbetlerini görebilir ve yönetebilir
  const isParentConversation = (conv) => {
    return activeRole === 'Veli' && conv.studentId === activeManagerId;
  };

  const activeManager =
    managers.find((m) => m.id === activeManagerId) || managers[0];

  const activeInstitution = institutions?.find((i) => i.id === selectedInstitutionId) || institutions?.[0];

  // ==================== DATABASE COLLECTIONS ====================
  const collections = useCollections(activeInstitution?.id);
  const { directConversations } = collections;

  // ==================== UI STATE ====================
  const [activeNav, setActiveNav] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [adminNameInput, setAdminNameInput] = useState(admin.fullName);
  const [institutionNameInput, setInstitutionNameInput] = useState('');
  const [makeupHoursInput, setMakeupHoursInput] = useState(6);

  // ==================== TOAST ====================
  const toast = useToast();

  const isBranchLocked =
    !rolePermissions.canManageAllBranches &&
    activeManager &&
    activeManager.branch &&
    activeManager.branch !== 'ALL' &&
    activeInstitution?.branches.includes(activeManager.branch);

  const effectiveBranchFilter = isBranchLocked
    ? activeManager.branch
    : branchFilter;

  // 🔥 Esnek şube eşleştirme: branch boşsa veya kısmi yazılmışsa gizleme
  const norm = (v) => String(v || '').trim().toLowerCase();
  const branchMatches = (itemBranch, targetBranch) => {
    if (!targetBranch || targetBranch === 'ALL') return true;
    if (!itemBranch) return true;
    const ib = norm(itemBranch);
    const tb = norm(targetBranch);
    if (ib === tb) return true;
    const ibFirst = ib.split(' ')[0];
    const tbFirst = tb.split(' ')[0];
    return ibFirst === tbFirst;
  };

  // 🔥 ROL BAZLI VERİ FİLTRELEME 🔥
  const filteredInstitution = useMemo(() => {
    if (!activeInstitution) return null;

    // 🟣 Süper Yönetici: Tüm veri göster
    if (activeRole === 'Süper Yönetici') {
      return activeInstitution;
    }

    // 🟣 Kurum Yöneticisi: Tüm kurum, istenirse branchFilter'a göre
    if (activeRole === 'Kurum Yöneticisi') {
      if (effectiveBranchFilter && effectiveBranchFilter !== 'ALL') {
        const b = effectiveBranchFilter;
        return {
          ...activeInstitution,
          students: (activeInstitution.students || []).filter((s) => s.branch === b),
          lessons: (activeInstitution.lessons || []).filter((l) => l.branch === b),
          exams: (activeInstitution.exams || []).filter((e) => e.branch === b),
          attendance: (activeInstitution.attendance || []).filter((a) => a.branch === b),
          accounting: (activeInstitution.accounting || []).filter((a) => a.branch === b),
          makeupRequests: (activeInstitution.makeupRequests || []).filter(
            (m) => m.branch === b
          ),
          messages: (activeInstitution.messages || []).filter(
            (m) => m.branch === b || m.branch === 'ALL'
          ),
        };
      }
      return activeInstitution;
    }

    // 🟢 Şube Yöneticisi: Sadece kendi şubesi
  if (activeRole === 'Şube Yöneticisi') {
    const branch = activeManager?.branch || activeInstitution.activeBranch;
    const f = (arr) => (arr || []).filter((item) => branchMatches(item?.branch, branch));
    const branchStudentIds = new Set((activeInstitution.students || []).filter((s) => s.branch === branch).map((s) => s.id));

    return {
      ...activeInstitution,
      students: f(activeInstitution.students),
      lessons: f(activeInstitution.lessons),
      exams: f(activeInstitution.exams),
      attendance: f(activeInstitution.attendance),
      accounting: f(activeInstitution.accounting),
      makeupRequests: f(activeInstitution.makeupRequests),
      messages: (activeInstitution.messages || []).filter(
        (m) => !m.branch || branchMatches(m.branch, branch) || m.branch === 'ALL'
      ),
      directConversations: (activeInstitution.directConversations || []).filter(
        (c) => c.studentId === null || branchStudentIds.has(c.studentId)
      ),
    };
  }

  // 🟡 Öğretmen: Sadece kendi öğrencileri (teacherId veya teacherName eşleşmesi)
  if (activeRole === 'Öğretmen') {
  const loggedTeacher = (activeInstitution.teachers || []).find(
    (t) => t.id === activeManagerId
  );

  const teacherId = loggedTeacher?.id || activeManagerId;
  const teacherName = loggedTeacher?.name || activeManager?.fullName || '';
  const teacherSubject = loggedTeacher?.subject || '';
  const teacherBranch = loggedTeacher?.branch || activeManager?.branch || '';

  const norm = (v) => String(v || '').trim().toLowerCase();

  const isTeacherStudent = (s) => {
    if (!s) return false;
    // 1. ID eşleşmesi
    if (s.teacherId && teacherId && s.teacherId === teacherId) return true;
    // 2. İsim eşleşmesi
    if (s.teacherName && teacherName && norm(s.teacherName) === norm(teacherName)) return true;
    // 3. Branş eşleşmesi (öğretmenin branşı ile öğrencinin subject alanı aynıysa)
    if (teacherSubject && s.subject && norm(s.subject) === norm(teacherSubject)) return true;
    // 4. Eski/kayıp kayıtlar: teacherId veya teacherName boşsa ve aynı şubedeyse göster
    if ((!s.teacherId || !s.teacherName || s.teacherName === 'Atanmadı') && teacherBranch && s.branch === teacherBranch) {
      return true;
    }
    return false;
  };

  const teacherStudents = (activeInstitution.students || []).filter(isTeacherStudent);

  const studentIds = new Set(teacherStudents.map((s) => s.id));
  const studentNames = new Set(teacherStudents.map((s) => s.name));

  const teacherLessons = (activeInstitution.lessons || []).filter(
    (l) =>
      norm(l.teacher) === norm(teacherName) ||
      branchMatches(l.branch, teacherBranch)
  );

  const teacherExams = (activeInstitution.exams || []).filter(
    (e) =>
      studentNames.has(e.studentName) ||
      norm(e.teacherName) === norm(teacherName) ||
      teacherLessons.some((l) => l.title === e.examTitle)
  );

  const teacherAttendance = (activeInstitution.attendance || []).filter(
    (a) =>
      (a.studentId && studentIds.has(a.studentId)) ||
      studentNames.has(a.studentName) ||
      teacherLessons.some((l) => l.title === a.lessonTitle)
  );

  return {
    ...activeInstitution,
    students: teacherStudents,
    lessons: teacherLessons,
    exams: teacherExams,
    attendance: teacherAttendance,
    accounting: [],
    makeupRequests: (activeInstitution.makeupRequests || []).filter(
      (m) =>
        studentNames.has(m.studentName) ||
        norm(m.teacherName) === norm(teacherName)
    ),
    messages: (activeInstitution.messages || []).filter(
      (m) => !m.branch || branchMatches(m.branch, teacherBranch) || m.branch === 'ALL'
    ),
    directConversations: (activeInstitution.directConversations || []).filter(
      (c) => c.studentId === null || studentIds.has(c.studentId)
    ),
  };
}

    // 🔴 Veli: Sadece giriş yaptığı öğrenci
    if (activeRole === 'Veli') {
      const loggedStudent = (activeInstitution.students || []).find(
        (s) => s.id === activeManagerId
      );

      let childName = null;
      if (loggedStudent) {
        childName = loggedStudent.name;
      } else if (admin.fullName && admin.fullName.includes('Velisi')) {
        childName = admin.fullName.replace(' Velisi', '').trim();
      } else if (admin.fullName) {
        childName = admin.fullName;
      }

      if (!childName) {
        return {
          ...activeInstitution,
          students: [],
          exams: [],
          attendance: [],
          makeupRequests: [],
          lessons: [],
          directConversations: [],
          homeworkThreads: [],
          accounting: [],
          teachers: [],
        };
      }

      const myStudent = (activeInstitution.students || []).filter(
        (s) => (loggedStudent && s.id === loggedStudent.id) || s.name === childName
      );
      const myExams = (activeInstitution.exams || []).filter(
        (e) => e.studentName === childName
      );
      const myConversations = (activeInstitution.directConversations || []).filter(
        (c) => c.studentId === activeManagerId
      );
      const myHomework = (activeInstitution.homeworkThreads || []).filter(
        (h) => h.studentName === childName
      );
      const rawBranch = myStudent[0]?.branch || '';
      // Öğrenci birden fazla branş seçmiş olabilir ("," ile birleşmiş)
      const childBranches = new Set(
        rawBranch
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean)
      );
      // Veli yalnızca kendi çocuğunun şubesindeki dersleri görür
      const myLessons = (activeInstitution.lessons || []).filter(
        (l) => childBranches.has(l.branch)
      );
      // Veli yalnızca kendi çocuğunun branş öğretmenlerini görebilir (mesajlaşma için)
      const myTeachers = (activeInstitution.teachers || []).filter((t) =>
        (t.branch || '')
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean)
          .some((b) => childBranches.has(b))
      );
      // Veli kendi çocuğunun yoklama kayıtlarını görür
      const myAttendance = (activeInstitution.attendance || []).filter(
        (a) => a.studentName === childName
      );

      const myMakeup = (activeInstitution.makeupRequests || []).filter(
        (m) => m.studentName === childName
      );

      return {
        ...activeInstitution,
        students: myStudent,
        exams: myExams,
        attendance: myAttendance,
        makeupRequests: myMakeup,
        lessons: myLessons,
        directConversations: myConversations,
        homeworkThreads: myHomework,
        accounting: [],
        teachers: myTeachers,
      };
    }

    // Bilinmeyen rol durumunda güvenli bir şekilde döndür
    return {
      ...activeInstitution,
      students: [],
      teachers: [],
      lessons: [],
      exams: [],
      attendance: [],
      makeupRequests: [],
      directConversations: [],
      homeworkThreads: [],
      accounting: [],
    };
  }, [
    activeInstitution,
    activeRole,
    activeManager,
    activeManagerId,
    admin.fullName,
    effectiveBranchFilter,
  ]);

  // ==================== COLLECTIONS ====================

  // ==================== EFFECTS ====================
  const { isLoading: isSupabaseLoading, error: supabaseError, isAuthenticated } = useSupabaseSync();
  useSupabaseRealtime();

  useEffect(() => {
    bulkMigrateLegacyPasswords(hashPassword).catch((err) =>
      console.error('Toplu migrate hatası:', err)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeInstitution) return;
    setAdminNameInput(admin.fullName);
    setInstitutionNameInput(activeInstitution.name);
    setMakeupHoursInput(activeInstitution.makeupCancelHours);
    if (!isBranchLocked) {
      setBranchFilter('ALL');
    } else if (activeManager?.branch) {
      setBranchFilter(activeManager.branch);
    }
  }, [
    admin.fullName,
    activeInstitution?.id,
    activeInstitution?.name,
    activeInstitution?.makeupCancelHours,
    isBranchLocked,
    activeManager?.branch,
  ]);

  useEffect(() => {
    if (!rolePermissions.allowedNav.includes(activeNav)) {
      setActiveNav(rolePermissions.defaultNav);
    }
  }, [activeRole, rolePermissions, activeNav]);

  useEffect(() => {
    if (activeNav === 'messages' && activeInstitution?.id && activeManagerId) {
      const loggedStudent = (activeInstitution.students || []).find(
        (s) => s.id === activeManagerId
      );
      const studentName =
        activeRole === 'Veli'
          ? loggedStudent?.name || admin.fullName.replace(' Velisi', '').trim()
          : null;
      markMessagesAsRead(activeInstitution.id, activeManagerId, activeRole, studentName);
    }
  }, [
    activeNav,
    activeInstitution?.id,
    activeManagerId,
    activeRole,
    markMessagesAsRead,
    activeInstitution?.students,
    admin.fullName,
  ]);

  // 🔔 OTOMATİK HATIRLATMA KONTROLÜ
  useEffect(() => {
    if (!activeInstitution) return;

    const checkReminders = () => {
      const newMessages = generateAllAutoReminders(activeInstitution);
      if (newMessages.length > 0) {
        appendAutoReminderMessages(activeInstitution.id, newMessages);
        console.log(`🔔 ${newMessages.length} otomatik hatırlatma mesajı oluşturuldu`);
      }
    };

    const initialTimer = setTimeout(checkReminders, 1000);
    const interval = setInterval(checkReminders, 10 * 60 * 1000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeInstitution?.id]);

  // Mobil menü ESC ile kapat
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isMobileMenuOpen]);

  // Mobil menü açıkken body scroll kilidi
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  // 🔒 Auth oturumu yoksa LoginModal aç
  useEffect(() => {
    if (!isSupabaseLoading && !isAuthenticated) {
      setIsLoginModalOpen(true);
    }
  }, [isSupabaseLoading, isAuthenticated]);

  // 🎨 Arkaplan fotoğrafını uygula
  useEffect(() => {
    if (activeInstitution?.backgroundUrl) {
      document.body.style.backgroundImage = `url(${activeInstitution.backgroundUrl})`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundAttachment = 'fixed';
      document.body.style.backgroundRepeat = 'no-repeat';
    } else {
      document.body.style.backgroundImage = '';
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
      document.body.style.backgroundAttachment = '';
      document.body.style.backgroundRepeat = '';
    }
  }, [activeInstitution?.backgroundUrl]);

  // ==================== HANDLERS ====================
  const handleSelectInstitution = (institutionId) => {
    if (!rolePermissions.canSwitchInstitution) return;
    selectInstitution(institutionId);
  };

  const handleBranchChange = (branchName) => {
    if (isBranchLocked) return;
    setActiveBranch(activeInstitution.id, branchName);
  };

  const handleUserLogin = (user) => {
    setIsLoginModalOpen(false);
    if (user.type === 'manager') {
      impersonateManager(user.raw);
      const targetInst =
        institutions.find(
          (i) =>
            i.id ===
            (user.raw.institutionId === 'ALL'
              ? selectedInstitutionId
              : user.raw.institutionId)
        ) || activeInstitution;
      setBranchFilter(
        user.raw.branch && user.raw.branch !== 'ALL' ? user.raw.branch : 'ALL'
      );
      toast.success(
        `Hoş geldiniz ${user.raw.fullName} (@${user.raw.username}) — ${targetInst.name} (${
          user.raw.branch === 'ALL' ? 'Tüm Şubeler' : user.raw.branch
        })`
      );
      return;
    }

    if (user.type === 'teacher') {
      setState((prev) => ({
        ...prev,
        activeRole: 'Öğretmen',
        activeManagerId: user.id,
        selectedInstitutionId: user.institutionId,
        admin: {
          fullName: user.fullName,
          username: user.username,
          email: '',
          role: 'Öğretmen',
        },
        institutions: prev.institutions.map((inst) =>
          inst.id === user.institutionId
            ? { ...inst, activeBranch: user.branch || inst.activeBranch }
            : inst
        ),
      }));
      setBranchFilter(user.branch || 'ALL');
      toast.success(`Hoş geldiniz ${user.fullName} (@${user.username}) — Öğretmen`);
      return;
    }

    if (user.type === 'student') {
      setState((prev) => ({
        ...prev,
        activeRole: 'Veli',
        activeManagerId: user.id,
        selectedInstitutionId: user.institutionId,
        admin: {
          fullName: `${user.fullName} Velisi`,
          username: user.username,
          email: '',
          role: 'Veli',
        },
        institutions: prev.institutions.map((inst) =>
          inst.id === user.institutionId
            ? { ...inst, activeBranch: user.branch || inst.activeBranch }
            : inst
        ),
      }));
      setBranchFilter(user.branch || 'ALL');
      toast.success(`Hoş geldiniz ${user.fullName} (@${user.username}) — Veli`);
    }
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Çıkış hatası:', error);
        toast.error('Çıkış yapılamadı');
        return;
      }
      setIsMobileMenuOpen(false);
      setIsLoginModalOpen(true);
      toast.success('Çıkış yapıldı');
    } catch (err) {
      console.error('Çıkış hatası:', err);
      toast.error('Çıkış yapılamadı');
    }
  };

  const handleMigrateLegacyPassword = (managerId, newHash) => {
    migrateLegacyPassword(managerId, newHash);
  };

  const handleAddManager = async (newManager) => {
    if (!rolePermissions.canManageManagers) {
      toast.error('Yetkisiz işlem: Yönetici ekleme yetkiniz yok.');
      return;
    }
    const plainPass = newManager._plainPasswordForToast || '';
    const result = await addManager(newManager, plainPass);
    if (result.ok) {
      toast.success(
        `"${newManager.fullName}" (@${newManager.username}) oluşturuldu. ` +
          `Şifre: ${plainPass} (bu mesaj 3.5 sn sonra kaybolur — lütfen kullanıcıya iletin!)`
      );
    } else {
      toast.error(`Yönetici eklenemedi: ${result.error || 'Bilinmeyen hata'}`);
    }
  };

  const handleRemoveManager = async (managerId) => {
    if (!rolePermissions.canManageManagers) {
      toast.error('Yetkisiz işlem: Yönetici silme yetkiniz yok.');
      return;
    }

    const result = await removeManager(managerId);
    if (result.ok) {
      toast.success('Yönetici kaydı sistemden kaldırıldı.');
    } else {
      toast.error('Yönetici silinirken bir hata oluştu.');
    }
  };

  const handleAddInstitution = (newInstitution) => {
    if (!rolePermissions.canManageInstitutions) {
      toast.error('Yetkisiz işlem: Yeni kurum ekleme yetkiniz yok.');
      return;
    }
    addInstitution(newInstitution);
    return newInstitution;
  };

  const handleRemoveInstitution = async (institutionId) => {
    if (!rolePermissions.canManageInstitutions) {
      toast.error('Yetkisiz işlem: Kurum silme yetkiniz yok.');
      return;
    }

    // Supabase'den kurumu sil (CASCADE ile yöneticiler otomatik silinir)
    const { deleteInstitution } = await import('./lib/supabaseHelpers');
    const success = await deleteInstitution(institutionId);

    if (success) {
      // Yerel state'te yöneticileri temizle (DB'de cascade çalıştı)
      const filteredManagers = managers.filter((m) => m.institutionId !== institutionId);
      setManagers(filteredManagers);
      removeInstitution(institutionId);
      toast.success('Kurum ve bağlı yöneticileri başarıyla silindi.');
    } else {
      toast.error('Kurum silinirken bir hata oluştu.');
    }
  };

  const handleAddTeacher = async (institutionId, teacherData) => {
    if (
      !rolePermissions.canManageInstitutions &&
      activeRole !== 'Kurum Yöneticisi' &&
      activeRole !== 'Şube Yöneticisi'
    ) {
      toast.error('Yetkisiz işlem: Öğretmen ekleme yetkiniz yok.');
      return;
    }

    const result = await addTeacherWithCredentials(institutionId, teacherData);
    if (!result) return;

    toast.success(
      `"${result.teacher.name}" eklendi. Kullanıcı Adı: ${result.username} — Şifre: ${result.password}`
    );
  };

  const handleAddStudent = async (institutionId, studentData) => {
    if (!rolePermissions.canEditStudents) {
      toast.error('Yetkisiz işlem: Öğrenci ekleme yetkiniz yok.');
      return;
    }

    const result = await addStudentWithCredentials(institutionId, studentData);
    if (!result) return;

    toast.success(
      `"${result.student.name}" eklendi. Kullanıcı Adı: ${result.username} — Şifre: ${result.password}`
    );
  };

  const handleRemoveStudent = async (institutionId, studentId) => {
    if (!rolePermissions.canEditStudents) {
      toast.error('Yetkisiz işlem: Öğrenci silme yetkiniz yok.');
      return;
    }

    try {
      const { deleteRecord } = await import('./lib/supabaseCrud');
      await deleteRecord('students', studentId);

      updateInstitutionById(institutionId, (inst) => ({
        ...inst,
        students: (inst.students || []).filter((s) => s.id !== studentId),
      }));

      console.log('✅ Öğrenci Supabase\'den silindi:', studentId);
      toast.success('Öğrenci kaydı kaldırıldı.');
    } catch (err) {
      console.error('❌ Öğrenci silme hatası:', err);
      toast.error(`Silinemedi: ${err.message || 'Bilinmeyen hata'}`);
    }
  };

  const handleRemoveTeacher = async (institutionId, teacherId) => {
    if (
      !rolePermissions.canManageInstitutions &&
      activeRole !== 'Kurum Yöneticisi' &&
      activeRole !== 'Şube Yöneticisi'
    ) {
      toast.error('Yetkisiz işlem: Öğretmen silme yetkiniz yok.');
      return;
    }

    try {
      const { deleteRecord } = await import('./lib/supabaseCrud');
      await deleteRecord('teachers', teacherId);

      updateInstitutionById(institutionId, (inst) => {
        const updatedStudents = (inst.students || []).map((s) =>
          s.teacherId === teacherId
            ? { ...s, teacherId: '', teacherName: 'Atanmadı' }
            : s
        );

        return {
          ...inst,
          teachers: (inst.teachers || []).filter((t) => t.id !== teacherId),
          students: updatedStudents,
        };
      });

      console.log('✅ Öğretmen Supabase\'den silindi:', teacherId);
      toast.success('Öğretmen kaydı ve ilgili öğrenci atamaları kaldırıldı.');
    } catch (err) {
      console.error('❌ Öğretmen silme hatası:', err);
      toast.error(`Silinemedi: ${err.message || 'Bilinmeyen hata'}`);
    }
  };

  // ==================== ÖZEL İŞLEMLER ====================

  const handleQuickMarkAttendance = (
    institutionId,
    { student, status, lessonTitle, date }
  ) => {
    if (!rolePermissions.canEditAttendance) {
      toast.error('Yetkisiz işlem: Yoklama alma yetkiniz yok.');
      return;
    }

    const isAbsent = status === 'Gelmedi';
    const parentPhone = student.parentPhone || 'Kayıtlı Veli Numarası';
    const targetDate = date || new Date().toISOString().slice(0, 10);

    updateInstitutionById(institutionId, (inst) => {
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
            : crypto.randomUUID(),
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
              readBy: [],
            },
            ...(inst.messages || []),
          ]
        : inst.messages || [];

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

    // Supabase'e kaydet (upsert veya create/update)
    import('./lib/supabaseCrud').then(async ({ createRecord, updateRecord, attendanceToDb }) => {
      try {
        const inst = institutions.find((i) => i.id === institutionId);
        const savedRec = (inst?.attendance || []).find(
          (a) => a.date === targetDate && a.studentId === student.id && a.lessonTitle === lessonTitle
        );
        if (savedRec) {
          // Varsa güncelle veya ekle
          const dbData = attendanceToDb(savedRec, institutionId);
          await createRecord('attendance', dbData).catch(async () => {
            await updateRecord('attendance', savedRec.id, dbData);
          });
        }
      } catch (err) {
        console.error('❌ Yoklama DB kayıt hatası:', err);
      }
    });

    if (isAbsent) {
      toast.warning(
        `${student.name} "Gelmedi" olarak işaretlendi — Veliye (${parentPhone}) otomatik bildirim gönderildi!`
      );
    } else {
      toast.success(`${student.name} için yoklama: "${status}" kaydedildi.`);
    }
  };

  const handleCollectStudentInstallment = (institutionId, student, amount) => {
    if (!rolePermissions.canEditFinancials) {
      toast.error('Yetkisiz işlem: Muhasebe işlemi yapma yetkiniz yok.');
      return;
    }

    const payAmt = Number(amount) || 0;
    if (payAmt <= 0) return;
    const receiptNo = `MKB-2026-${Date.now().toString().slice(-4)}`;
    const today = new Date().toISOString().slice(0, 10);

    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      students: (inst.students || []).map((s) => {
        if (s.id !== student.id) return s;
        const nextPaid = Math.min(
          Number(s.fee) || 0,
          (Number(s.paid) || 0) + payAmt
        );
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

    toast.success(
      `${student.name} için ${payAmt.toLocaleString(
        'tr-TR'
      )} TL tahsil edildi ve ${receiptNo} numaralı makbuz kesildi.`
    );
  };

  const handleAddMakeupRequest = async (institutionId, request) => {
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      makeupRequests: [request, ...(inst.makeupRequests || [])],
    }));
    try {
      const { createRecord, makeupRequestToDb } = await import('./lib/supabaseCrud');
      await createRecord('makeup_requests', makeupRequestToDb(request, institutionId));
      toast.success(
        `${request.studentName} için ${request.requestedDay} ${request.requestedTime} telafi talebi oluşturuldu.`
      );
    } catch (err) {
      console.error('❌ Telafi talebi kaydedilemedi:', err);
      toast.error('Telafi talebi oluşturuldu ancak kalıcı olarak kaydedilemedi.');
    }
  };

  const handleApproveMakeupRequest = (institutionId, requestId, stage) => {
    if (!rolePermissions.canEditLessons && !rolePermissions.canEditAttendance) {
      toast.error('Yetkisiz işlem: Telafi onaylama yetkiniz yok.');
      return;
    }

    const inst = institutions.find((i) => i.id === institutionId);
    const req = (inst?.makeupRequests || []).find((r) => r.id === requestId);
    let approvedItem = null;
    const updatedReq = req
      ? {
          ...req,
          teacherApproval:
            stage === 'teacher' ? 'Onaylandı' : req.teacherApproval,
          adminApproval: stage === 'admin' ? 'Onaylandı' : req.adminApproval,
        }
      : null;

    if (updatedReq && updatedReq.teacherApproval === 'Onaylandı' && updatedReq.adminApproval === 'Onaylandı') {
      approvedItem = updatedReq;
    }

    const nextLessons =
      approvedItem && stage === 'admin'
        ? [
            {
              id: `les-mk-${Date.now()}`,
              title: `[Telafi] ${approvedItem.studentName} - ${approvedItem.originalLesson}`,
              subject: (inst.subjects && inst.subjects[0]) || 'Telafi Dersi',
              branch: approvedItem.branch || inst.activeBranch,
              teacher: approvedItem.teacherName || 'Branş Öğretmeni',
              day: approvedItem.requestedDay,
              time: approvedItem.requestedTime,
              capacity: 1,
              enrolledCount: 1,
            },
            ...(inst.lessons || []),
          ]
        : inst?.lessons || [];

    const nextStudents =
      approvedItem && stage === 'admin'
        ? (inst.students || []).map((s) =>
            s.id === approvedItem.studentId
              ? {
                  ...s,
                  makeupCredits: Math.max(
                    0,
                    (Number(s.makeupCredits) || 1) - 1
                  ),
                }
              : s
          )
        : inst?.students || [];

    updateInstitutionById(institutionId, (i) => ({
      ...i,
      makeupRequests: (i.makeupRequests || []).map((r) =>
        r.id === requestId
          ? {
              ...r,
              teacherApproval:
                stage === 'teacher' ? 'Onaylandı' : r.teacherApproval,
              adminApproval: stage === 'admin' ? 'Onaylandı' : r.adminApproval,
            }
          : r
      ),
      lessons: nextLessons,
      students: nextStudents,
    }));

    // Kalıcı mod: onayı ve (tam onaydaysa) telafi dersini DB'ye yaz
    if (updatedReq) {
      import('./lib/supabaseCrud').then(async ({ updateRecord, createRecord, lessonToDb }) => {
        try {
          await updateRecord('makeup_requests', requestId, {
            teacher_approval: updatedReq.teacherApproval || null,
            admin_approval: updatedReq.adminApproval || null,
          });
          if (approvedItem && stage === 'admin') {
            const telafi = nextLessons[0];
            await createRecord('lessons', lessonToDb(telafi, institutionId));
            const student = (nextStudents || []).find((s) => s.id === approvedItem.studentId);
            if (student && student.makeupCredits !== undefined) {
              await updateRecord('students', student.id, {
                makeup_credits: student.makeupCredits,
              });
            }
          }
        } catch (err) {
          console.error('❌ Telafi onayı DB yazımı başarısız:', err);
          toast.error('Onay yapıldı ancak kalıcı olarak kaydedilemedi.');
        }
      });
    }

    toast.success(
      stage === 'teacher'
        ? 'Öğretmen telafi saatini onayladı. Yönetim onayı bekleniyor.'
        : 'Yönetim onayladı! Telafi dersi haftalık programa eklendi ve öğrencinin telafi hakkı güncellendi.'
    );
  };

  const handleRemoveMakeupRequest = (institutionId, requestId) => {
    if (!rolePermissions.canEditLessons && !rolePermissions.canEditAttendance) {
      toast.error('Yetkisiz işlem: Telafi talebi silme yetkiniz yok.');
      return;
    }
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      makeupRequests: (inst.makeupRequests || []).filter(
        (r) => r.id !== requestId
      ),
    }));
    import('./lib/supabaseCrud').then(({ deleteRecord }) =>
      deleteRecord('makeup_requests', requestId).catch((err) => {
        console.error('❌ Telafi talebi DB silinemedi:', err);
        toast.error('Telafi talebi silindi ancak kalıcı silinemedi.');
      })
    );
    toast.success('Telafi talebi silindi.');
  };

  const handleIncrementTeacherLesson = (institutionId, teacherId) => {
    if (!rolePermissions.canEditLessons) {
      toast.error('Yetkisiz işlem: Ders sayacı güncelleme yetkiniz yok.');
      return;
    }
    updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      teachers: (inst.teachers || []).map((t) =>
        t.id === teacherId
          ? { ...t, completedLessons: (Number(t.completedLessons) || 0) + 1 }
          : t
      ),
    }));
    toast.success('Öğretmenin verdiği ders sayacına +1 ders işlendi.');
  };

  const handleRecordTeacherPayout = (institutionId, teacher, payoutAmount) => {
    if (!rolePermissions.canEditFinancials) {
      toast.error('Yetkisiz işlem: Öğretmen hakedişi ödeme yetkiniz yok.');
      return;
    }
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
    toast.success(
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
    toast.success(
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
    toast.success('Veli yanıtı öğretmene iletildi.');
  };

  const handleSendDirectMessage = async (institutionId, payload) => {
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
      senderRole: senderRole || activeRole,
      senderName:
        senderName ||
        (activeRole === 'Veli'
          ? `${studentName || 'Öğrenci'} Velisi`
          : activeManager?.fullName || activeRole),
      text: (text || '').trim(),
      time: nowStr,
      attachments,
    };

    // Önce veritabanına kaydet (öncekleme için)
    let dbSuccess = true;
    let convId = null;

    try {
      const existingConv = await supabase
        .from('direct_conversations')
        .select('*')
        .eq('institution_id', institutionId)
        .eq('recipient_id', recipientId)
        .eq('student_id', studentId || null)
        .single();

      if (existingConv.data) {
        const messages = [...(existingConv.data.messages || []), newMsg];
        const { error } = await supabase
          .from('direct_conversations')
          .update({
            messages,
            updated_at: nowStr,
          })
          .eq('id', existingConv.data.id);

        if (error) {
          console.error('❌ Direct mesaj güncellenemedi:', error);
          dbSuccess = false;
        } else {
          convId = existingConv.data.id;
        }
      } else {
        const { data: createdConv, error } = await supabase
          .from('direct_conversations')
          .insert([{
            id: `conv-${Date.now()}`,
            institution_id: institutionId,
            branch: branch || activeInstitution?.activeBranch,
            student_name: studentName || 'Genel Veli İletişimi',
            student_id: studentId || null,
            parent_name: `${studentName || 'Öğrenci'} Velisi`,
            recipient_id: recipientId,
            recipient_name: recipientName,
            recipient_role: recipientRole,
            recipient_detail: recipientDetail || recipientRole,
            updated_at: nowStr,
            messages: [newMsg],
          }])
          .select('id')
          .single();

        if (error) {
          console.error('❌ Direct mesaj eklenemedi:', error);
          dbSuccess = false;
        } else {
          convId = createdConv.id;
        }
      }
    } catch (err) {
      console.error('❌ Direct mesaj database hatası:', err);
      dbSuccess = false;
    }

    // Veritabanı başarılıysa yerel state'i güncelle
    if (dbSuccess) {
      updateInstitutionById(institutionId, (inst) => {
        const existingList = inst.directConversations || [];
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
          id: convId,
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
    }

    toast.success(
      `${recipientName || 'Alıcı'} ile mesaj (${
        attachments.length > 0 ? `${attachments.length} ek dosya dahil` : 'metin'
      }) iletildi.`
    );
  };

  const handleDeleteDirectConversation = (conversationId) => {
    directConversations.remove(activeInstitution?.id, conversationId);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!rolePermissions.canEditSettings) {
      toast.error('Yetkisiz işlem: Ayarları düzenleme yetkiniz yok.');
      return;
    }
    const result = await updateSettings({
      adminFullName: adminNameInput,
      institutionName: institutionNameInput,
      makeupCancelHours: makeupHoursInput,
      institutionId: activeInstitution.id,
    });
    if (result && result.ok === false) {
      toast.error('Ayarlar kaydedilemedi: ' + (result.error || 'bilinmeyen hata'));
      return;
    }
    toast.success('Ayarlar kaydedildi.');
  };

  const handleResetDemo = () => {
    if (!rolePermissions.canManageInstitutions) {
      toast.error('Yetkisiz işlem: Demo verilerini sıfırlama yetkiniz yok.');
      return;
    }
    resetDemo();
    setBranchFilter('ALL');
    toast.success('Tüm kurumlar, yöneticiler ve veriler sıfırlandı.');
  };

  const handleBackgroundUpload = async (e) => {
    if (activeRole !== 'Süper Yönetici') {
      toast.error('Yetkisiz işlem: Sadece Süper Yönetici arkaplan değiştirebilir.');
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Dosya 5 MB sınırını aşıyor.');
      return;
    }

    try {
      toast.info('Arkaplan yükleniyor...');

      const uploaded = await uploadBackground(file, activeInstitution.id);

      const { error } = await supabase
        .from('institutions')
        .update({ background_url: uploaded.url })
        .eq('id', activeInstitution.id);

      if (error) throw error;

      updateInstitutionById(activeInstitution.id, (inst) => ({
        ...inst,
        backgroundUrl: uploaded.url,
      }));

      toast.success('Arkaplan fotoğrafı yüklendi!');
    } catch (err) {
      console.error('Arkaplan yükleme hatası:', err);
      toast.error(`Arkaplan yüklenemedi: ${err.message}`);
    }
  };

  const handleBackgroundRemove = async () => {
    if (activeRole !== 'Süper Yönetici') {
      toast.error('Yetkisiz işlem: Sadece Süper Yönetici arkaplan değiştirebilir.');
      return;
    }

    try {
      const { error } = await supabase
        .from('institutions')
        .update({ background_url: null })
        .eq('id', activeInstitution.id);

      if (error) throw error;

      updateInstitutionById(activeInstitution.id, (inst) => ({
        ...inst,
        backgroundUrl: null,
      }));

      toast.success('Arkaplan kaldırıldı.');
    } catch (err) {
      console.error('Arkaplan kaldırma hatası:', err);
      toast.error('Arkaplan kaldırılamadı.');
    }
  };

  // ==================== RENDER ====================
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

  if (isSupabaseLoading) {
    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mx-auto"></div>
          <p className="mt-4 text-sm text-slate-400">Veriler yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (supabaseError) {
    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center p-4">
        <div className="max-w-md rounded-2xl border border-rose-500/30 bg-[#0b1020]/30 backdrop-blur-md p-6">
          <h2 className="text-lg font-bold text-rose-400">Bağlantı Hatası</h2>
          <p className="mt-2 text-sm text-slate-300">{supabaseError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  if (!activeInstitution) {
    // Oturum var ama kurum yok → gerçek hata; oturum yoksa giriş ekranına düş
    if (isAuthenticated) {
      return (
        <div className="min-h-screen bg-[#060913] flex items-center justify-center p-4">
          <div className="max-w-md rounded-2xl border border-slate-700 bg-[#0b1020]/30 backdrop-blur-md p-6 text-center">
            <p className="text-sm text-slate-400">
              Kurum bulunamadı. Yönetici hesabınıza bir kurum atanmadı.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-600"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center p-4">
        <div className="max-w-md rounded-2xl border border-slate-700 bg-[#0b1020]/30 backdrop-blur-md p-6 text-center">
          <p className="text-sm text-slate-400">Devam etmek için lütfen giriş yapın.</p>
          <button
            onClick={() => setIsLoginModalOpen(true)}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Giriş Yap
          </button>
        </div>
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          managers={managers || []}
          institutions={institutions}
          onLoginSuccess={handleUserLogin}
          onMigrateLegacyPassword={handleMigrateLegacyPassword}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-100 flex relative">
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          if (isAuthenticated || admin?.username) {
            setIsLoginModalOpen(false);
          }
        }}
        managers={managers || []}
        institutions={institutions}
        onLoginSuccess={handleUserLogin}
        onMigrateLegacyPassword={handleMigrateLegacyPassword}
      />

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        manager={activeManager}
        onChangePassword={async (managerId, newPassword, oldPassword) => {
          try {
            await changePassword(managerId, newPassword, oldPassword);
            toast.success('Şifreniz başarıyla değiştirildi!');
          } catch (err) {
            console.error('Şifre değiştirme hatası:', err);
            toast.error('Şifre değiştirilemedi: ' + (err?.message || 'bilinmeyen hata'));
          }
        }}
      />

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-slate-800/80 bg-[#080c18] flex flex-col justify-between transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 border-b border-slate-800/80">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-white">
                    {filteredInstitution?.name || activeInstitution.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {activeRole} • {activeInstitution.city}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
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
                  ? institutions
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
                  ? (filteredInstitution?.messages || []).filter(
                      (m) => !m.readBy || !m.readBy.includes(activeManagerId)
                    ).length
                  : item.badge;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    setIsMobileMenuOpen(false);
                  }}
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
          <div className="flex items-center gap-2.5 rounded-xl bg-[#0d1428]/25 backdrop-blur-sm p-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">
                {admin.fullName || 'Kullanıcı'}
              </div>
              <div className="truncate text-[11px] text-indigo-300 font-mono">
                @{activeRole === 'Veli' || activeRole === 'Öğretmen'
                  ? (admin.username || 'admin')
                  : (activeManager?.username || admin.username || 'admin')}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsChangePasswordOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500 hover:text-slate-950"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Şifremi Değiştir</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#070b16] px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="flex w-full items-center gap-2 sm:w-auto sm:flex-1 sm:max-w-md">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#0c1224] text-slate-300 hover:bg-slate-800 hover:text-white lg:hidden"
              title="Menüyü aç"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Öğrenci, ders, yoklama veya deneme ara..."
                className="w-full rounded-xl border border-slate-800 bg-[#0c1224] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </header>

        <main className="flex-1 space-y-4 p-4 sm:space-y-6 sm:p-6">
          {activeNav === 'overview' && (
            <>
              <OverviewDashboard
                institution={filteredInstitution}
                branchFilter={effectiveBranchFilter}
                rolePermissions={rolePermissions}
                activeRole={activeRole}
                onNavigate={setActiveNav}
              />

              {activeRole !== 'Süper Yönetici' && rolePermissions.canManageManagers && (
                <ManagerRegistryPanel
                  institutions={institutions}
                  managers={managers || []}
                  activeRole={activeRole}
                  activeManagerId={activeManagerId}
                  activeInstitution={activeInstitution}
                  onAddManager={handleAddManager}
                  onRemoveManager={handleRemoveManager}
                />
              )}

              <InstitutionDataPanel
                institution={filteredInstitution}
                searchQuery={searchQuery}
                branchFilter={effectiveBranchFilter}
                onBranchFilterChange={(val) => {
                  if (!isBranchLocked) setBranchFilter(val);
                }}
                rolePermissions={rolePermissions}
                activeRole={activeRole}
                onAddStudent={handleAddStudent}
                onRemoveStudent={handleRemoveStudent}
                onCollectStudentInstallment={handleCollectStudentInstallment}
                onAddLesson={collections.lessons.add}
                onRemoveLesson={collections.lessons.remove}
                onAddMakeupRequest={handleAddMakeupRequest}
                onApproveMakeupRequest={handleApproveMakeupRequest}
                onRemoveMakeupRequest={handleRemoveMakeupRequest}
                onAddAccounting={collections.accounting.add}
                onRemoveAccounting={collections.accounting.remove}
                onAddAttendance={collections.attendance.add}
                onQuickMarkAttendance={handleQuickMarkAttendance}
                onRemoveAttendance={collections.attendance.remove}
                onAddExam={collections.exams.add}
                onRemoveExam={collections.exams.remove}
              />
            </>
          )}

          {activeNav === 'teachers' && (
            <TeachersPanel
              institution={filteredInstitution}
              branchFilter={effectiveBranchFilter}
              canEdit={
                rolePermissions.canManageInstitutions ||
                activeRole === 'Kurum Yöneticisi' ||
                activeRole === 'Şube Yöneticisi'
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
              institution={filteredInstitution}
              managers={(managers || []).filter(
                (m) =>
                  m.institutionId === activeInstitution.id ||
                  m.institutionId === 'ALL'
              )}
              activeManager={activeManager}
              activeManagerId={activeManagerId}
              branchFilter={effectiveBranchFilter}
              canPost={[
                'Süper Yönetici',
                'Kurum Yöneticisi',
                'Şube Yöneticisi',
                'Öğretmen',
              ].includes(activeRole)}
              onAddMessage={collections.messages.add}
              activeRole={activeRole}
              onRemoveMessage={collections.messages.remove}
              onAddHomeworkThread={handleAddHomeworkThread}
              onReplyHomeworkThread={handleReplyHomeworkThread}
              onSendDirectMessage={handleSendDirectMessage}
            />
          )}

          {forcedDataTab && (
            <InstitutionDataPanel
              institution={filteredInstitution}
              searchQuery={searchQuery}
              branchFilter={effectiveBranchFilter}
              onBranchFilterChange={(val) => {
                if (!isBranchLocked) setBranchFilter(val);
              }}
              rolePermissions={rolePermissions}
              activeRole={activeRole}
              forcedTab={forcedDataTab}
              onAddStudent={handleAddStudent}
              onRemoveStudent={handleRemoveStudent}
              onCollectStudentInstallment={handleCollectStudentInstallment}
              onAddLesson={collections.lessons.add}
              onRemoveLesson={collections.lessons.remove}
              onAddMakeupRequest={handleAddMakeupRequest}
              onApproveMakeupRequest={handleApproveMakeupRequest}
              onRemoveMakeupRequest={handleRemoveMakeupRequest}
              onAddAccounting={collections.accounting.add}
              onRemoveAccounting={collections.accounting.remove}
              onAddAttendance={collections.attendance.add}
              onQuickMarkAttendance={handleQuickMarkAttendance}
              onRemoveAttendance={collections.attendance.remove}
              onAddExam={collections.exams.add}
              onRemoveExam={collections.exams.remove}
            />
          )}

          {activeNav === 'settings' && rolePermissions.canEditSettings && (
            <>
              {rolePermissions.canManageManagers && (
                <ManagerRegistryPanel
                  institutions={institutions}
                  managers={managers || []}
                  activeRole={activeRole}
                  activeManagerId={activeManagerId}
                  activeInstitution={activeInstitution}
                  onAddManager={handleAddManager}
                  onRemoveManager={handleRemoveManager}
                />
              )}

              <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-12">
                <form
                  onSubmit={handleSaveSettings}
                  className="rounded-2xl border border-slate-800/80 bg-[#0b1020]/30 backdrop-blur-md p-4 sm:p-6 xl:col-span-7"
                >
                  <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        {admin.fullName}
                      </h2>
                      <p className="text-xs text-slate-400">
                        @{activeRole === 'Veli' || activeRole === 'Öğretmen'
                          ? (admin.username || 'admin')
                          : (activeManager?.username || admin.username)}{' '}
                        • {rolePermissions.title}
                      </p>
                    </div>
                    <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                      Supabase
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
                        className="w-full rounded-xl border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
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
                            onChange={(e) =>
                              setInstitutionNameInput(e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs text-slate-400">
                            Telafi İptal Süre Kuralı (Ders saatinden en geç kaç
                            saat önce)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="72"
                            value={makeupHoursInput}
                            onChange={(e) =>
                              setMakeupHoursInput(e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3.5 space-y-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
                            🔔 Otomatik Hatırlatma Ayarları
                          </div>

                          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                            <div>
                              <label className="mb-1.5 block text-[11px] text-slate-400">
                                Ödeme Hatırlatma (kaç gün önce?)
                              </label>
                              <input
                                type="number"
                                min="1"
                                max="30"
                                value={
                                  activeInstitution.paymentReminderDaysBefore || 3
                                }
                                onChange={(e) =>
                                  updateReminderSettings({
                                    institutionId: activeInstitution.id,
                                    paymentReminderDaysBefore: e.target.value,
                                    paymentReminderDaysAfter:
                                      activeInstitution.paymentReminderDaysAfter ||
                                      3,
                                    lessonReminderHoursBefore:
                                      activeInstitution.lessonReminderHoursBefore ||
                                      2,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                              />
                              <p className="mt-1 text-[10px] text-slate-500">
                                Vade tarihinden kaç gün önce
                              </p>
                            </div>

                            <div>
                              <label className="mb-1.5 block text-[11px] text-slate-400">
                                Gecikmiş Ödeme (kaç gün sonra?)
                              </label>
                              <input
                                type="number"
                                min="1"
                                max="30"
                                value={
                                  activeInstitution.paymentReminderDaysAfter || 3
                                }
                                onChange={(e) =>
                                  updateReminderSettings({
                                    institutionId: activeInstitution.id,
                                    paymentReminderDaysBefore:
                                      activeInstitution.paymentReminderDaysBefore ||
                                      3,
                                    paymentReminderDaysAfter: e.target.value,
                                    lessonReminderHoursBefore:
                                      activeInstitution.lessonReminderHoursBefore ||
                                      2,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                              />
                              <p className="mt-1 text-[10px] text-slate-500">
                                Vade geçtikten kaç gün sonra
                              </p>
                            </div>

                            <div>
                              <label className="mb-1.5 block text-[11px] text-slate-400">
                                Ders Hatırlatma (kaç saat önce?)
                              </label>
                              <input
                                type="number"
                                min="1"
                                max="24"
                                value={
                                  activeInstitution.lessonReminderHoursBefore || 2
                                }
                                onChange={(e) =>
                                  updateReminderSettings({
                                    institutionId: activeInstitution.id,
                                    paymentReminderDaysBefore:
                                      activeInstitution.paymentReminderDaysBefore ||
                                      3,
                                    paymentReminderDaysAfter:
                                      activeInstitution.paymentReminderDaysAfter ||
                                      3,
                                    lessonReminderHoursBefore: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-800 bg-[#080d1a]/25 backdrop-blur-sm px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                              />
                              <p className="mt-1 text-[10px] text-slate-500">
                                Ders başlamasından kaç saat önce
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap gap-2">
                      {rolePermissions.canManageInstitutions && (
                        <button
                          type="button"
                          onClick={handleResetDemo}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#10172b] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Demo Verilerini Sıfırla</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Ayarları Kaydet</span>
                    </button>
                  </div>
                </form>

                <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0b1020]/30 backdrop-blur-md p-4 sm:p-6 xl:col-span-5">
                  <div>
                    <div className="flex items-center gap-2 text-base font-bold text-white">
                      <Layers className="h-4 w-4 text-indigo-400" />
                      <span>Kurum Yapısı & Veri Dışa Aktarma</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Seçili kuruma ait şubeler, branşlar ve tek tıkla Excel
                      (CSV) rapor çıktısı.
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

                    <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5">
                      <div className="mb-1 text-xs font-bold text-amber-300">
                        🔐 Hesap Güvenliği
                      </div>
                      <p className="mb-2 text-[11px] text-slate-400">
                        Şifrenizi istediğiniz zaman değiştirebilirsiniz.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsChangePasswordOpen(true)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500 hover:text-slate-950"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Şifremi Değiştir</span>
                      </button>
                    </div>

                    {activeRole === 'Süper Yönetici' && (
                      <div className="mt-5 rounded-xl border border-violet-500/30 bg-violet-500/5 p-3.5">
                        <div className="mb-1 text-xs font-bold text-violet-300">
                          🎨 Kurum Arkaplanı
                        </div>
                        <p className="mb-2 text-[11px] text-slate-400">
                          Tüm uygulamanın arkaplanına bir fotoğraf yükleyin.
                        </p>

                        {activeInstitution.backgroundUrl && (
                          <div className="mb-2 flex items-center gap-2">
                            <img
                              src={activeInstitution.backgroundUrl}
                              alt="Arkaplan"
                              className="h-12 w-20 rounded-lg object-cover border border-slate-700"
                            />
                            <button
                              type="button"
                              onClick={handleBackgroundRemove}
                              className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500 hover:text-white"
                            >
                              Kaldır
                            </button>
                          </div>
                        )}

                        <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500 hover:text-white">
                          <span>📷 Fotoğraf Yükle</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleBackgroundUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      downloadInstitutionReportCSV(
                        activeInstitution,
                        admin,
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

              {(rolePermissions.canManageInstitutions ||
                rolePermissions.canManageAllBranches) && (
                <InstitutionManager
                  institutions={institutions}
                  selectedInstitutionId={activeInstitution.id}
                  onSelectInstitution={handleSelectInstitution}
                  onAddInstitution={handleAddInstitution}
                  onRemoveInstitution={handleRemoveInstitution}
                  onAddBranch={addBranch}
                  onRemoveBranch={removeBranch}
                  onAddSubject={addSubject}
                  onRemoveSubject={removeSubject}
                  canCreateInstitution={rolePermissions.canManageInstitutions}
                  canManageBranchesAndSubjects={rolePermissions.canManageAllBranches}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}