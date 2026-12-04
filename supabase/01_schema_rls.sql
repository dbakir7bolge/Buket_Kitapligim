-- Tai_Soft Kitaplığım v2: SQL Editor içinde projenin sahibi olarak çalıştırın.
-- Yönetici kayıtları sadece SQL Editor ile eklenir; kullanıcı uygulama içinden yetki alamaz.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.books (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint valid_book_id check (char_length(id) between 1 and 110),
  constraint valid_book_data check (
    jsonb_typeof(data) = 'object'
    and char_length(btrim(coalesce(data->>'title',''))) between 1 and 240
    and pg_column_size(data) < 100000
  )
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at=now(); return new; end;
$$;
drop trigger if exists books_touch_updated_at on public.books;
create trigger books_touch_updated_at before update on public.books
for each row execute function public.touch_updated_at();

alter table public.admin_users enable row level security;
alter table public.books enable row level security;

-- Herkese ait kitaplar görüntülenebilir; bu yüzden not/raf alanlarına hassas bilgi yazmayın.
revoke all on public.admin_users from anon, authenticated;
revoke all on public.books from anon, authenticated;
grant select on public.admin_users to authenticated;
grant select on public.books to anon, authenticated;
grant insert, update, delete on public.books to authenticated;

-- Admin tablosu herkese listelenmez. Her oturum sadece kendi yetki kaydını okuyabilir.
drop policy if exists admin_can_view_self on public.admin_users;
create policy admin_can_view_self on public.admin_users for select to authenticated
using (user_id = (select auth.uid()));

-- Yönetici listesiyle RLS'yi doğrudan ilişkilendirmek iç içe kontrol olmadan güvenlidir:
-- books politikasında alt sorgu admin_users üzerinde authenticated SELECT RLS'ini kullanır.
drop policy if exists public_read_books on public.books;
create policy public_read_books on public.books for select to anon, authenticated using (true);
drop policy if exists admins_insert_books on public.books;
create policy admins_insert_books on public.books for insert to authenticated
with check (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists admins_update_books on public.books;
create policy admins_update_books on public.books for update to authenticated
using (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())))
with check (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists admins_delete_books on public.books;
create policy admins_delete_books on public.books for delete to authenticated
using (exists(select 1 from public.admin_users a where a.user_id = (select auth.uid())));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('kitap-kapaklari','kitap-kapaklari',true,1048576,array['image/jpeg'])
on conflict (id) do update set public=true,file_size_limit=1048576,allowed_mime_types=array['image/jpeg'];

-- Public bucket dosyalarının okunması herkese açıktır; yükleme sadece yöneticilerindir.
drop policy if exists admin_insert_covers on storage.objects;
create policy admin_insert_covers on storage.objects for insert to authenticated
with check(bucket_id='kitap-kapaklari' and exists(
  select 1 from public.admin_users a where a.user_id=(select auth.uid())
));

-- Yönetici kurulumu: Supabase Dashboard > Authentication > Users > kullanıcı UUID'sini alın,
-- aşağıdaki satırı UUID'nizle değiştirerek SQL Editor'de ayrıca çalıştırın:
-- insert into public.admin_users(user_id) values ('BURAYA_AUTH_KULLANICI_UUID');
