-- 키라키라 회원 프로필(닉네임·아이콘) 저장용 설정
-- Supabase 대시보드 > SQL Editor 에서 직접 실행하세요. (한 번만 실행, 다시 실행해도 안전)
-- 주의: 비밀 키가 없으며, 기존 후기를 지우거나 고치지 않습니다. 중간에 오류가 나면 모두 없던 일이 됩니다.
begin;

-- 1) 프로필 표: 한 사람에 한 줄. 탈퇴하면 함께 지워집니다.
create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  nick text,
  icon text,
  updated_at timestamptz not null default now(),
  constraint profiles_nick_len check (nick is null or (char_length(nick) between 1 and 16 and nick = btrim(nick))),
  constraint profiles_nick_plain check (nick is null or nick !~ '[[:cntrl:]\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]'),
  constraint profiles_nick_reserved check (nick is null or regexp_replace(lower(nick), '[[:space:][:punct:]]', '', 'g') !~ '(운영자|관리자|키라키라|kirakira|^admin|admin$)'),
  constraint profiles_icon_name check (icon is null or icon ~ '^[a-z0-9-]{1,20}$')
);

-- 2) 본인 프로필만 읽고 쓸 수 있게 (로그인하지 않은 사람은 표에 접근할 수 없음)
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 3) 저장 기능: 프로필을 저장하고, 내가 쓴 후기의 닉네임도 같은 이름으로 맞춥니다.
--    (security invoker 라서 위의 "본인 것만" 규칙이 그대로 적용됩니다)
create or replace function public.save_my_profile(p_nick text, p_icon text) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_nick text := nullif(btrim(p_nick), '');
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '28000'; end if;
  insert into public.profiles (user_id, nick, icon, updated_at)
  values (auth.uid(), v_nick, nullif(p_icon, ''), now())
  on conflict (user_id) do update set nick = excluded.nick, icon = excluded.icon, updated_at = now();
  update public.reviews set nick = v_nick where user_id = auth.uid() and nick is distinct from v_nick;
end;
$$;
revoke all on function public.save_my_profile(text, text) from public, anon;
grant execute on function public.save_my_profile(text, text) to authenticated;

-- 4) 공개용 후기 뷰에 아이콘 이름만 추가 (user_id 는 계속 보이지 않음)
create or replace view public.reviews_public as
select
  r.item_key, r.rating, r.fit, r.size, r.store, r.month, r.nick, r.body, r.yen, r.receipt,
  r.photos, r.paid_won, r.save_won, r.kr_at, r.created_at,
  left(encode(sha256(convert_to(r.user_id::text, 'UTF8')), 'hex'), 16) as author_key,
  p.icon
from public.reviews r
left join public.profiles p on p.user_id = r.user_id;
grant select on public.reviews_public to anon, authenticated;

commit;

-- 5) Supabase API 가 새 표를 바로 알아보게 갱신
notify pgrst, 'reload schema';
