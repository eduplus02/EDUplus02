// Supabase CRUD işlemleri — tüm tablolar için
// Transform fonksiyonları: DB (snake_case) ↔ App (camelCase)

import { supabase } from './supabaseClient';

// ==================== DÖNÜŞTÜRÜCÜLER ====================

// ---------- STUDENTS ----------
export function studentToDb(student, institutionId) {
  return {
    id: student.id,
    institution_id: institutionId,
    name: student.name,
    grade: student.grade,
    branch: student.branch,
    package_name: student.packageName,
    total_lessons: student.totalLessons,
    used_lessons: student.usedLessons || 0,
    makeup_credits: student.makeupCredits || 2,
    due_date: student.dueDate || null,
    parent_phone: student.parentPhone,
    fee: student.fee || 0,
    paid: student.paid || 0,
    status: student.status || 'Aktif',
    subject: student.subject || null,
    teacher_id: student.teacherId || null,
    teacher_name: student.teacherName || null,
    username: student.username || null,
    password_hash: student.passwordHash || null,
  };
}

export function studentFromDb(db) {
  return {
    id: db.id,
    name: db.name,
    grade: db.grade,
    branch: db.branch,
    packageName: db.package_name,
    totalLessons: db.total_lessons,
    usedLessons: db.used_lessons,
    makeupCredits: db.makeup_credits,
    dueDate: db.due_date,
    parentPhone: db.parent_phone,
    fee: db.fee,
    paid: db.paid,
    status: db.status,
    subject: db.subject,
    teacherId: db.teacher_id,
    teacherName: db.teacher_name,
    username: db.username,
    passwordHash: db.password_hash,
  };
}

// ---------- TEACHERS ----------
export function teacherToDb(teacher, institutionId) {
  return {
    id: teacher.id,
    institution_id: institutionId,
    name: teacher.name,
    subject: teacher.subject,
    branch: teacher.branch,
    weekly_hours: teacher.weeklyHours || 20,
    completed_lessons: teacher.completedLessons || 0,
    lesson_rate: teacher.lessonRate || 600,
    status: teacher.status || 'Aktif',
    username: teacher.username || null,
    password_hash: teacher.passwordHash || null,
  };
}

export function teacherFromDb(db) {
  return {
    id: db.id,
    name: db.name,
    subject: db.subject,
    branch: db.branch,
    weeklyHours: db.weekly_hours,
    completedLessons: db.completed_lessons,
    lessonRate: db.lesson_rate,
    status: db.status,
    username: db.username,
    passwordHash: db.password_hash,
  };
}

// ---------- MANAGERS ----------
export function managerToDb(manager, institutionId) {
  return {
    id: manager.id,
    institution_id: institutionId,
    full_name: manager.fullName,
    username: manager.username,
    password_hash: manager.passwordHash || null,
    email: manager.email,
    phone: manager.phone || null,
    role: manager.role,
    branch: manager.branch || 'ALL',
    status: manager.status || 'Aktif',
    created_at: manager.createdAt || null,
  };
}

export function managerFromDb(db) {
  return {
    id: db.id,
    fullName: db.full_name,
    username: db.username,
    passwordHash: db.password_hash,
    email: db.email,
    phone: db.phone,
    role: db.role,
    institutionId: db.institution_id,
    branch: db.branch,
    status: db.status,
    createdAt: db.created_at,
  };
}

// ---------- LESSONS ----------
export function lessonToDb(lesson, institutionId) {
  return {
    id: lesson.id,
    institution_id: institutionId,
    title: lesson.title,
    subject: lesson.subject,
    branch: lesson.branch,
    teacher: lesson.teacher,
    day: lesson.day,
    time: lesson.time,
    capacity: lesson.capacity || 12,
    enrolled_count: lesson.enrolledCount || 1,
  };
}

export function lessonFromDb(db) {
  return {
    id: db.id,
    title: db.title,
    subject: db.subject,
    branch: db.branch,
    teacher: db.teacher,
    day: db.day,
    time: db.time,
    capacity: db.capacity,
    enrolledCount: db.enrolled_count,
  };
}

