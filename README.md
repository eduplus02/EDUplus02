# Kurumum - Öğrenci ve Kurum Takip Sistemi

Mobil ve masaüstü cihazlardan erişilebilen; **Yönetici**, **Öğretmen**, **Veli** ve **Öğrenci** panellerini tek merkezde birleştiren tam kapsamlı kurum yönetim uygulaması.

## Kurulum ve Çalıştırma

1. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```
2. `.env.example` dosyasını `.env.local` olarak kopyalayıp Supabase bilgilerinizi girin:
   ```bash
   cp .env.example .env.local
   ```
3. Yerel sunucuyu başlatın:
   ```bash
   npm run dev
   ```

## Veritabanı ve Güvenlik (Supabase)
- `supabase/schema.sql` dosyasının içeriğini Supabase projenizdeki **SQL Editor** ekranına yapıştırıp çalıştırın.
- Tüm tablolarda **Row Level Security (RLS)** aktif olarak tanımlanmıştır.

## Vercel ile Yayınlama
1. Projeyi GitHub deponuza yükleyin.
2. Vercel üzerinde **Add New Project** diyerek deponuzu seçin.
3. **Environment Variables** bölümüne `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` anahtarlarını ekleyip **Deploy** butonuna tıklayın.
