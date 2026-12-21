-- migration_v1_3_1.sql
-- Yönetici/şube kaybı düzeltmesi
-- 1) RLS'de kullanılan yardımcı fonksiyonlar (managers.id text olduğu için auth.uid() text'e cast edilir)
-- 2) institutions UPDATE + DELETE policy'leri (şube ekleme/silme kalıcılığı)

create or replace function public.get_current_user_role()
returns text language sql stable
security definer
as $$
  select role from public.managers where id = auth.uid()::text;
$$;

create or replace function public.get_current_user_institution()
returns text language sql stable
security definer
as $$
  select institution_id from public.managers where id = auth.uid()::text;
$$;

create policy "Kurum Yöneticileri kendi kurumunu güncelleyebilir"
  on public.institutions
  for update
  using (id = public.get_current_user_institution())
  with check (id = public.get_current_user_institution());

create policy "Kurum Yöneticileri kendi kurumunu silebilir"
  on public.institutions
  for delete
  using (id = public.get_current_user_institution());