// ---------- ATTENDANCE ----------
export function attendanceToDb(rec, institutionId) {
  return {
    id: rec.id,
    institution_id: institutionId,
    date: rec.date,
    student_id: rec.studentId,
    student_name: rec.studentName,
    branch: rec.branch,
    lesson_title: rec.lessonTitle,
    status: rec.status,
    parent_notified: rec.parentNotified || false,
    note: rec.note,
  };
}

export function attendanceFromDb(db) {
  return {
    id: db.id,
    date: db.date,
    studentId: db.student_id,
    studentName: db.student_name,
    branch: db.branch,
    lessonTitle: db.lesson_title,
    status: db.status,
    parentNotified: db.parent_notified,
    note: db.note,
  };
}

// ---------- EXAMS ----------
export function examToDb(exam, institutionId) {
  return {
    id: exam.id,
    institution_id: institutionId,
    date: exam.date,
    exam_title: exam.examTitle,
    student_name: exam.studentName,
    branch: exam.branch,
    subject: exam.subject,
    score: exam.score,
  };
}

export function examFromDb(db) {
  return {
    id: db.id,
    date: db.date,
    examTitle: db.exam_title,
    studentName: db.student_name,
    branch: db.branch,
    subject: db.subject,
    score: db.score,
  };
}

// ---------- ACCOUNTING ----------
export function accountingToDb(rec, institutionId) {
  return {
    id: rec.id,
    institution_id: institutionId,
    receipt_no: rec.receiptNo,
    date: rec.date,
    type: rec.type,
    category: rec.category,
    description: rec.description,
    branch: rec.branch,
    amount: rec.amount || 0,
  };
}

export function accountingFromDb(db) {
  return {
    id: db.id,
    receiptNo: db.receipt_no,
    date: db.date,
    type: db.type,
    category: db.category,
    description: db.description,
    branch: db.branch,
    amount: db.amount,
  };
}

// ---------- MAKEUP REQUESTS ----------
export function makeupRequestToDb(req, institutionId) {
  return {
    id: req.id,
    institution_id: institutionId,
    student_id: req.studentId || null,
    student_name: req.studentName || null,
    branch: req.branch || null,
    teacher_name: req.teacherName || null,
    original_lesson: req.originalLesson || null,
    requested_day: req.requestedDay || null,
    requested_time: req.requestedTime || null,
    reason: req.reason || null,
    teacher_approval: req.teacherApproval || null,
    admin_approval: req.adminApproval || null,
    created_at: req.createdAt || new Date().toISOString(),
  };
}

// ---------- MESSAGES ----------
export function messageToDb(msg, institutionId) {
  return {
    id: msg.id,
    institution_id: institutionId,
    date: msg.date,
    branch: msg.branch,
    audience: msg.audience,
    title: msg.title,
    body: msg.body,
    read_by: msg.readBy || [],
    is_auto_reminder: msg.isAutoReminder || false,
    type: msg.type || null,
  };
}

export function messageFromDb(db) {
  return {
    id: db.id,
    date: db.date,
    branch: db.branch,
    audience: db.audience,
    title: db.title,
    body: db.body,
    readBy: db.read_by || [],
    isAutoReminder: db.is_auto_reminder || false,
    type: db.type || null,
  };
}

// ---------- DIRECT CONVERSATIONS ----------
export function directConversationToDb(conv, institutionId) {
  return {
    id: conv.id,
    institution_id: institutionId,
    branch: conv.branch || null,
    student_name: conv.studentName || null,
    student_id: conv.studentId || null,
    parent_name: conv.parentName || null,
    recipient_id: conv.recipientId,
    recipient_name: conv.recipientName,
    recipient_role: conv.recipientRole,
    recipient_detail: conv.recipientDetail || null,
    updated_at: conv.updatedAt,
    messages: conv.messages || [],
  };
}

export function directConversationFromDb(db) {
  return {
    id: db.id,
    branch: db.branch,
    studentName: db.student_name,
    studentId: db.student_id,
    parentName: db.parent_name,
    recipientId: db.recipient_id,
    recipientName: db.recipient_name,
    recipientRole: db.recipient_role,
    recipientDetail: db.recipient_detail,
    createdAt: db.created_at,
    updatedAt: db.updated_at,
    messages: db.messages || [],
  };
}

// ==================== GENEL CRUD ====================

