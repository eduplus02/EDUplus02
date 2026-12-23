import { create } from 'zustand';
import { supabase } from '../lib/supabaseClient';
import { hashPassword } from '../utils/crypto';
import {
  generateCredentials,
  getAllExistingUsernames,
} from '../utils/autoCredentials';

// Yardımcı: Auth kullanıcısını güvenli şekilde oluşturur (varsa mevcut olanı döner)
async function ensureAuthUser(virtualEmail, password) {
  // 1. Önce mevcut kullanıcıyı kontrol etmeyi dene (signInWithPassword ile)
  const { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({
      email: virtualEmail,
      password: password,
    });

  if (!signInError && signInData?.user) {
    console.log('✅ Mevcut Auth kullanıcısı ile giriş yapıldı:', virtualEmail);
    return { user: signInData.user, isNew: false };
  }

  // 2. Giriş başarısızsa yeni kullanıcı oluştur
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: virtualEmail,
    password: password,
  });

  if (signUpError) {
    // 422 / already registered hatası → kullanıcı var ama şifre farklı
    if (
      signUpError.status === 422 ||
      signUpError.message?.toLowerCase().includes('already registered')
    ) {
      console.warn(
        '⚠️ Kullanıcı zaten kayıtlı ancak şifre eşleşmiyor:',
        virtualEmail
      );
      throw new Error(
        `"${virtualEmail}" e-postası zaten kayıtlı. Lütfen farklı bir kullanıcı adı deneyin.`
      );
    }
    throw new Error(`Auth kayıt hatası: ${signUpError.message}`);
  }

  return { user: signUpData.user, isNew: true };
}

// İlk veri yüklenmesi için Supabase'den state'i çeken yardımcı
async function fetchInitialState() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;

  // Kurum bilgilerini çek
  const { data: instData, error: instError } = await supabase
    .from('institutions')
    .select('*, managers (id, fullName, username, email, role), teachers, students, messages')
    .order('created_at', { ascending: false })
    .limit(1);

  if (instError || !instData || instData.length === 0) {
    console.error('Kurum verisi çekilirken hata:', instError);
    return null;
  }

  const institution = instData[0];

  // Yöneticileri çek
  const { data: mgrData, error: mgrError } = await supabase
    .from('managers')
    .select('*')
    .eq('institution_id', institution.id);

  if (mgrError) {
    console.error('Yöneticiler çekilirken hata:', mgrError);
  }

  return {
    activeRole: 'Kurum Sahibi',
    activeManagerId: null,
    selectedInstitutionId: institution.id,
    admin: {
      role: 'Kurum Sahibi',
      institutionName: institution.name,
    },
    managers: mgrData || [],
    institutions: [institution],
  };
}

