-- JP 서울 프로젝트용 설정 (한 번만 실행)

-- 1) 후기 표
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_key text not null,
  rating int check (rating between 1 and 5),
  fit text check (fit in ('small','true','big','')),
  size text, store text, month text, nick text, body text,
  yen int check (yen >= 0),
  receipt boolean default false,
  photos jsonb default '[]'::jsonb,
  paid_won int, save_won int, kr_at int,
  created_at timestamptz default now(),
  unique (user_id, item_key)
);

-- 2) 관리자 목록
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

alter table public.reviews enable row level security;
alter table public.admins enable row level security;

create policy "admins read self" on public.admins for select to authenticated using (user_id = auth.uid());
create policy "reviews read" on public.reviews for select using (true);
create policy "reviews insert own" on public.reviews for insert to authenticated with check (auth.uid() = user_id);
create policy "reviews update own" on public.reviews for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create index if not exists idx_reviews_created_at on public.reviews (created_at desc);
create policy "reviews delete own or admin" on public.reviews for delete to authenticated
  using (auth.uid() = user_id or exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- 3) 후기 사진 저장소 (본인 폴더에만 올리기)
insert into storage.buckets (id, name, public) values ('review-photos', 'review-photos', true);
create policy "photos read" on storage.objects for select using (bucket_id = 'review-photos');
create policy "photos upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 4) 회원 탈퇴 (본인 계정과 후기를 지움)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from public.reviews where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
