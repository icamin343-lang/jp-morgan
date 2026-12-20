-- 키라키라 기존 후기 닉네임 점검용 SQL (읽기 전용 · 데이터를 바꾸지 않습니다)
-- Supabase 대시보드 > SQL Editor 에서 직접 실행해 실명이 들어간 후기가 있는지 확인하세요.

-- 1) 닉네임이 비어 있지 않은 후기 개수 확인
select
  count(*) as total_reviews,
  count(*) filter (where nullif(btrim(nick), '') is not null) as non_empty_nick_reviews
from public.reviews;

-- 2) 비어 있지 않은 닉네임 목록 확인 (중복 묶음, 최근 작성순)
select
  btrim(nick) as nick,
  count(*) as review_count,
  max(created_at) as last_created_at
from public.reviews
where nullif(btrim(nick), '') is not null
group by btrim(nick)
order by last_created_at desc;
