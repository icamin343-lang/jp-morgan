-- 키라키라 관심 상품·쇼핑 리스트 기기 연동용 설정
-- Supabase 대시보드 > SQL Editor 에서 직접 실행하세요. (한 번만 실행, 다시 실행해도 안전)
-- 주의: 비밀 키가 없으며, 기존 후기·프로필을 건드리지 않습니다. 중간에 오류가 나면 모두 없던 일이 됩니다.
begin;

-- 한 사람에 한 줄. 탈퇴하면 함께 지워집니다.
create table if not exists public.user_lists (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  fav jsonb not null default '[]'::jsonb,   -- 관심 상품: [{c:상품, j·y·k:저장한 날의 가격, t:저장한 날}]
  cart jsonb not null default '[]'::jsonb,  -- 쇼핑 리스트: [상품, …]
  rev integer not null default 1,           -- 두 기기가 동시에 저장할 때 서로 덮어쓰지 않게 하는 번호
  updated_at timestamptz not null default now(),
  constraint user_lists_fav_ok check (jsonb_typeof(fav) = 'array' and octet_length(fav::text) <= 100000),
  constraint user_lists_cart_ok check (jsonb_typeof(cart) = 'array' and octet_length(cart::text) <= 50000)
);

-- 본인 목록만 읽고 쓸 수 있게 (로그인하지 않은 사람은 접근할 수 없음)
alter table public.user_lists enable row level security;
revoke all on public.user_lists from anon, authenticated;
grant select, insert, update on public.user_lists to authenticated;

drop policy if exists "lists read own" on public.user_lists;
create policy "lists read own" on public.user_lists for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "lists insert own" on public.user_lists;
create policy "lists insert own" on public.user_lists for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "lists update own" on public.user_lists;
create policy "lists update own" on public.user_lists for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

commit;

-- Supabase API 가 새 표를 바로 알아보게 갱신
notify pgrst, 'reload schema';