export async function createRecord(table, data) {
  const { data: created, error } = await supabase
    .from(table)
    .insert([data])
    .select()
    .single();

  if (error) {
    console.error(`❌ ${table} INSERT hatası:`, error);
    throw error;
  }
  return created;
}

export async function updateRecord(table, id, updates) {
  const { data: updated, error } = await supabase
    .from(table)
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error(`❌ ${table} UPDATE hatası:`, error);
    throw error;
  }
  return updated;
}

export async function deleteRecord(table, id) {
  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', id);

  if (error) {
    console.error(`❌ ${table} DELETE hatası:`, error);
    throw error;
  }
  return true;
}

// ---------- ATTENDANCE HELPER: Upsert pattern to avoid duplicate key errors ----------
export async function upsertAttendanceRecord(institutionId, attendanceData) {
  // attendance tablosunda benzersik sınır: student_id + date + lesson_title
  const { data: existing, error: findError } = await supabase
    .from('attendance')
    .select('id')
    .eq('institution_id', institutionId)
    .eq('student_id', attendanceData.student_id)
    .eq('date', attendanceData.date)
    .eq('lesson_title', attendanceData.lesson_title)
    .single();

  if (findError && findError.code !== 'PGRST116') {
    console.error('❌ Attendance kontrol hatası:', findError);
    throw findError;
  }

  if (existing) {
    // Mevcut kaydı güncelle
    const { data: updated, error: updateError } = await supabase
      .from('attendance')
      .update({ status: attendanceData.status, note: attendanceData.note })
      .eq('id', existing.id)
      .select()
      .single();

    if (updateError) {
      console.error('❌ Attendance UPDATE hatası:', updateError);
      throw updateError;
    }
    console.log('✅ Mevcut attendance kaydı güncellendi');
    return { updated: true, record: updated };
  }

  // Yeni kayıt ekle
  const { data: created, error: insertError } = await supabase
    .from('attendance')
    .insert([attendanceData])
    .select()
    .single();

  if (insertError) {
    console.error('❌ Attendance INSERT hatası:', insertError);
    throw insertError;
  }
  console.log('✅ Yeni attendance kaydı oluşturuldu');
  return { updated: false, record: created };
}

// ---------- INSTITUTIONS ----------
export function institutionToDb(inst) {
  return {
    id: inst.id,
    name: inst.name,
    city: inst.city,
    short_code: inst.shortCode,
    active_branch: inst.activeBranch,
    branches: inst.branches || [],
    subjects: inst.subjects || [],
    makeup_cancel_hours: inst.makeupCancelHours,
    quiet_hours_start: inst.quietHoursStart,
    quiet_hours_end: inst.quietHoursEnd,
    payment_reminder_days_before: inst.paymentReminderDaysBefore,
    payment_reminder_days_after: inst.paymentReminderDaysAfter,
    lesson_reminder_hours_before: inst.lessonReminderHoursBefore,
    background_url: inst.backgroundUrl || null,
  };
}

export function institutionFromDb(db) {
  return {
    id: db.id,
    name: db.name,
    city: db.city,
    shortCode: db.short_code,
    activeBranch: db.active_branch,
    branches: db.branches || [],
    subjects: db.subjects || [],
    makeupCancelHours: db.makeup_cancel_hours,
    quietHoursStart: db.quiet_hours_start,
    quietHoursEnd: db.quiet_hours_end,
    paymentReminderDaysBefore: db.payment_reminder_days_before,
    paymentReminderDaysAfter: db.payment_reminder_days_after,
    lessonReminderHoursBefore: db.lesson_reminder_hours_before,
    backgroundUrl: db.background_url || null,
  };
}

export async function transactionUpdateMessages(institutionId, newMessages) {
  // Mesajları 'messages' tablosunda kalıcı olarak sakla (upsert: id çakışmasında güncelle)
  const rows = (newMessages || [])
    .filter((m) => m && m.id)
    .map((m) => messageToDb(m, institutionId));

  if (rows.length > 0) {
    const { error } = await supabase
      .from('messages')
      .upsert(rows, { onConflict: 'id' });
    if (error) {
      console.error('❌ Messages UPSERT hatası:', error);
      return false;
    }
  }

  return true;
}
