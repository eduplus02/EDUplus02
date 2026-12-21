// Supabase CRUD yardımcıları

import { supabase } from './supabaseClient';

// ==================== GENEL HATA YÖNETİMİ ====================
export function handleSupabaseError(error, context = '') {
  if (!error) return;
  console.error(`❌ Supabase hatası (${context}):`, error.message, error);
}

// ==================== INSTITUTIONS ====================
export async function fetchInstitutions() {
  const { data, error } = await supabase
    .from('institutions')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    handleSupabaseError(error, 'fetchInstitutions');
    return [];
  }

  // Veriyi uygulama formatına dönüştür
  return (data || []).map(transformInstitutionFromDb);
}

export async function createInstitution(institution) {
  const dbData = transformInstitutionToDb(institution);
  const { data, error } = await supabase
    .from('institutions')
    .insert([dbData])
    .select()
    .single();

  if (error) {
    handleSupabaseError(error, 'createInstitution');
    return null;
  }

  return transformInstitutionFromDb(data);
}

export async function updateInstitution(id, updates) {
  const dbUpdates = transformInstitutionToDb(updates);
  const { data, error } = await supabase
    .from('institutions')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    handleSupabaseError(error, 'updateInstitution');
    return null;
  }

  return transformInstitutionFromDb(data);
}

export async function deleteInstitution(id) {
  const { error } = await supabase
    .from('institutions')
    .delete()
    .eq('id', id);

  if (error) {
    handleSupabaseError(error, 'deleteInstitution');
    return false;
  }
  return true;
}

// ==================== DÖNÜŞTÜRÜCÜLER (Transform) ====================
// DB formatı: snake_case
// App formatı: camelCase

function transformInstitutionFromDb(dbInst) {
  if (!dbInst) return null;
  return {
    id: dbInst.id,
    name: dbInst.name,
    city: dbInst.city,
    shortCode: dbInst.short_code,
    activeBranch: dbInst.active_branch,
    branches: dbInst.branches || [],
    subjects: dbInst.subjects || [],
    makeupCancelHours: dbInst.makeup_cancel_hours,
    quietHoursStart: dbInst.quiet_hours_start,
    quietHoursEnd: dbInst.quiet_hours_end,
    paymentReminderDaysBefore: dbInst.payment_reminder_days_before,
    paymentReminderDaysAfter: dbInst.payment_reminder_days_after,
    lessonReminderHoursBefore: dbInst.lesson_reminder_hours_before,
    // Alt veriler — ayrı tablolardan çekilecek
    teachers: [],
    students: [],
    lessons: [],
    attendance: [],
    exams: [],
    accounting: [],
    messages: [],
    directConversations: [],
    homeworkThreads: [],
    makeupRequests: [],
  };
}

function transformInstitutionToDb(appInst) {
  const updates = {};
  if (appInst.id !== undefined) updates.id = appInst.id;
  if (appInst.name !== undefined) updates.name = appInst.name;
  if (appInst.city !== undefined) updates.city = appInst.city;
  if (appInst.shortCode !== undefined) updates.short_code = appInst.shortCode;
  if (appInst.activeBranch !== undefined) updates.active_branch = appInst.activeBranch;
  if (appInst.branches !== undefined) updates.branches = appInst.branches;
  if (appInst.subjects !== undefined) updates.subjects = appInst.subjects;
  if (appInst.makeupCancelHours !== undefined) updates.makeup_cancel_hours = appInst.makeupCancelHours;
  if (appInst.quietHoursStart !== undefined) updates.quiet_hours_start = appInst.quietHoursStart;
  if (appInst.quietHoursEnd !== undefined) updates.quiet_hours_end = appInst.quietHoursEnd;
  if (appInst.paymentReminderDaysBefore !== undefined) updates.payment_reminder_days_before = appInst.paymentReminderDaysBefore;
  if (appInst.paymentReminderDaysAfter !== undefined) updates.payment_reminder_days_after = appInst.paymentReminderDaysAfter;
  if (appInst.lessonReminderHoursBefore !== undefined) updates.lesson_reminder_hours_before = appInst.lessonReminderHoursBefore;
  return updates;
}