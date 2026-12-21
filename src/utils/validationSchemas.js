import { z } from 'zod';

export const studentSchema = z
  .object({
    name: z
      .string()
      .min(2, 'Ad Soyad en az 2 karakter olmalıdır')
      .max(60, 'Ad Soyad 60 karakterden uzun olamaz'),
    grade: z.string().min(1, 'Sınıf bilgisi zorunludur'),
    branch: z.string().min(1, 'Şube seçilmelidir'),
    parentPhone: z
      .string()
      .min(10, 'Telefon numarası çok kısa')
      .regex(/^0?5\d{9}$/, 'Geçerli bir cep telefonu girin (05XX XXX XX XX)'),
    packageName: z.string().min(2, 'Paket adı zorunludur'),
    subject: z.string().min(1, 'Branş seçilmelidir'),
    teacherId: z.string().min(1, 'Öğretmen seçilmelidir'),
    totalLessons: z.coerce
      .number()
      .int('Ders sayısı tam sayı olmalıdır')
      .min(1, 'En az 1 ders olmalıdır')
      .max(200, 'En fazla 200 ders olabilir'),
    dueDate: z.string().min(1, 'Vade tarihi zorunludur'),
    fee: z.coerce
      .number()
      .min(0, 'Ücret negatif olamaz')
      .max(1000000, 'Ücret çok yüksek'),
    paid: z.coerce.number().min(0, 'Peşinat negatif olamaz'),
  })
  .refine((data) => data.paid <= data.fee, {
    message: 'Peşinat toplam ücretten fazla olamaz',
    path: ['paid'],
  });