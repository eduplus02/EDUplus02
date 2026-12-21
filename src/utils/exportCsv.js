export function downloadInstitutionReportCSV(
  institution,
  admin,
  branchFilter = 'ALL'
) {
  if (!institution) return;

  const matchesBranch = (itemBranch) =>
    branchFilter === 'ALL' || itemBranch === branchFilter;

  const escapeCell = (val) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const students = (institution.students || []).filter((s) =>
    matchesBranch(s.branch)
  );
  const lessons = (institution.lessons || []).filter((l) =>
    matchesBranch(l.branch)
  );
  const accounting = (institution.accounting || []).filter((a) =>
    matchesBranch(a.branch)
  );
  const attendance = (institution.attendance || []).filter((at) =>
    matchesBranch(at.branch)
  );
  const exams = (institution.exams || []).filter((ex) =>
    matchesBranch(ex.branch)
  );

  const totalIncome = accounting
    .filter((item) => item.type === 'Gelir')
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const totalExpense = accounting
    .filter((item) => item.type === 'Gider')
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const netBalance = totalIncome - totalExpense;

  const rows = [
    ['KURUM ÖZETİ'],
    ['Dışa Aktaran', `${admin.fullName} (${admin.role})`],
    ['Kurum Adı', institution.name],
    ['Kurum Kodu', institution.shortCode],
    ['Şehir', institution.city],
    ['Aktif Şube', institution.activeBranch],
    [
      'Rapor Şube Kapsamı',
      branchFilter === 'ALL' ? 'Tüm Şubeler' : branchFilter,
    ],
    ['Tanımlı Şubeler', (institution.branches || []).join(' | ')],
    ['Tanımlı Branşlar', (institution.subjects || []).join(' | ')],
    ['Telafi İptal Süre Kuralı (Saat)', institution.makeupCancelHours],
    ['Toplam Öğrenci', students.length],
    ['Toplam Gelir (TL)', totalIncome],
    ['Toplam Gider (TL)', totalExpense],
    ['Net Bakiye (TL)', netBalance],
    [],
    [
      'ÖĞRENCİLER',
      'Sınıf',
      'Şube',
      'Paket',
      'Toplam Ücret (TL)',
      'Ödenen (TL)',
      'Durum',
    ],
    ...students.map((s) => [
      s.name,
      s.grade,
      s.branch,
      s.packageName,
      s.fee,
      s.paid,
      s.status,
    ]),
    [],
    ['DERS PROGRAMI', 'Branş', 'Şube', 'Öğretmen', 'Gün', 'Saat'],
    ...lessons.map((l) => [l.title, l.subject, l.branch, l.teacher, l.day, l.time]),
    [],
    [
      'MUHASEBE KAYITLARI',
      'Tarih',
      'Tür',
      'Kategori',
      'Açıklama',
      'Şube',
      'Tutar (TL)',
    ],
    ...accounting.map((a) => [
      a.date,
      a.type,
      a.category,
      a.description,
      a.branch,
      a.amount,
    ]),
    [],
    ['YOKLAMA KAYITLARI', 'Tarih', 'Öğrenci', 'Şube', 'Ders', 'Durum', 'Not'],
    ...attendance.map((at) => [
      at.date,
      at.studentName,
      at.branch,
      at.lessonTitle,
      at.status,
      at.note,
    ]),
    [],
    ['DENEME SINAVI KAYITLARI', 'Tarih', 'Sınav', 'Öğrenci', 'Şube', 'Branş', 'Sonuç'],
    ...exams.map((ex) => [
      ex.date,
      ex.examTitle,
      ex.studentName,
      ex.branch,
      ex.subject,
      ex.score,
    ]),
  ];

  const csvContent =
    '\uFEFF' + rows.map((r) => r.map(escapeCell).join(';')).join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const scopeSlug =
    branchFilter === 'ALL'
      ? 'tum-subeler'
      : branchFilter
          .toLowerCase()
          .replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ]+/gi, '-')
          .replace(/^-|-$/g, '');
  const safeName = institution.name
    .toLowerCase()
    .replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ]+/gi, '-')
    .replace(/^-|-$/g, '');

  link.href = url;
  link.setAttribute(
    'download',
    `${safeName || 'kurum'}-${scopeSlug || 'rapor'}-rapor.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