export const useAppStore = create((set, get) => ({
  // ==================== STATE ====================
  activeRole: null,
  activeManagerId: null,
  selectedInstitutionId: null,
  admin: {},
  managers: [],
  institutions: [],

  // ==================== BİLDİRİM STATE ====================
  notifications: {
    permission: 'default',
    permissionRequested: false,
    list: [],
  },

  // ==================== HELPERS ====================
  setState: (updater) => {
    const prev = get();
    const next = typeof updater === 'function' ? updater(prev) : updater;
    set(next);
  },

  // ==================== YÖNETİCİ İŞLEMLERİ ====================
  selectInstitution: (institutionId) => {
    set({ selectedInstitutionId: institutionId });
  },

  impersonateManager: (mgr) => {
    const state = get();
    const targetInstId =
      mgr.institutionId === 'ALL'
        ? state.selectedInstitutionId
        : mgr.institutionId;
    const targetInst =
      state.institutions.find((i) => i.id === targetInstId) ||
      state.institutions[0];
    const nextBranch =
      mgr.branch && mgr.branch !== 'ALL'
        ? mgr.branch
        : targetInst.activeBranch;

    set((prev) => ({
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
        inst.id === targetInst.id
          ? { ...inst, activeBranch: nextBranch }
          : inst
      ),
    }));
  },

  setActiveRole: (role) => {
    set((prev) => ({
      activeRole: role,
      admin: { ...prev.admin, role },
    }));
  },

  addManager: async (newManager, plainPassword) => {
    const { _plainPasswordForToast, ...mgrData } = newManager;
    const plain = plainPassword || _plainPasswordForToast || '';

    try {
      // 1. Admin oturumunu sakla
      const { data: { session: adminSession } } = await supabase.auth.getSession();

      // 2. Auth kullanıcı oluştur (uuid id)
      let managerId = mgrData.id;
      try {
        const virtualEmail = `${mgrData.username}@edupulse.local`;
        const { user } = await ensureAuthUser(virtualEmail, plain);
        managerId = user.id;
      } catch (authErr) {
        console.warn('⚠️ Auth kullanıcı oluşturulamadı, mevcut id ile devam:', authErr);
      }

      // 3. Admin oturumunu geri yükle (DB yazımından ÖNCE — RLS doğru oturumla çalışsın)
      if (adminSession) {
        const { error: restoreError } = await supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token,
        });
        if (restoreError) {
          console.error('⚠️ Admin oturumu geri yüklenemedi:', restoreError);
        }
      }

      // 4. DB'ye yaz (admin oturumu ile, RLS geçer)
      const { createRecord, managerToDb } = await import('../lib/supabaseCrud');
      const dbData = managerToDb({ ...mgrData, id: managerId }, mgrData.institutionId);
      await createRecord('managers', dbData);

      // 5. Store güncelle
      const appManager = { ...mgrData, id: managerId };
      set((prev) => ({
        managers: [appManager, ...prev.managers],
      }));

      return { ok: true, managerId };
    } catch (error) {
      console.error('❌ Yönetici eklenirken hata:', error);
      return { ok: false, error: error.message };
    }
  },

  removeManager: async (managerId) => {
    const prev = get();
    const removed = prev.managers.find((m) => m.id === managerId);

    if (!removed) {
      return { ok: false, error: 'Yönetici bulunamadı' };
    }

    // Kurumun sahibi (creator) olan yöneticiyi silme
    if (removed.role === 'Kurum Sahibi') {
      return { ok: false, error: 'Kurum sahibini silemezsiniz' };
    }

    // Optimistic: local state'den çıkar
    set((prev) => ({
      managers: prev.managers.filter((m) => m.id !== managerId),
    }));

    try {
      const { deleteRecord } = await import('../lib/supabaseCrud');
      await deleteRecord('managers', managerId);
      return { ok: true };
    } catch (error) {
      console.error('❌ Yönetici silinirken hata:', error);
      // Rollback: eski state'i geri yükle
      if (removed) {
        set((prev) => ({
          managers: [...prev.managers, removed],
        }));
      }
      return { ok: false, error };
    }
  },

  setManagers: (managers) => {
    set({ managers });
  },

  migrateLegacyPassword: (managerId, newHash) => {
    set((prev) => ({
      managers: prev.managers.map((m) => {
        if (m.id !== managerId) return m;
        const { password, tempPassword, _plainPasswordForToast, ...rest } = m;
        return { ...rest, passwordHash: newHash };
      }),
    }));
  },

  bulkMigrateLegacyPasswords: async (hashPasswordFn) => {
    const state = get();
    const hasLegacy = state.managers.some((m) => m.password || m.tempPassword);
    if (!hasLegacy) return;

    const updated = await Promise.all(
      state.managers.map(async (m) => {
        if (m.passwordHash) return m;
        const plain = m.password || m.tempPassword || '123';
        const newHash = await hashPasswordFn(plain);
        const { password, tempPassword, _plainPasswordForToast, ...rest } = m;
        return { ...rest, passwordHash: newHash };
      })
    );

    set({ managers: updated });
  },

  changePassword: async (managerId, newPassword, oldPassword = null) => {
    // 1. Önce aktif oturum tespit et - Auth UID'sini managerId ile karşılaştır
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.');
    }

    const email = session.user.email;

    // Eğer eski şifre verilmişse, önce re-authenticate (signInWithPassword) yapalım
    if (oldPassword && email) {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: email,
        password: oldPassword,
      });
      if (signInError) {
        console.error('❌ Mevcut şifre doğrulama hatası:', signInError);
        throw new Error('Mevcut şifre doğrulanamadı.');
      }
      // Session güncellendi, şimdi updateUser çağırabiliriz.
      // Supabase v2'de updateUser mevcut session'ı kullanır.
    }

    // 2. Auth kullanıcısını güncelle
    let { data: authData, error: authError } = await supabase.auth.updateUser(
      { password: newPassword },
      { currentPassword: oldPassword }
    );

    if (authError) {
      console.warn('⚠️ 1. deneme başarısız, alternatif parametreler deneniyor:', authError);
      // Alternatif deneme (current_password snake_case veya attributes içinde)
      const res2 = await supabase.auth.updateUser(
        { password: newPassword, current_password: oldPassword }
      );
      authData = res2.data;
      authError = res2.error;
    }

    if (authError) {
      console.error('❌ Auth şifre güncellenemedi:', authError);
      throw new Error('Şifre güncellenemedi: ' + (authError.message || 'bilinmeyen hata'));
    }

    // Şifre değişimi sonrası Supabase yeni bir oturum döner; eski token'ın
    // geçerli kalmasını engellemek ve yeni şifreyle oturumun sürmesini sağlamak için bu oturumu ayarlıyoruz.
    if (authData?.session) {
      const { error: setSessionError } = await supabase.auth.setSession({
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      });
      if (setSessionError) {
        console.error('❌ Yeni oturum ayarlanamadı:', setSessionError);
      }
    }

    // 3. DB'ye yaz - managerId doğrultusunda (impersonate durumunu da kapsar)
    const { hashPassword } = await import('../utils/crypto');
    const newPasswordHash = await hashPassword(newPassword);

    try {
      const { updateRecord } = await import('../lib/supabaseCrud');
      await updateRecord('managers', managerId, {
        password_hash: newPasswordHash,
      });
    } catch (error) {
      console.error('❌ Şifre database güncellenemedi:', error);
      throw error;
    }

    // 4. Store'u güncelle (managers)
    set((prev) => ({
      managers: prev.managers.map((m) =>
        m.id === managerId ? { ...m, passwordHash: newPasswordHash } : m
      ),
    }));

    // 5. Aynı kullanıcı adıyla kayıtlı teachers ve students kayıtlarını da senkronize et (Supabase + store)
    const manager = get().managers.find((m) => m.id === managerId);
    if (manager?.username) {
      const cleanUsername = manager.username.trim().toLowerCase();

      const { updateRecord } = await import('../lib/supabaseCrud');
      const institutions = get().institutions || [];

      for (const inst of institutions) {
        for (const t of inst.teachers || []) {
          if ((t.username || '').trim().toLowerCase() === cleanUsername) {
            await updateRecord('teachers', t.id, {
              password_hash: newPasswordHash,
            });
          }
        }
        for (const s of inst.students || []) {
          if ((s.username || '').trim().toLowerCase() === cleanUsername) {
            await updateRecord('students', s.id, {
              password_hash: newPasswordHash,
            });
          }
        }
      }

      set((prev) => ({
        institutions: prev.institutions.map((inst) => ({
          ...inst,
          teachers: (inst.teachers || []).map((t) =>
            (t.username || '').trim().toLowerCase() === cleanUsername
              ? { ...t, passwordHash: newPasswordHash }
              : t
          ),
          students: (inst.students || []).map((s) =>
            (s.username || '').trim().toLowerCase() === cleanUsername
              ? { ...s, passwordHash: newPasswordHash }
              : s
          ),
        })),
      }));
    }
  },

  // ==================== KURUM İŞLEMLERİ ====================
  updateInstitutionById: (institutionId, updater) => {
    set((prev) => ({
      institutions: prev.institutions.map((inst) =>
        inst.id === institutionId ? updater(inst) : inst
      ),
    }));
  },

  addInstitution: (newInstitution) => {
    set((prev) => ({
      institutions: [...prev.institutions, newInstitution],
      selectedInstitutionId: newInstitution.id,
    }));
    return newInstitution;
  },

  removeInstitution: async (institutionId) => {
    // First remove from database (cascade deletes managers, teachers, students, etc.)
    try {
      const { deleteRecord } = await import('../lib/supabaseCrud');
      await deleteRecord('institutions', institutionId);
      console.log('✅ Kurum silindi:', institutionId);
    } catch (error) {
      console.error('❌ Kurum silinirken hata:', error);
    }

    // Then update local state
    set((prev) => {
      if (prev.institutions.length <= 1) return prev;
      const remaining = prev.institutions.filter(
        (inst) => inst.id !== institutionId
      );
      const nextSelectedId =
        prev.selectedInstitutionId === institutionId
          ? remaining[0].id
          : prev.selectedInstitutionId;

      return {
        institutions: remaining,
        selectedInstitutionId: nextSelectedId,
        managers: prev.managers.filter((m) => m.institutionId !== institutionId),
      };
    });
  },

  // ==================== ÖĞRETMEN EKLEME (Auth + Supabase) ====================
  addTeacherWithCredentials: async (institutionId, teacherData) => {
    const state = get();
    const institution = state.institutions.find((i) => i.id === institutionId);
    if (!institution) return null;

    const existingUsernames = getAllExistingUsernames({
      managers: state.managers,
      teachers: institution.teachers || [],
      students: institution.students || [],
    });

    let { username, password } = generateCredentials(
      teacherData.name,
      existingUsernames
    );

    // Kullanıcı adı çakışması varsa sonuna rastgele ekle
    if (existingUsernames.includes(username)) {
      username = `${username}${Math.floor(Math.random() * 900 + 100)}`;
    }

    // 1. Admin oturumunu kaydet
    const {
      data: { session: adminSession },
    } = await supabase.auth.getSession();

    try {
      // 2. Auth kullanıcısını güvenli şekilde oluştur / giriş yap
      const virtualEmail = `${username}@edupulse.local`;
      await ensureAuthUser(virtualEmail, password);
    } finally {
      // 3. Her durumda admin oturumunu geri yükle
      if (adminSession) {
        const { error: restoreError } = await supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token,
        });
        if (restoreError) {
          console.error('⚠️ Admin oturumu geri yüklenemedi:', restoreError);
        } else {
          console.log('✅ Admin oturumu korundu');
        }
      }
    }

    // 4. passwordHash oluştur
    const passwordHash = await hashPassword(password);

    const newTeacher = {
      ...teacherData,
      username: username,
      passwordHash: passwordHash,
    };

    // 5. Supabase'e yaz (teachers tablosuna)
    try {
      const { createRecord, teacherToDb } = await import('../lib/supabaseCrud');
      const dbData = teacherToDb(newTeacher, institutionId);
      const created = await createRecord('teachers', dbData);
      console.log('✅ Öğretmen Supabase\'e yazıldı:', created.id);
    } catch (err) {
      console.error('❌ Öğretmen Supabase\'e yazılamadı:', err);
      throw err;
    }

    // 6. Store'u güncelle
    get().updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      teachers: [newTeacher, ...(inst.teachers || [])],
    }));

    return { teacher: newTeacher, username, password };
  },

  // ==================== ÖĞRENCİ EKLEME (Auth + Supabase) ====================
  addStudentWithCredentials: async (institutionId, studentData) => {
    const state = get();
    const institution = state.institutions.find((i) => i.id === institutionId);
    if (!institution) return null;

    const existingUsernames = getAllExistingUsernames({
      managers: state.managers,
      teachers: institution.teachers || [],
      students: institution.students || [],
    });

    let { username, password } = generateCredentials(
      studentData.name,
      existingUsernames
    );

    // Kullanıcı adı çakışması varsa sonuna rastgele ekle
    if (existingUsernames.includes(username)) {
      username = `${username}${Math.floor(Math.random() * 900 + 100)}`;
    }

    // 1. Admin oturumunu kaydet
    const {
      data: { session: adminSession },
    } = await supabase.auth.getSession();

    try {
      // 2. Auth kullanıcısını güvenli şekilde oluştur / giriş yap
      const virtualEmail = `${username}@edupulse.local`;
      await ensureAuthUser(virtualEmail, password);
    } finally {
      // 3. Her durumda admin oturumunu geri yükle
      if (adminSession) {
        const { error: restoreError } = await supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token,
        });
        if (restoreError) {
          console.error('⚠️ Admin oturumu geri yüklenemedi:', restoreError);
        } else {
          console.log('✅ Admin oturumu korundu');
        }
      }
    }

    // 4. passwordHash oluştur
    const passwordHash = await hashPassword(password);

    const newStudent = {
      ...studentData,
      username: username,
      passwordHash: passwordHash,
    };

    // 5. Supabase'e yaz (students tablosuna)
    try {
      const { createRecord, studentToDb } = await import('../lib/supabaseCrud');
      const dbData = studentToDb(newStudent, institutionId);
      const created = await createRecord('students', dbData);
      console.log('✅ Öğrenci Supabase\'e yazıldı:', created.id);
    } catch (err) {
      console.error('❌ Öğrenci Supabase\'e yazılamadı:', err);
      throw err;
    }

    // 6. Store'u güncelle
    get().updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      students: [newStudent, ...(inst.students || [])],
    }));

    return { student: newStudent, username, password };
  },

  // ==================== AYARLAR ====================
  updateSettings: async ({
    adminFullName,
    institutionName,
    makeupCancelHours,
    institutionId,
  }) => {
    // 1. Supabase'e güncelleme gönder — başarısızsa store'u DAHİL DEĞİŞTİRME
    try {
      const { updateRecord } = await import('../lib/supabaseCrud');

      const updates = {
        name: institutionName,
        makeup_cancel_hours: Number(makeupCancelHours) || 6,
      };

      await updateRecord('institutions', institutionId, updates);

      const activeManagerId = get().activeManagerId;
      if (adminFullName && activeManagerId) {
        await updateRecord('managers', activeManagerId, {
          full_name: adminFullName,
        });
      }

      console.log('✅ Kurum ve yönetici ayarları database güncellendi');
    } catch (error) {
      console.error('❌ Kurum ayarları güncellenemedi:', error);
      return { ok: false, error: error.message || 'database hatası' };
    }

    // 2. Store'u güncelle
    set((prev) => ({
      admin: {
        ...prev.admin,
        fullName: adminFullName || prev.admin.fullName,
      },
      managers: prev.managers.map((m) =>
        m.id === prev.activeManagerId
          ? { ...m, fullName: adminFullName || m.fullName }
          : m
      ),
      institutions: prev.institutions.map((inst) =>
        inst.id === institutionId
          ? {
              ...inst,
              name: institutionName || inst.name,
              makeupCancelHours: Number(makeupCancelHours) || 6,
            }
          : inst
      ),
    }));

    return { ok: true };
  },

  updateReminderSettings: ({
    institutionId,
    paymentReminderDaysBefore,
    paymentReminderDaysAfter,
    lessonReminderHoursBefore,
  }) => {
    set((prev) => ({
      institutions: prev.institutions.map((inst) =>
        inst.id === institutionId
          ? {
              ...inst,
              paymentReminderDaysBefore: Number(paymentReminderDaysBefore) || 3,
              paymentReminderDaysAfter: Number(paymentReminderDaysAfter) || 3,
              lessonReminderHoursBefore:
                Number(lessonReminderHoursBefore) || 2,
            }
          : inst
      ),
    }));
  },

  appendAutoReminderMessages: async (institutionId, messages) => {
    if (!messages || messages.length === 0) return;

    // Update local state
    set((prev) => ({
      institutions: prev.institutions.map((inst) =>
        inst.id === institutionId
          ? {
              ...inst,
              messages: [...messages, ...(inst.messages || [])],
            }
          : inst
      ),
    }));

    // Persist to database - transaction update
    try {
      const { transactionUpdateMessages } = await import('../lib/supabaseCrud');
      const inst = get().institutions.find(i => i.id === institutionId);
      if (inst) {
        await transactionUpdateMessages(institutionId, inst.messages);
      }
    } catch (error) {
      console.error('❌ Auto reminder mesajları eklenirken hata:', error);
    }
  },

  resetDemo: async () => {
    // Supabase'den yeniden yükle
    const initialState = await fetchInitialState();
    if (initialState) {
      set(initialState);
    } else {
      console.warn('Sıfırlama için veri bulunamadı');
    }
  },

  // ==================== INITIALIZE ====================
  initialize: async () => {
    const state = get();
    // Eğer zaten veri varsa, Supabase'den taze veri çek
    if (state.institutions.length === 0) {
      const initialState = await fetchInitialState();
      if (initialState) {
        set(initialState);
      }
    }
  },

  // ==================== BRANŞ / ŞUBE ====================
  addBranch: async (institutionId, branchName) => {
    const state = get();
    const prevInst = state.institutions.find((i) => i.id === institutionId);
    const prevBranches = prevInst?.branches || [];

    // Optimistic update
    get().updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      branches: [...inst.branches, branchName],
      activeBranch: branchName,
    }));

    // Persist to database
    try {
      const { updateInstitution } = await import('../lib/supabaseHelpers');
      const updated = await updateInstitution(institutionId, {
        branches: [...prevBranches, branchName],
        activeBranch: branchName,
      });
      if (updated) {
        console.log('✅ Şube eklendi:', branchName);
        return { ok: true };
      }
      console.error('❌ Şube eklendi ama DB güncellemesi eşleşmedi');
      // Eşleşme yoksa rollback yap
      get().updateInstitutionById(institutionId, (inst) => ({
        ...inst,
        branches: prevBranches,
        activeBranch: prevInst?.activeBranch,
      }));
      return { ok: false, reason: 'db_mismatch' };
    } catch (error) {
      console.error('❌ Şube eklenirken hata:', error);
      // Hata durumunda rollback yap
      get().updateInstitutionById(institutionId, (inst) => ({
        ...inst,
        branches: prevBranches,
        activeBranch: prevInst?.activeBranch,
      }));
      return { ok: false, error: error.message };
    }
  },

  removeBranch: async (institutionId, branchName) => {
    const state = get();
    const prevInst = state.institutions.find((i) => i.id === institutionId);
    const prevBranches = prevInst?.branches || [];

    if (prevBranches.length <= 1) return { ok: false, reason: 'last_branch' };

    const nextBranches = prevBranches.filter((b) => b !== branchName);
    const nextActiveBranch =
      prevInst?.activeBranch === branchName ? nextBranches[0] : prevInst?.activeBranch;

    // Optimistic update
    get().updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      branches: nextBranches,
      activeBranch: nextActiveBranch,
    }));

    // Persist to database
    try {
      const { updateInstitution } = await import('../lib/supabaseHelpers');
      const updated = await updateInstitution(institutionId, {
        branches: nextBranches,
        activeBranch: nextActiveBranch,
      });
      if (updated) {
        console.log('✅ Şube silindi:', branchName);
        return { ok: true };
      }
      console.error('❌ Şube silindi ama DB güncellemesi eşleşmedi');
      // Eşleşme yoksa rollback yap
      get().updateInstitutionById(institutionId, (inst) => ({
        ...inst,
        branches: prevBranches,
        activeBranch: prevInst?.activeBranch,
      }));
      return { ok: false, reason: 'db_mismatch' };
    } catch (error) {
      console.error('❌ Şube silinirken hata:', error);
      // Hata durumunda rollback yap
      get().updateInstitutionById(institutionId, (inst) => ({
        ...inst,
        branches: prevBranches,
        activeBranch: prevInst?.activeBranch,
      }));
      return { ok: false, error: error.message };
    }
  },

  addSubject: async (institutionId, subjectName) => {
    const prevInst = get().institutions.find((i) => i.id === institutionId);

    // Optimistic update
    get().updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      subjects: [...(inst.subjects || []), subjectName],
    }));

    // Persist to database
    try {
      const { updateInstitution } = await import('../lib/supabaseHelpers');
      const updated = await updateInstitution(institutionId, {
        subjects: [...(prevInst?.subjects || []), subjectName],
      });
      if (updated) {
        console.log('✅ Konu eklendi:', subjectName);
      }
    } catch (error) {
      console.error('❌ Konu eklenirken hata:', error);
    }
  },

  removeSubject: async (institutionId, subjectName) => {
    const prevInst = get().institutions.find((i) => i.id === institutionId);
    const current = prevInst?.subjects || [];

    if (current.length <= 1) return;
    const nextSubjects = current.filter((s) => s !== subjectName);

    // Optimistic update
    get().updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      subjects: nextSubjects,
    }));

    // Persist to database
    try {
      const { updateInstitution } = await import('../lib/supabaseHelpers');
      const updated = await updateInstitution(institutionId, {
        subjects: nextSubjects,
      });
      if (updated) {
        console.log('✅ Konu silindi:', subjectName);
      }
    } catch (error) {
      console.error('❌ Konu silinirken hata:', error);
    }
  },

  setActiveBranch: async (institutionId, branchName) => {
    const prevInst = get().institutions.find((i) => i.id === institutionId);

    // Optimistic update
    get().updateInstitutionById(institutionId, (inst) => ({
      ...inst,
      activeBranch: branchName,
    }));

    // Persist to database
    try {
      const { updateInstitution } = await import('../lib/supabaseHelpers');
      const updated = await updateInstitution(institutionId, {
        activeBranch: branchName,
      });
      if (updated) {
        console.log('✅ Aktif şube değiştirildi:', branchName);
      }
    } catch (error) {
      console.error('❌ Aktif şube değiştirirken hata:', error);
    }
  },

  // ==================== BİLDİRİM OKUNDU ====================
  markMessagesAsRead: async (institutionId, userId, role, studentName) => {
    // First update local state
    set((prev) => ({
      institutions: prev.institutions.map((inst) => {
        if (inst.id !== institutionId) return inst;

        const updatedMessages = (inst.messages || []).map((m) => {
          if (m.readBy && m.readBy.includes(userId)) return m;

          let shouldMarkRead = false;

          if (
            ['Süper Yönetici', 'Kurum Yöneticisi', 'Şube Yöneticisi'].includes(
              role
            )
          ) {
            shouldMarkRead = true;
          } else if (role === 'Öğretmen') {
            shouldMarkRead =
              m.audience?.includes('Öğretmen') ||
              m.audience?.includes('Tüm Kurum') ||
              m.title?.includes('Telafi');
          } else if (role === 'Veli') {
            shouldMarkRead =
              m.audience?.includes('Veli') ||
              m.audience?.includes('Tüm Kurum') ||
              (studentName && m.body?.includes(studentName));
          }

          if (shouldMarkRead) {
            return {
              ...m,
              readBy: [...(m.readBy || []), userId],
            };
          }
          return m;
        });

        return { ...inst, messages: updatedMessages };
      }),
    }));

    // Persist to database
    try {
      const { transactionUpdateMessages } = await import('../lib/supabaseCrud');
      const inst = get().institutions.find(i => i.id === institutionId);
      if (inst) {
        await transactionUpdateMessages(institutionId, inst.messages);
      }
    } catch (error) {
      console.error('❌ Mark messages read hatası:', error);
    }
  },

  // ==================== BİLDİRİM İŞLEMLERİ ====================
  setNotificationsPermission: (permission) => {
    set((prev) => ({
      notifications: { ...prev.notifications, permission },
    }));
  },

  setPermissionRequested: (requested) => {
    set((prev) => ({
      notifications: { ...prev.notifications, permissionRequested: requested },
    }));
  },

  addNotification: (notification) => {
    set((prev) => ({
      notifications: {
        ...prev.notifications,
        list: [notification, ...prev.notifications.list],
      },
    }));
  },

  removeNotification: (notificationId) => {
    set((prev) => ({
      notifications: {
        ...prev.notifications,
        list: prev.notifications.list.filter((n) => n.id !== notificationId),
      },
    }));
  },

  clearNotifications: () => {
    set((prev) => ({
      notifications: { ...prev.notifications, list: [] },
    }));
  },

  markNotificationAsRead: (notificationId) => {
    set((prev) => ({
      notifications: {
        ...prev.notifications,
        list: prev.notifications.list.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      },
    }));
  },

  requestNotificationPermission: async () => {
    const state = get();
    if (state.notifications.permissionRequested) return state.notifications.permission;

    try {
      const permission = await Notification.requestPermission();
      set({
        notifications: {
          permission,
          permissionRequested: true,
          list: state.notifications.list,
        },
      });
      return permission;
    } catch (error) {
      console.error('❌ Bildirim izni istenirken hata:', error);
      return 'denied';
    }
  },
}));