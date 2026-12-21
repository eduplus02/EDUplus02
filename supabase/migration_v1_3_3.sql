-- ============================================================
-- KURUMUM v1.3.3 BIRLESIK RLS GÜNCELLEMESİ
-- Supabase SQL Editor'e TEK PARÇA olarak yapıştırın.
--
-- İçerik:
--   1) v1.3.2 düzeltmeleri (managers.id uuid/text uyuşmazlığı)
--   2) Veli/öğretmen sanal auth kullanıcıları için yeni yardımcılar
--   3) 10 veri tablosu için RLS politikaları
--      (messages, direct_conversations, homework_threads,
--       makeup_requests, teachers, students, lessons,
--       attendance, exams, accounting)
--
-- Bu script yeniden çalıştırılabilir (idempotent):
-- politikalar önce silinir, sonra yeniden oluşturulur.
-- ============================================================

-- ============ 1. YARDIMCI FONKSİYONLAR ============

-- Yönetici rolü (sanal auth kullanıcılarının uid'si managers.id ile eşleşir)
drop function if exists public.get_current_user_role() cascade;
create function public.get_current_user_role()
returns text language sql stable
security definer
as $$
  select role from public.managers where id = auth.uid()::text limit 1;
$$;

-- Yöneticinin kurumu
drop function if exists public.get_current_user_institution() cascade;
create function public.get_current_user_institution()
returns text language sql stable
security definer
as $$
  select institution_id from public.managers where id = auth.uid()::text limit 1;
$$;

-- TÜM kullanıcı türleri için kurum çözümleyici:
-- Yönetici -> managers.id; Öğretmen/Veli -> e-posta yerel adı (username@edupulse.local)
drop function if exists public.get_current_institution() cascade;
create function public.get_current_institution()
returns text language sql stable
security definer
as $$
  select coalesce(
    (select m.institution_id from public.managers m
     where m.id = auth.uid()::text limit 1),
    (select t.institution_id from public.teachers t
     where lower(t.username) = lower(split_part(coalesce(auth.jwt() ->> 'email',''),'@',1))
     limit 1),
    (select s.institution_id from public.students s
     where lower(s.username) = lower(split_part(coalesce(auth.jwt() ->> 'email',''),'@',1))
     limit 1)
  );
$$;

-- Veli için kendi öğrencisi (makeup/ödev/birebir mesaj yazma izni)
drop function if exists public.get_current_student_id() cascade;
create function public.get_current_student_id()
returns text language sql stable
security definer
as $$
  select s.id from public.students s
  where lower(s.username) = lower(split_part(coalesce(auth.jwt() ->> 'email',''),'@',1))
  limit 1;
$$;

-- Yönetici veya öğretmen mi? (veri tablolarına yazma yetkisi; veliye yazma yoktur)
drop function if exists public.is_current_user_staff() cascade;
create function public.is_current_user_staff()
returns boolean language sql stable
security definer
as $$
  select exists (
    select 1 from public.managers m where m.id = auth.uid()::text
    union all
    select 1 from public.teachers t
    where lower(t.username) = lower(split_part(coalesce(auth.jwt() ->> 'email',''),'@',1))
  );
$$;

-- ============ 2. INSTITUTIONS POLİTİKALARI ============

drop policy if exists "Süper Yöneticiler her şeyi görür" on public.institutions;
create policy "Süper Yöneticiler her şeyi görür" on public.institutions
  for all using (public.get_current_user_role() = 'Süper Yönetici');

drop policy if exists "Kurum Yöneticileri kendi kurumunu görür" on public.institutions;
create policy "Kurum Yöneticileri kendi kurumunu görür" on public.institutions
  for select using (id = public.get_current_institution());

drop policy if exists "Süper Yöneticiler kurum ekleyebilir" on public.institutions;
create policy "Süper Yöneticiler kurum ekleyebilir" on public.institutions
  for insert with check (public.get_current_user_role() = 'Süper Yönetici');

drop policy if exists "Kurum Yöneticileri kendi kurumunu güncelleyebilir" on public.institutions;
create policy "Kurum Yöneticileri kendi kurumunu güncelleyebilir"
  on public.institutions
  for update
  using (id = public.get_current_institution())
  with check (id = public.get_current_institution());

drop policy if exists "Kurum Yöneticileri kendi kurumunu silebilir" on public.institutions;
create policy "Kurum Yöneticileri kendi kurumunu silebilir"
  on public.institutions
  for delete
  using (id = public.get_current_institution());

-- ============ 3. MANAGERS POLİTİKALARI ============

drop policy if exists "Süper Yöneticiler managers tablosunu yönetebilir" on public.managers;
create policy "Süper Yöneticiler managers tablosunu yönetebilir" on public.managers
  for all using (public.get_current_user_role() = 'Süper Yönetici');

drop policy if exists "Kurum Yöneticileri kendi kurumu yöneticilerini görür" on public.managers;
create policy "Kurum Yöneticileri kendi kurumu yöneticilerini görür" on public.managers
  for select using (
    id = auth.uid()::text OR
    institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum Yöneticileri kendi kurumuna yönetici ekleyebilir" on public.managers;
create policy "Kurum Yöneticileri kendi kurumuna yönetici ekleyebilir" on public.managers
  for insert with check (institution_id = public.get_current_institution());

drop policy if exists "Kurum Yöneticileri kendi kurumuna bağlı yöneticileri güncelleyebilir" on public.managers;
create policy "Kurum Yöneticileri kendi kurumuna bağlı yöneticileri güncelleyebilir" on public.managers
  for update using (institution_id = public.get_current_institution())
  with check (institution_id = public.get_current_institution());

drop policy if exists "Kurum Yöneticileri kendi kurumuna bağlı yöneticileri silebilir" on public.managers;
create policy "Kurum Yöneticileri kendi kurumuna bağlı yöneticileri silebilir" on public.managers
  for delete using (institution_id = public.get_current_institution());

-- ============ 4. VERİ TABLOLARI: teachers, students, lessons,
--                 attendance, exams, accounting, messages ============
-- Okuma: süper yönetici veya kendi kurumunun verisi (veli/öğretmen dahil).
-- Yazma: yalnızca yönetici veya öğretmen (veli yazamaz).

drop policy if exists "Kurum içi okuma (teachers)" on public.teachers;
create policy "Kurum içi okuma (teachers)" on public.teachers
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum içi yazma (teachers)" on public.teachers;
create policy "Kurum içi yazma (teachers)" on public.teachers
  for all
  using (public.is_current_user_staff() and institution_id = public.get_current_institution())
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

drop policy if exists "Kurum içi okuma (students)" on public.students;
create policy "Kurum içi okuma (students)" on public.students
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum içi yazma (students)" on public.students;
create policy "Kurum içi yazma (students)" on public.students
  for all
  using (public.is_current_user_staff() and institution_id = public.get_current_institution())
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

drop policy if exists "Kurum içi okuma (lessons)" on public.lessons;
create policy "Kurum içi okuma (lessons)" on public.lessons
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum içi yazma (lessons)" on public.lessons;
create policy "Kurum içi yazma (lessons)" on public.lessons
  for all
  using (public.is_current_user_staff() and institution_id = public.get_current_institution())
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

drop policy if exists "Kurum içi okuma (attendance)" on public.attendance;
create policy "Kurum içi okuma (attendance)" on public.attendance
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum içi yazma (attendance)" on public.attendance;
create policy "Kurum içi yazma (attendance)" on public.attendance
  for all
  using (public.is_current_user_staff() and institution_id = public.get_current_institution())
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

drop policy if exists "Kurum içi okuma (exams)" on public.exams;
create policy "Kurum içi okuma (exams)" on public.exams
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum içi yazma (exams)" on public.exams;
create policy "Kurum içi yazma (exams)" on public.exams
  for all
  using (public.is_current_user_staff() and institution_id = public.get_current_institution())
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

drop policy if exists "Kurum içi okuma (accounting)" on public.accounting;
create policy "Kurum içi okuma (accounting)" on public.accounting
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum içi yazma (accounting)" on public.accounting;
create policy "Kurum içi yazma (accounting)" on public.accounting
  for all
  using (public.is_current_user_staff() and institution_id = public.get_current_institution())
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

drop policy if exists "Kurum içi okuma (messages)" on public.messages;
create policy "Kurum içi okuma (messages)" on public.messages
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum içi yazma (messages)" on public.messages;
create policy "Kurum içi yazma (messages)" on public.messages
  for all
  using (public.is_current_user_staff() and institution_id = public.get_current_institution())
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

-- ============ 5. BİREBİR MESAJLAR (direct_conversations) ============
-- Okuma: Süper Yönetici, staff (kurum), VELO KENDİ ÖĞRENCİSİ.
-- Yazma: Süper Yönetici, staff (kurum), VELO KENDİ ÖĞRENCİSİ.
-- Güncelleme/Silme: Staff veya veli kendi mesajları.

drop policy if exists "Kurum içi okuma (direct_conversations)" on public.direct_conversations;
create policy "Kurum içi okuma (direct_conversations)" on public.direct_conversations
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or (public.is_current_user_staff() and institution_id = public.get_current_institution())
    or student_id = public.get_current_student_id()
  );

drop policy if exists "Kurum içi yazma (direct_conversations)" on public.direct_conversations;
create policy "Kurum içi yazma (direct_conversations)" on public.direct_conversations
  for insert
  with check (
    public.get_current_user_role() = 'Süper Yönetici'
    or (public.is_current_user_staff() and institution_id = public.get_current_institution())
    or student_id = public.get_current_student_id()
  );

drop policy if exists "Kendine güncelleme (direct_conversations)" on public.direct_conversations;
create policy "Kendine güncelleme (direct_conversations)" on public.direct_conversations
  for update
  using (
    (public.is_current_user_staff() and institution_id = public.get_current_institution())
    or student_id = public.get_current_student_id()
  )
  with check (
    (public.is_current_user_staff() and institution_id = public.get_current_institution())
    or student_id = public.get_current_student_id()
  );

drop policy if exists "Kurum içi silme (direct_conversations)" on public.direct_conversations;
create policy "Kurum içi silme (direct_conversations)" on public.direct_conversations
  for delete
  using (public.is_current_user_staff() and institution_id = public.get_current_institution());

-- ============ 6. ÖDEV AKIŞLARI (homework_threads) ============

drop policy if exists "Kurum içi okuma (homework_threads)" on public.homework_threads;
create policy "Kurum içi okuma (homework_threads)" on public.homework_threads
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or institution_id = public.get_current_institution()
  );

