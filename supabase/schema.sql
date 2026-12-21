-- KURUMUM SURUM 1.3.0 TAM VERITABANI SEMASI VE RLS GUVENLIK POLITIKALARI
-- Supabase -> SQL Editor icerisinde tek seferde calistirin.

create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  phone text,
  address text,
  first_lesson_time text default '07:00',
  last_lesson_time text default '23:00',
  lesson_duration_min int default 45,
  cancel_hours_limit int default 6,
  makeup_days_limit int default 30,
  branches text[] default array['Hızlı Okuma', 'Matematik', 'İngilizce', 'Piyano', 'Robotik Kodlama'],
  created_at timestamptz default now()
);

create table if not exists public.campuses (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.institutions(id) on delete cascade,
  name text not null,
  address text,
  phone text,
  created_at timestamptz default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  institution_id uuid references public.institutions(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  role text not null check (role in ('admin', 'sub_admin', 'staff', 'teacher', 'parent', 'student')),
  full_name text not null,
  username text,
  phone text,
  student_code text,
  branches text[] default '{}',
  availability jsonb default '{}'::jsonb,
  private_lesson_counter int default 0,
  group_lesson_counter int default 0,
  created_at timestamptz default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.institutions(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  student_user_id uuid references public.profiles(id) on delete set null,
  parent_user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  username text unique not null,
  student_code text unique not null,
  student_password text,
  parent_name text not null,
  parent_phone text not null,
  parent_password text,
  branch text not null,
  teacher_id uuid references public.profiles(id) on delete set null,
  lesson_mode text default 'group' check (lesson_mode in ('private', 'group')),
  group_schedule text not null,
  salon text default 'Salon 1',
  total_lessons int not null default 8,
  remaining_lessons int not null default 8,
  makeup_credits int not null default 1,
  total_fee numeric(10,2) not null default 0,
  payment_type text check (payment_type in ('PEŞİN', 'TAKSİTLİ')),
  auto_renew boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.institutions(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  student_id uuid references public.students(id) on delete cascade,
  candidate_name text,
  candidate_phone text,
  teacher_id uuid references public.profiles(id) on delete set null,
  branch text not null,
  lesson_type text not null default 'regular' check (lesson_type in ('regular', 'extra', 'trial')),
  lesson_date text not null,
  lesson_time text not null,
  duration_min int default 45,
  status text not null default 'scheduled' check (status in ('scheduled', 'present', 'absent', 'canceled', 'holiday_canceled', 'makeup_pending', 'makeup_approved')),
  teacher_note text,
  homework text,
  makeup_slot text,
  teacher_approved boolean default false,
  admin_approved boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.institutions(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  direction text not null check (direction in ('income', 'expense')),
  category text not null check (category in ('student_payment', 'other_income', 'institution_expense', 'staff_expense')),
  student_id uuid references public.students(id) on delete set null,
  teacher_id uuid references public.profiles(id) on delete set null,
  counter_type text check (counter_type in ('private', 'group')),
  paid_lesson_count int,
  amount numeric(10,2) not null,
  tx_date text not null,
  payment_method text check (payment_method in ('NAKİT', 'HAVALE', 'KART')),
  receipt_url text,
  note text,
  created_at timestamptz default now()
);

create table if not exists public.installments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.institutions(id) on delete cascade,
  student_id uuid references public.students(id) on delete cascade,
  installment_no int not null,
  amount numeric(10,2) not null,
  due_date text not null,
  paid boolean default false,
  payment_method text check (payment_method in ('NAKİT', 'HAVALE', 'KART')),
  receipt_url text,
  paid_at timestamptz
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.institutions(id) on delete cascade,
  sender_id text not null,
  sender_name text not null,
  sender_role text not null,
  receiver_id text not null,
  body text not null,
  reported boolean default false,
  read_by text[] default '{}',
  created_at timestamptz default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.institutions(id) on delete cascade,
  target text not null,
  title text not null,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists public.managers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  username text unique not null,
  password_hash text,
  email text unique,
  phone text,
  role text not null check (role in ('Süper Yönetici', 'Kurum Yöneticisi', 'Şube Yöneticisi')),
  institution_id uuid references public.institutions(id) on delete cascade,
  branch text default 'ALL',
  status text default 'Aktif',
  created_at timestamptz default now()
);

-- RLS AKTIFLESTIRME
alter table public.institutions enable row level security;
alter table public.campuses enable row level security;
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.lessons enable row level security;
alter table public.transactions enable row level security;
alter table public.installments enable row level security;
alter table public.messages enable row level security;
alter table public.announcements enable row level security;
alter table public.managers enable row level security;

create schema if not exists private;
create or replace function private.current_user_role()
returns text language sql security definer set search_path = '' stable as $$
  select role from public.profiles where id = (select auth.uid());
$$;

create or replace function private.current_user_institution()
returns uuid language sql security definer set search_path = '' stable as $$
  select institution_id from public.profiles where id = (select auth.uid());
$$;

create policy "Profil erisimi" on public.profiles
  for select to authenticated
  using (
    (select auth.uid()) is not null and (
      id = (select auth.uid())
      or (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin', 'staff', 'teacher'))
    )
  );

create policy "Kurum erisimi" on public.institutions
  for select to authenticated
  using (id = private.current_user_institution() or private.current_user_role() in ('admin', 'sub_admin'));

create policy "Kurum olusturma" on public.institutions
  for insert to authenticated
  with check (private.current_user_role() in ('admin', 'sub_admin'));

create policy "Kurum guncelleme" on public.institutions
  for update to authenticated
  using (id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'))
  with check (id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'));

create policy "Kurum silme" on public.institutions
  for delete to authenticated
  using (id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'));

create policy "Campus erisimi" on public.campuses
  for select to authenticated
  using (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin', 'staff', 'teacher'));

create policy "Campus yonetimi" on public.campuses
  for all to authenticated
  using (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin', 'staff'))
  with check (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin', 'staff'));

create policy "Ogrenci erisimi" on public.students
  for select to authenticated
  using (
    institution_id = private.current_user_institution() and (
      private.current_user_role() in ('admin', 'sub_admin', 'staff')
      or teacher_id = (select auth.uid())
      or parent_user_id = (select auth.uid())
      or student_user_id = (select auth.uid())
    )
  );

create policy "Yonetim ogrenci yazma" on public.students
  for all to authenticated
  using (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin', 'staff'))
  with check (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin', 'staff'));

create policy "Ders erisimi" on public.lessons
  for select to authenticated
  using (
    institution_id = private.current_user_institution() and (
      private.current_user_role() in ('admin', 'sub_admin', 'staff')
      or teacher_id = (select auth.uid())
      or student_id in (select id from public.students where parent_user_id = (select auth.uid()) or student_user_id = (select auth.uid()))
    )
  );

create policy "Finans gizliligi" on public.transactions
  for all to authenticated
  using (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'))
  with check (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'));

create policy "Taksit gizliligi" on public.installments
  for select to authenticated
  using (
    institution_id = private.current_user_institution() and (
      private.current_user_role() in ('admin', 'sub_admin')
      or student_id in (select id from public.students where parent_user_id = (select auth.uid()))
    )
  );

create policy "Taksit yonetimi" on public.installments
  for all to authenticated
  using (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'))
  with check (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'));

create policy "Mesaj erisimi" on public.messages
  for all to authenticated
  using (
    sender_id = (select auth.uid())::text
    or receiver_id = (select auth.uid())::text
    or (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'))
  )
  with check (
    sender_id = (select auth.uid())::text
    or receiver_id = (select auth.uid())::text
    or (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'))
  );

create policy "Duyuru erisimi" on public.announcements
  for all to authenticated
  using (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin', 'staff', 'teacher', 'parent', 'student'))
  with check (institution_id = private.current_user_institution() and private.current_user_role() in ('admin', 'sub_admin'));

-- Yönetici yönetimi
create policy "Yonetici erisimi" on public.managers
  for select to authenticated
  using (role in ('Süper Yönetici', 'Kurum Yöneticisi', 'Şube Yöneticisi'));

create policy "Yonetici silme" on public.managers
  for delete to authenticated
  using (role in ('Süper Yönetici', 'Kurum Yöneticisi', 'Şube Yöneticisi'));

create policy "Yonetici ekleme/duzeltme" on public.managers
  for all to authenticated
  with check (role in ('Süper Yönetici', 'Kurum Yöneticisi', 'Şube Yöneticisi'));
