import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAppStore } from '../store/useAppStore';

export function useSupabaseSync() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const setState = useAppStore((s) => s.setState);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        console.log('📥 Supabase\'den veriler yükleniyor...');

        if (!isSupabaseConfigured) {
          console.error('❌ Supabase istemcisi yapılandırılmamış');
          setError('Supabase istemcisi yapılandırılmamış');
          setIsLoading(false);
          return;
        }

        // 1. Auth kullanıcısını al
        const { data: { user: authUser } } = await supabase.auth.getUser();

        if (!authUser) {
          console.log('ℹ️ Oturum yok — giriş gerekli');
          setIsAuthenticated(false);
          setState((prev) => ({
            ...prev,
            activeRole: null,
            activeManagerId: null,
            admin: {
              fullName: '',
              username: '',
              email: '',
              role: null,
            },
          }));
          setIsLoading(false);
          return;
        }

        setIsAuthenticated(true);
        const authUsername = authUser.email?.split('@')[0] || '';

        // 2. Tüm tabloları paralel çek
        const [
          { data: institutions, error: instError },
          { data: managers, error: mgrError },
          { data: teachers, error: tchError },
          { data: students, error: stuError },
          { data: lessons, error: lesError },
          { data: attendance, error: attError },
          { data: exams, error: exmError },
          { data: accounting, error: accError },
          { data: messages, error: msgError },
          { data: conversations, error: convError },
          { data: homework, error: hwError },
          { data: makeup, error: mkError },
        ] = await Promise.all([
          supabase.from('institutions').select('*').order('created_at', { ascending: true }),
          supabase.from('managers').select('*'),
          supabase.from('teachers').select('*'),
          supabase.from('students').select('*'),
          supabase.from('lessons').select('*'),
          supabase.from('attendance').select('*'),
          supabase.from('exams').select('*'),
          supabase.from('accounting').select('*'),
          supabase.from('messages').select('*'),
          supabase.from('direct_conversations').select('*'),
          supabase.from('homework_threads').select('*'),
          supabase.from('makeup_requests').select('*'),
        ]);

        // Hata kontrolü
        if (instError) throw instError;
        if (mgrError) throw mgrError;
        if (tchError) throw tchError;
        if (stuError) throw stuError;
        if (lesError) throw lesError;
        if (attError) throw attError;
        if (exmError) throw exmError;
        if (accError) throw accError;
        if (msgError) throw msgError;
        if (convError) throw convError;
        if (hwError) throw hwError;
        if (mkError) throw mkError;

        // TÜM dönüştürmeler
        const tTeachers = (teachers || []).map((t) => ({
          id: t.id, name: t.name, subject: t.subject, branch: t.branch,
          weeklyHours: t.weekly_hours, completedLessons: t.completed_lessons,
          lessonRate: t.lesson_rate, status: t.status,
          username: t.username, passwordHash: t.password_hash,
          _instId: t.institution_id,
        }));

        const tStudents = (students || []).map((s) => ({
          id: s.id, name: s.name, grade: s.grade, branch: s.branch,
          packageName: s.package_name, totalLessons: s.total_lessons,
          usedLessons: s.used_lessons, makeupCredits: s.makeup_credits,
          dueDate: s.due_date, parentPhone: s.parent_phone,
          fee: s.fee, paid: s.paid, status: s.status,
          subject: s.subject, teacherId: s.teacher_id, teacherName: s.teacher_name,
          username: s.username, passwordHash: s.password_hash,
          _instId: s.institution_id,
        }));

        const tLessons = (lessons || []).map((l) => ({
          id: l.id, title: l.title, subject: l.subject, branch: l.branch,
          teacher: l.teacher, day: l.day, time: l.time,
          capacity: l.capacity, enrolledCount: l.enrolled_count,
          _instId: l.institution_id,
        }));

        const tAttendance = (attendance || []).map((a) => ({
          id: a.id, date: a.date, studentId: a.student_id, studentName: a.student_name,
          branch: a.branch, lessonTitle: a.lesson_title, status: a.status,
          parentNotified: a.parent_notified, note: a.note,
          _instId: a.institution_id,
        }));

        const tExams = (exams || []).map((e) => ({
          id: e.id, date: e.date, examTitle: e.exam_title, studentName: e.student_name,
          branch: e.branch, subject: e.subject, score: e.score,
          _instId: e.institution_id,
        }));

        const tAccounting = (accounting || []).map((a) => ({
          id: a.id, receiptNo: a.receipt_no, date: a.date, type: a.type,
          category: a.category, description: a.description, branch: a.branch,
          amount: a.amount,
          _instId: a.institution_id,
        }));

        const tMessages = (messages || []).map((m) => ({
          id: m.id, date: m.date, branch: m.branch, audience: m.audience,
          title: m.title, body: m.body, readBy: m.read_by || [],
          isAutoReminder: m.is_auto_reminder || false, type: m.type,
          _instId: m.institution_id,
        }));

        const tConversations = (conversations || []).map((c) => ({
          id: c.id, branch: c.branch, studentName: c.student_name,
          studentId: c.student_id, parentName: c.parent_name,
          recipientId: c.recipient_id, recipientName: c.recipient_name,
          recipientRole: c.recipient_role, recipientDetail: c.recipient_detail,
          updatedAt: c.updated_at, messages: c.messages || [],
          _instId: c.institution_id,
        }));

        const tHomework = (homework || []).map((h) => ({
          id: h.id, date: h.date, branch: h.branch, studentName: h.student_name,
          teacherName: h.teacher_name, subject: h.subject,
          homeworkTitle: h.homework_title, teacherNote: h.teacher_note,
          parentReply: h.parent_reply, status: h.status,
          _instId: h.institution_id,
        }));

        const tMakeup = (makeup || []).map((m) => ({
          id: m.id, createdAt: m.created_at, studentId: m.student_id,
          studentName: m.student_name, branch: m.branch, teacherName: m.teacher_name,
          originalLesson: m.original_lesson, requestedDay: m.requested_day,
          requestedTime: m.requested_time, reason: m.reason,
          teacherApproval: m.teacher_approval, adminApproval: m.admin_approval,
          _instId: m.institution_id,
        }));

        // Kurumları birleştir
        const tInstitutions = (institutions || []).map((inst) => ({
          id: inst.id, name: inst.name, city: inst.city, shortCode: inst.short_code,
          activeBranch: inst.active_branch, branches: inst.branches || [],
          subjects: inst.subjects || [], makeupCancelHours: inst.makeup_cancel_hours,
          quietHoursStart: inst.quiet_hours_start, quietHoursEnd: inst.quiet_hours_end,
          paymentReminderDaysBefore: inst.payment_reminder_days_before,
          paymentReminderDaysAfter: inst.payment_reminder_days_after,
          lessonReminderHoursBefore: inst.lesson_reminder_hours_before,
          backgroundUrl: inst.background_url || null, 
          teachers: tTeachers.filter((t) => t._instId === inst.id).map(({ _instId, ...r }) => r),
          students: tStudents.filter((s) => s._instId === inst.id).map(({ _instId, ...r }) => r),
          lessons: tLessons.filter((l) => l._instId === inst.id).map(({ _instId, ...r }) => r),
          attendance: tAttendance.filter((a) => a._instId === inst.id).map(({ _instId, ...r }) => r),
          exams: tExams.filter((e) => e._instId === inst.id).map(({ _instId, ...r }) => r),
          accounting: tAccounting.filter((a) => a._instId === inst.id).map(({ _instId, ...r }) => r),
          messages: tMessages.filter((m) => m._instId === inst.id).map(({ _instId, ...r }) => r),
          directConversations: tConversations.filter((c) => c._instId === inst.id).map(({ _instId, ...r }) => r),
          homeworkThreads: tHomework.filter((h) => h._instId === inst.id).map(({ _instId, ...r }) => r),
          makeupRequests: tMakeup.filter((m) => m._instId === inst.id).map(({ _instId, ...r }) => r),
        }));

        const tManagers = (managers || []).map((m) => ({
          id: m.id, fullName: m.full_name, username: m.username,
          passwordHash: m.password_hash, email: m.email, phone: m.phone,
          role: m.role, institutionId: m.institution_id, branch: m.branch,
          status: m.status, createdAt: m.created_at,
        }));

        // Auth kullanıcısını bul
        const norm = (s) => (s || '').trim().toLowerCase();
        const matchedManager = tManagers.find((m) => norm(m.username) === norm(authUsername));
        const matchedTeacher = tTeachers.find((t) => norm(t.username) === norm(authUsername));
        const matchedStudent = tStudents.find((s) => norm(s.username) === norm(authUsername));

        // Yenilemede veli/öğretmen oturumunu da geri yükle (managers'da yoklar)
        let roleOverride = {};
        if (matchedManager) {
          roleOverride = {
            activeRole: matchedManager.role,
            activeManagerId: matchedManager.id,
            selectedInstitutionId:
              matchedManager.institutionId !== 'ALL'
                ? matchedManager.institutionId
                : tInstitutions[0]?.id,
            admin: {
              fullName: matchedManager.fullName,
              username: matchedManager.username,
              email: matchedManager.email,
              role: matchedManager.role,
            },
          };
        } else if (matchedTeacher) {
          const br = matchedTeacher.branch;
          roleOverride = {
            activeRole: 'Öğretmen',
            activeManagerId: matchedTeacher.id,
            selectedInstitutionId: matchedTeacher._instId,
            admin: {
              fullName: matchedTeacher.name,
              username: matchedTeacher.username,
              email: '',
              role: 'Öğretmen',
            },
            institutions: tInstitutions.map((inst) =>
              inst.id === matchedTeacher._instId ? { ...inst, activeBranch: br || inst.activeBranch } : inst
            ),
          };
        } else if (matchedStudent) {
          const br = matchedStudent.branch;
          roleOverride = {
            activeRole: 'Veli',
            activeManagerId: matchedStudent.id,
            selectedInstitutionId: matchedStudent._instId,
            admin: {
              fullName: `${matchedStudent.name} Velisi`,
              username: matchedStudent.username,
              email: '',
              role: 'Veli',
            },
            institutions: tInstitutions.map((inst) =>
              inst.id === matchedStudent._instId ? { ...inst, activeBranch: br || inst.activeBranch } : inst
            ),
          };
        }

        // State'i güncelle — eşleşme yoksa rolü sıfırla (şifresiz Süper Yönetici olmasın)
        const hasMatch = matchedManager || matchedTeacher || matchedStudent;
        setState((prev) => ({
          ...prev,
          institutions: tInstitutions,
          managers: tManagers,
          ...(hasMatch
            ? roleOverride
            : {
                activeRole: null,
                activeManagerId: null,
                admin: {
                  fullName: '',
                  username: '',
                  email: '',
                  role: null,
                },
              }),
        }));

        console.log(
          `✅ ${tInstitutions.length} kurum, ${tManagers.length} yönetici, ${tTeachers.length} öğretmen, ${tStudents.length} öğrenci, ${tLessons.length} ders, ${tAttendance.length} yoklama, ${tExams.length} deneme, ${tAccounting.length} muhasebe, ${tMessages.length} mesaj yüklendi`
        );

        if (matchedManager || matchedTeacher || matchedStudent) {
          const m = matchedManager || { fullName: matchedTeacher?.name || `${matchedStudent?.name} Velisi`, username: authUsername, role: matchedTeacher ? 'Öğretmen' : 'Veli' };
          console.log(`👤 Oturum: ${m.fullName} (@${authUsername}) — ${m.role}`);
        }
      } catch (err) {
        console.error('❌ Supabase sync hatası:', err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT') {
          setIsAuthenticated(false);
          setState((prev) => ({
            ...prev,
            activeRole: null,
            activeManagerId: null,
            admin: {
              fullName: '',
              username: '',
              email: '',
              role: null,
            },
          }));
        } else if (event === 'SIGNED_IN') {
          setIsAuthenticated(true);
          loadData();
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [setState]);

  return { isLoading, error, isAuthenticated };
}