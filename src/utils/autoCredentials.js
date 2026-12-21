// Ad Soyad'dan otomatik kullanıcı adı ve şifre üretir
// Şifre formatı: ad baş harfi + soyad tamamı + "123" (örn: Ahmet Koç → akoc123)
// Kullanıcı adı formatı: ad.soyad (çakışma varsa ad.soyad2, ad.soyad3...)

export function generateCredentials(fullName, existingUsernames = []) {
  const clean = (str) =>
    (str || '')
      .toLowerCase()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const parts = clean(fullName).split(' ').filter(Boolean);
  if (parts.length === 0) {
    return { username: 'user', password: 'u123' };
  }

  const firstName = parts[0];
  const lastName = parts.slice(1).join('') || firstName;

  // Şifre: ad baş harfi + soyad tamamı + 123
  const password = `${firstName[0]}${lastName}123`;

  // Kullanıcı adı: ad.soyad (çakışma varsa numara ekle)
  const baseUsername = `${firstName}.${lastName}`;
  let username = baseUsername;
  let counter = 2;
  while (existingUsernames.includes(username.toLowerCase())) {
    username = `${baseUsername}${counter}`;
    counter++;
  }

  return { username, password };
}

// Tüm mevcut kullanıcı adlarını toplar (managers + teachers + students)
export function getAllExistingUsernames({ managers = [], teachers = [], students = [] }) {
  return [
    ...managers.map((m) => (m.username || '').toLowerCase()),
    ...teachers.map((t) => (t.username || '').toLowerCase()),
    ...students.map((s) => (s.username || '').toLowerCase()),
  ].filter(Boolean);
}