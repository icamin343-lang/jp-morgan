-- 키라키라 「현지 소식」(매장에서 봤어요 · 물어보기 · 답글 · 신고) 저장용 설정
-- Supabase 대시보드 > SQL Editor 에서 직접 실행하세요. (한 번만 실행, 다시 실행해도 안전)
-- 주의: 비밀 키가 없으며, 기존 후기·프로필·목록을 건드리지 않습니다. 중간에 오류가 나면 모두 없던 일이 됩니다.
begin;

-- 1) 글 표. 탈퇴하면 쓴 글이 함께 지워지고, 질문을 지우면 답글도 함께 지워집니다.
create table if not exists public.local_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_key text not null check (char_length(item_key) between 3 and 160),
  kind text not null check (kind in ('seen', 'ask', 'reply')),
  parent uuid references public.local_notes(id) on delete cascade,
  store text check (store is null or char_length(store) between 1 and 60),
  seen_on date,
  stock text check (stock is null or stock in ('yes', 'no')),
  yen integer check (yen is null or yen between 100 and 5000000),
  sizes text check (sizes is null or char_length(sizes) between 1 and 40),
  body text check (body is null or char_length(body) between 1 and 300),
  hidden boolean not null default false,      -- 신고가 쌓이거나 운영자가 가린 글
  kept boolean not null default false,        -- 운영자가 확인하고 그대로 두기로 한 글(신고로 다시 가려지지 않음)
  flag_count integer not null default 0,
  created_at timestamptz not null default now(),
  constraint local_notes_shape check (
    (kind = 'seen' and parent is null and store is not null and stock is not null)
    or (kind = 'ask' and parent is null and body is not null)
    or (kind = 'reply' and parent is not null and body is not null))
);
create index if not exists idx_local_notes_item on public.local_notes (item_key, created_at desc);
create index if not exists idx_local_notes_user on public.local_notes (user_id, created_at desc);
create index if not exists idx_local_notes_parent on public.local_notes (parent);

-- 2) 신고 표. 한 사람이 한 글을 한 번만 신고할 수 있습니다.
create table if not exists public.local_note_flags (
  note_id uuid not null references public.local_notes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('ad', 'abuse', 'privacy', 'wrong')),
  created_at timestamptz not null default now(),
  primary key (note_id, user_id)
);
create index if not exists idx_local_note_flags_user on public.local_note_flags (user_id);

-- 3) 권한: 표에는 본인 글(운영자는 모든 글)만 보이고, 새 글은 아래 저장 기능으로만 씁니다.
alter table public.local_notes enable row level security;
alter table public.local_note_flags enable row level security;
revoke all on public.local_notes from anon, authenticated;
revoke all on public.local_note_flags from anon, authenticated;
grant select, delete on public.local_notes to authenticated;
grant update (hidden, kept) on public.local_notes to authenticated;

