-- migration_v1_3_2.sql
-- Kurum/Şube Yöneticisi girişindeki RLS hatalarını çözer.
-- Bu scripti TEK PARÇA olarak çalıştırın (yeni boş sorgu sekmesine yapıştırın).

-- 1) Fonksiyonlar: security definer (RLS sonsuz döngüsünü önler) + ::text cast (managers.id text olduğu için)
drop function if exists public.get_current_user_role();
create function public.get_current_user_role()
returns text language sql stable
security definer
as $$
  select role from public.managers where id = auth.uid()::text;
$$;

drop function if exists public.get_current_user_institution();
create function public.get_current_user_institution()
returns text language sql stable
security definer
as $$
  select institution_id from public.managers where id = auth.uid()::text;
$$;

-- 2) institutions UPDATE + DELETE policy'leri (şube ekleme/silme kalıcılığı)
drop policy if exists "Kurum Yöneticileri kendi kurumunu güncelleyebilir" on public.institutions;
create policy "Kurum Yöneticileri kendi kurumunu güncelleyebilir"
  on public.institutions
  for update
  using (id = public.get_current_user_institution())
  with check (id = public.get_current_user_institution());

drop policy if exists "Kurum Yöneticileri kendi kurumunu silebilir" on public.institutions;
create policy "Kurum Yöneticileri kendi kurumunu silebilir"
  on public.institutions
  for delete
  using (id = public.get_current_user_institution());

-- 3) managers SELECT policy'sindeki eski "text = uuid" hatası: ::text cast ile düzeltildi
drop policy if exists "Kurum Yöneticileri kendi kurumu yöneticilerini görür" on public.managers;
create policy "Kurum Yöneticileri kendi kurumu yöneticilerini görür" on public.managers
  for select using (
    id = auth.uid()::text OR
    institution_id = public.get_current_user_institution()
  );
