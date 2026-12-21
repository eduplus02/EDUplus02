// Otomatik hatırlatma mesajları üretici
// Ödeme hatırlatma + Ders hatırlatma

import { todayISO } from './date';

/**
 * Ödeme hatırlatma mesajlarını üretir
 * @param {object} institution - Kurum objesi
 * @returns {Array} - Oluşturulacak mesaj listesi
 */
export function generatePaymentReminders(institution) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTime = today.getTime();
  const todayStr = todayISO();

  const daysBefore = Number(institution.paymentReminderDaysBefore) || 3;
  const daysAfter = Number(institution.paymentReminderDaysAfter) || 3;

  const messages = [];
  const students = institution.students || [];

  // Son gönderim tarihini takip etmek için — mesaj id'sinde tarih var
  const existingMessages = institution.messages || [];

  students.forEach((student) => {
    const remaining = Math.max(0, (Number(student.fee) || 0) - (Number(student.paid) || 0));
    if (remaining <= 0 || !student.dueDate) return;

    const dueDate = new Date(student.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    const dueTime = dueDate.getTime();

    const diffDays = Math.round((dueTime - todayTime) / (1000 * 60 * 60 * 24));

    let shouldSend = false;
    let title = '';
    let body = '';

    // 1. Vadeden önce (X gün kala)
    if (diffDays === daysBefore && diffDays > 0) {
      shouldSend = true;
      title = `📌 Ödeme Hatırlatması: ${student.name}`;
      body = `Sayın Veli, öğrenciniz ${student.name} için ${student.dueDate} vadeli ${remaining.toLocaleString('tr-TR')} TL ödeme yaklaşıyor. Vade tarihine ${diffDays} gün kaldı. Bilgilendirme için teşekkür ederiz.`;
    }

    // 2. Vade günü
    if (diffDays === 0) {
      shouldSend = true;
      title = `⚠️ Ödeme Günü: ${student.name}`;
      body = `Sayın Veli, öğrenciniz ${student.name} için bugün ${remaining.toLocaleString('tr-TR')} TL ödeme vadesi doluyor. Ödemenizi tamamlamanızı rica ederiz.`;
    }

    // 3. Vade geçtikten sonra (X gün sonra)
    if (diffDays === -daysAfter) {
      shouldSend = true;
      title = `🚨 Gecikmiş Ödeme: ${student.name}`;
      body = `Sayın Veli, öğrenciniz ${student.name} için ${student.dueDate} vadeli ${remaining.toLocaleString('tr-TR')} TL ödeme ${daysAfter} gün gecikmiştir. En kısa sürede ödeme yapmanızı rica ederiz.`;
    }

    if (shouldSend) {
      // Aynı gün için aynı mesaj zaten var mı?
      const messageId = `msg-payment-${student.id}-${todayStr}`;
      const alreadyExists = existingMessages.some((m) => m.id === messageId);

      if (!alreadyExists) {
        messages.push({
          id: messageId,
          date: todayStr,
          branch: student.branch || institution.activeBranch,
          audience: `Veli (${student.name})`,
          title: title,
          body: body,
          readBy: [],
          isAutoReminder: true,
          type: 'payment',
        });
      }
    }
  });

  return messages;
}

/**
 * Ders hatırlatma mesajlarını üretir
 * @param {object} institution - Kurum objesi
 * @returns {Array} - Oluşturulacak mesaj listesi
 */
export function generateLessonReminders(institution) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  const hoursBefore = Number(institution.lessonReminderHoursBefore) || 2;

  const messages = [];
  const lessons = institution.lessons || [];
  const students = institution.students || [];
  const existingMessages = institution.messages || [];

  // Gün isimleri
  const JS_DAY_TO_TR = [
    'Pazar',
    'Pazartesi',
    'Salı',
    'Çarşamba',
    'Perşembe',
    'Cuma',
    'Cumartesi',
  ];
  const todayDayName = JS_DAY_TO_TR[now.getDay()];

  lessons.forEach((lesson) => {
    // Sadece bugün olan dersleri kontrol et
    if (lesson.day !== todayDayName) return;

    // Ders saati parse et (örn: "17:00 - 18:30")
    const timeMatch = (lesson.time || '').match(/(\d{1,2}):(\d{2})/);
    if (!timeMatch) return;

    const lessonHour = Number(timeMatch[1]);
    const lessonMinute = Number(timeMatch[2]);

    const lessonStart = new Date(now);
    lessonStart.setHours(lessonHour, lessonMinute, 0, 0);

    const diffMs = lessonStart.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    // Ders başlamasına X saat kalmış mı? (0 ile X arasında)
    const shouldSend = diffHours > 0 && diffHours <= hoursBefore;

    if (!shouldSend) return;

    // Aynı ders için aynı gün mesaj zaten gönderilmiş mi?
    const messageId = `msg-lesson-${lesson.id}-${today}`;
    const alreadyExists = existingMessages.some((m) => m.id === messageId);
    if (alreadyExists) return;

    // Bu dersteki öğrencileri bul
    const lessonStudents = students.filter(
      (s) => s.branch === lesson.branch && s.subject === lesson.subject
    );

    if (lessonStudents.length === 0) return;

    // Öğretmene mesaj
    messages.push({
      id: messageId,
      date: today,
      branch: lesson.branch,
      audience: `Öğretmen (${lesson.teacher})`,
      title: `📚 Ders Hatırlatması: ${lesson.title}`,
      body: `Bugün saat ${lesson.time}'de ${lesson.branch} şubesinde "${lesson.title}" dersiniz var. Öğrenciler: ${lessonStudents.map((s) => s.name).join(', ')}. İyi dersler!`,
      readBy: [],
      isAutoReminder: true,
      type: 'lesson-teacher',
    });

    // Velilere mesaj (her öğrenci için ayrı)
    lessonStudents.forEach((student) => {
      const veliMessageId = `msg-lesson-${lesson.id}-${student.id}-${today}`;
      const veliAlreadyExists = existingMessages.some(
        (m) => m.id === veliMessageId
      );
      if (veliAlreadyExists) return;

      messages.push({
        id: veliMessageId,
        date: today,
        branch: lesson.branch,
        audience: `Veli (${student.name})`,
        title: `📚 Ders Hatırlatması: ${lesson.title}`,
        body: `Sayın Veli, öğrenciniz ${student.name}'in bugün saat ${lesson.time}'de ${lesson.teacher} ile "${lesson.title}" dersi var. ${lesson.branch} şubesinde. İyi dersler!`,
        readBy: [],
        isAutoReminder: true,
        type: 'lesson-parent',
      });
    });
  });

  return messages;
}

/**
 * Tüm otomatik hatırlatmaları kontrol eder ve yeni mesajları döner
 * @param {object} institution
 * @returns {Array} - Oluşturulacak tüm mesajlar
 */
export function generateAllAutoReminders(institution) {
  if (!institution) return [];

  const paymentMessages = generatePaymentReminders(institution);
  const lessonMessages = generateLessonReminders(institution);

  return [...paymentMessages, ...lessonMessages];
}