drop policy if exists "notes read own or admin" on public.local_notes;
create policy "notes read own or admin" on public.local_notes for select to authenticated
  using ((select auth.uid()) = user_id or exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
drop policy if exists "notes delete own or admin" on public.local_notes;
create policy "notes delete own or admin" on public.local_notes for delete to authenticated
  using ((select auth.uid()) = user_id or exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
drop policy if exists "notes update admin" on public.local_notes;
create policy "notes update admin" on public.local_notes for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

-- 4) 글 저장: 너무 빠르게 쓰기, 하루 20개 초과, 링크·연락처를 막습니다.
create or replace function public.post_local_note(
  p_item text, p_kind text, p_parent uuid default null, p_store text default null, p_seen_on date default null,
  p_stock text default null, p_yen integer default null, p_sizes text default null, p_body text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_text text := concat_ws(' ', p_store, p_sizes, p_body);
  v_item text := p_item;
  v_id uuid;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));
  if exists (select 1 from public.local_notes n where n.user_id = v_uid and n.created_at > now() - interval '15 seconds') then
    raise exception 'TOO_FAST' using errcode = 'P0001';
  end if;
  if (select count(*) from public.local_notes n where n.user_id = v_uid and n.created_at > now() - interval '1 day') >= 20 then
    raise exception 'DAY_LIMIT' using errcode = 'P0001';
  end if;
  if v_text ~* '(https?:|www\.|[a-z0-9-]+\.(com|net|org|co|kr|jp|me|shop|io|ly|gg)\y|오픈\s*(채팅|카톡|톡)|텔레그램|카톡\s*(아이디|주세요|문의)|01[016789][-. ]?[0-9]{3,4}[-. ]?[0-9]{4})' then
    raise exception 'NO_CONTACT' using errcode = 'P0001';
  end if;
  if p_kind = 'reply' then
    select n.item_key into v_item from public.local_notes n where n.id = p_parent and n.kind in ('seen', 'ask') and not n.hidden;
    if v_item is null then raise exception 'NO_PARENT' using errcode = 'P0001'; end if;
  end if;
  if p_seen_on is not null and (p_seen_on > (now() at time zone 'Asia/Seoul')::date or p_seen_on < (now() at time zone 'Asia/Seoul')::date - 60) then
    raise exception 'BAD_DATE' using errcode = 'P0001';
  end if;
  insert into public.local_notes (user_id, item_key, kind, parent, store, seen_on, stock, yen, sizes, body)
  values (v_uid, v_item, p_kind,
    case when p_kind = 'reply' then p_parent end,
    case when p_kind = 'seen' then nullif(btrim(p_store), '') end,
    case when p_kind = 'seen' then coalesce(p_seen_on, (now() at time zone 'Asia/Seoul')::date) end,
    case when p_kind = 'seen' then p_stock end,
    case when p_kind = 'seen' then p_yen end,
    case when p_kind = 'seen' then nullif(btrim(p_sizes), '') end,
    nullif(btrim(p_body), ''))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.post_local_note(text, text, uuid, text, date, text, integer, text, text) from public, anon;
grant execute on function public.post_local_note(text, text, uuid, text, date, text, integer, text, text) to authenticated;

-- 5) 신고: 서로 다른 세 사람이 신고하면 운영자가 확인할 때까지 가립니다.
create or replace function public.flag_local_note(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN' using errcode = '28000'; end if;
  if not exists (select 1 from public.local_notes n where n.id = p_id and n.user_id <> v_uid) then
    raise exception 'NO_NOTE' using errcode = 'P0001';
  end if;
  insert into public.local_note_flags (note_id, user_id, reason) values (p_id, v_uid, p_reason) on conflict do nothing;
  update public.local_notes n
     set flag_count = c.cnt, hidden = n.hidden or (c.cnt >= 3 and not n.kept)
    from (select count(*)::integer as cnt from public.local_note_flags f where f.note_id = p_id) c
   where n.id = p_id;
end;
$$;
revoke all on function public.flag_local_note(uuid, text) from public, anon;
grant execute on function public.flag_local_note(uuid, text) to authenticated;

-- 6) 누구나 보는 화면용 뷰: 가린 글은 빼고, user_id 대신 짧은 해시만 보여 줍니다.
--    이름은 회원이 직접 정한 닉네임만 나갑니다(카카오 이름·사진은 담지 않음). is_op 는 운영자 글 표시용입니다.
create or replace view public.local_notes_public as
select
  n.id, n.item_key, n.kind, n.parent, n.store, n.seen_on, n.stock, n.yen, n.sizes, n.body, n.created_at,
  p.nick, p.icon,
  left(encode(sha256(convert_to(n.user_id::text, 'UTF8')), 'hex'), 16) as author_key,
  exists (select 1 from public.reviews r where r.user_id = n.user_id and r.item_key = n.item_key) as reviewed,
  exists (select 1 from public.admins a where a.user_id = n.user_id) as is_op
from public.local_notes n
left join public.profiles p on p.user_id = n.user_id
left join public.local_notes q on q.id = n.parent
where not n.hidden and (n.parent is null or not q.hidden);
revoke all on public.local_notes_public from anon, authenticated;
grant select on public.local_notes_public to anon, authenticated;

commit;

-- 7) Supabase API 가 새 표를 바로 알아보게 갱신
notify pgrst, 'reload schema';
