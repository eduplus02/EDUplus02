-- EDU PULSE (KURUMUM) V1.3.0 SUPABASE MIGRATION SCRIPT
-- Bu betik tüm gerekli tabloları, RLS politikalarını ve temel indeksleri oluşturur.

-- 1. TABLOLARIN OLUŞTURULMASI

-- Kurumlar
create table if not exists public.institutions (
  id text primary key, -- Uygulama tarafında üretilen 'inst-...' formatında ID'ler
  name text not null,
  city text,
  short_code text,
  active_branch text,
  branches text[] default '{}',
  subjects text[] default '{}',
  makeup_cancel_hours int default 6,
  quiet_hours_start text default '22:00',
  quiet_hours_end text default '08:00',
  payment_reminder_days_before int default 3,
  payment_reminder_days_after int default 2,
  lesson_reminder_hours_before int default 2,
  background_url text,
  created_at timestamptz default now()
);

-- Yöneticiler (Supabase Auth ile ilişkilendirilmiş)
create table if not exists public.managers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  username text unique not null,
  password_hash text, -- Demo fallback için
  email text unique,
  phone text,
  role text not null check (role in ('Süper Yönetici', 'Kurum Yöneticisi', 'Şube Yöneticisi')),
  institution_id text references public.institutions(id) on delete cascade, -- 'ALL' için null veya özel string
  branch text default 'ALL',
  status text default 'Aktif',
  created_at timestamptz default now()
);

-- Öğretmenler
create table if not exists public.teachers (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  name text not null,
  subject text,
  branch text,
  weekly_hours int default 0,
  completed_lessons int default 0,
  lesson_rate numeric(10,2) default 0,
  status text default 'Aktif',
  username text unique,
  password_hash text,
  created_at timestamptz default now()
);

-- Öğrenciler
create table if not exists public.students (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  name text not null,
  grade text,
  branch text,
  package_name text,
  total_lessons int default 0,
  used_lessons int default 0,
  makeup_credits int default 2,
  due_date text,
  parent_phone text,
  fee numeric(10,2) default 0,
  paid numeric(10,2) default 0,
  status text default 'Aktif',
  subject text,
  teacher_id text references public.teachers(id) on delete set null,
  teacher_name text,
  username text unique,
  password_hash text,
  created_at timestamptz default now()
);

-- Ders Programı
create table if not exists public.lessons (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  title text,
  subject text,
  branch text,
  teacher text,
  day text,
  time text,
  capacity int default 12,
  enrolled_count int default 0,
  created_at timestamptz default now()
);

-- Yoklama Kayıtları
create table if not exists public.attendance (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  date text not null,
  student_id text references public.students(id) on delete cascade,
  student_name text,
  branch text,
  lesson_title text,
  status text check (status in ('Geldi', 'Gelmedi', 'İzinli', 'Telafi')),
  parent_notified boolean default false,
  note text,
  created_at timestamptz default now()
);

-- Sınav Sonuçları
create table if not exists public.exams (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  date text,
  exam_title text,
  student_name text,
  branch text,
  subject text,
  score numeric(10,2),
  created_at timestamptz default now()
);

-- Muhasebe (Gelir/Gider)
create table if not exists public.accounting (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  receipt_no text,
  date text,
  type text check (type in ('Gelir', 'Gider')),
  category text,
  description text,
  branch text,
  amount numeric(12,2) default 0,
  created_at timestamptz default now()
);

-- Duyurular ve Mesajlar
create table if not exists public.messages (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  date text,
  branch text,
  audience text,
  title text,
  body text,
  read_by text[] default '{}',
  is_auto_reminder boolean default false,
  type text,
  created_at timestamptz default now()
);

-- Birebir Mesajlaşmalar
create table if not exists public.direct_conversations (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  branch text,
  student_name text,
  student_id text references public.students(id) on delete cascade,
  parent_name text,
  recipient_id text,
  recipient_name text,
  recipient_role text,
  recipient_detail text,
  updated_at text,
  messages jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- Ödev Akışları
create table if not exists public.homework_threads (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  date text,
  branch text,
  student_name text,
  teacher_name text,
  subject text,
  homework_title text,
  teacher_note text,
  parent_reply text,
  status text default 'Bekliyor',
  created_at timestamptz default now()
);

-- Telafi Talepleri
create table if not exists public.makeup_requests (
  id text primary key,
  institution_id text references public.institutions(id) on delete cascade,
  student_id text references public.students(id) on delete cascade,
  student_name text,
  branch text,
  teacher_name text,
  original_lesson text,
  requested_day text,
  requested_time text,
  reason text,
  teacher_approval boolean default false,
  admin_approval boolean default false,
  created_at timestamptz default now()
);

-- 2. GÜVENLİK (RLS) YAPILANDIRMASI

-- RLS Aktifleştirme
alter table public.institutions enable row level security;
alter table public.managers enable row level security;
alter table public.teachers enable row level security;
alter table public.students enable row level security;
alter table public.lessons enable row level security;
alter table public.attendance enable row level security;
alter table public.exams enable row level security;
alter table public.accounting enable row level security;
alter table public.messages enable row level security;
alter table public.direct_conversations enable row level security;
alter table public.homework_threads enable row level security;
alter table public.makeup_requests enable row level security;

-- Yardımcı Fonksiyonlar
create or replace function public.get_current_user_role()
returns text language sql stable as $$
  select role from public.managers where id = auth.uid();
$$;

create or replace function public.get_current_user_institution()
returns text language sql stable as $$
  select institution_id from public.managers where id = auth.uid();
$$;

-- Politikalar (Örnek: Institutions)
create policy "Süper Yöneticiler her şeyi görür" on public.institutions
  for all using (public.get_current_user_role() = 'Süper Yönetici');

create policy "Kurum Yöneticileri kendi kurumunu görür" on public.institutions
  for select using (id = public.get_current_user_institution());

-- Managers tablosu için RLS politikaları
create policy "Süper Yöneticiler managers tablosunu yönetebilir" on public.managers
  for all using (public.get_current_user_role() = 'Süper Yönetici');

create policy "Kurum Yöneticileri kendi kurumu yöneticilerini görür" on public.managers
  for select using (
    id = auth.uid() OR
    institution_id = public.get_current_user_institution()
  );

create policy "Kurum Yöneticileri kendi kurumuna yönetici ekleyebilir" on public.managers
  for insert with check (
    institution_id = public.get_current_user_institution()
  );

create policy "Kurum Yöneticileri kendi kurumuna bağlı yöneticileri silebilir" on public.managers
  for delete using (
    institution_id = public.get_current_user_institution()
  );

create policy "Kurum Yöneticileri kendi kurumuna bağlı yöneticileri güncelleyebilir" on public.managers
  for update using (
    institution_id = public.get_current_user_institution()
  );

-- Diğer tablolar için benzer politikalar eklenebilir.
-- Not: Uygulama katmanında filtreleme yapıldığı için en temel RLS yeterlidir.

-- 3. İNDEKSLEME
create index idx_students_institution on public.students(institution_id);
create index idx_teachers_institution on public.teachers(institution_id);
create index idx_lessons_institution on public.lessons(institution_id);
create index idx_attendance_date on public.attendance(date);
create index idx_accounting_date on public.accounting(date);