drop policy if exists "Kurum içi yazma (homework_threads)" on public.homework_threads;
create policy "Kurum içi yazma (homework_threads)" on public.homework_threads
  for insert
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

drop policy if exists "Kendine güncelleme (homework_threads)" on public.homework_threads;
create policy "Kendine güncelleme (homework_threads)" on public.homework_threads
  for update
  using (
    (public.is_current_user_staff() and institution_id = public.get_current_institution())
    or student_name = (select s.name from public.students s where s.id = public.get_current_student_id())
  )
  with check (
    (public.is_current_user_staff() and institution_id = public.get_current_institution())
    or student_name = (select s.name from public.students s where s.id = public.get_current_student_id())
  );

drop policy if exists "Kurum içi silme (homework_threads)" on public.homework_threads;
create policy "Kurum içi silme (homework_threads)" on public.homework_threads
  for delete
  using (public.is_current_user_staff() and institution_id = public.get_current_institution());

-- ============ 7. TELAFİ TALEPLERİ (makeup_requests) ============
-- Veli: yalnızca kendi taleplerini görür ve yalnızca kendi öğrencisi için talep açar.
-- Staff (yönetici/öğretmen): kendi kurumunda onaylar/günceller/siler.

drop policy if exists "Kurum içi okuma (makeup_requests)" on public.makeup_requests;
create policy "Kurum içi okuma (makeup_requests)" on public.makeup_requests
  for select using (
    public.get_current_user_role() = 'Süper Yönetici'
    or (public.is_current_user_staff() and institution_id = public.get_current_institution())
    or student_id = public.get_current_student_id()
  );

drop policy if exists "Kurum içi talep oluşturma (makeup_requests)" on public.makeup_requests;
create policy "Kurum içi talep oluşturma (makeup_requests)" on public.makeup_requests
  for insert
  with check (
    (public.is_current_user_staff() and institution_id = public.get_current_institution())
    or student_id = public.get_current_student_id()
  );

drop policy if exists "Kurum içi güncelleme (makeup_requests)" on public.makeup_requests;
create policy "Kurum içi güncelleme (makeup_requests)" on public.makeup_requests
  for update
  using (public.is_current_user_staff() and institution_id = public.get_current_institution())
  with check (public.is_current_user_staff() and institution_id = public.get_current_institution());

drop policy if exists "Kurum içi silme (makeup_requests)" on public.makeup_requests;
create policy "Kurum içi silme (makeup_requests)" on public.makeup_requests
  for delete
  using (public.is_current_user_staff() and institution_id = public.get_current_institution());

-- ============ BİTTİ ============
-- Kontrol (isteğe bağlı):
-- select tablename, policyname from pg_policies
-- where schemaname = 'public' order by tablename, policyname;
