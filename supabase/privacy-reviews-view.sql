-- 키라키라 후기 개인정보 보호용 공개 뷰(reviews_public) 설정
-- Supabase 대시보드 > SQL Editor 에서 직접 실행하세요. (한 번만 실행, 재실행해도 안전)
-- 주의: 이 파일에는 비밀 키가 없으며, 기존 후기 데이터를 지우거나 수정하지 않습니다.

-- 1) 공개용 뷰 생성: 화면·득템왕 순위에 필요한 항목만 노출하고 user_id 대신 짧은 해시(author_key) 사용
--    (뷰는 기본 owner 권한으로 동작해 reviews 원본 테이블을 잠근 뒤에도 공개 항목만 안전하게 조회할 수 있습니다.)
create or replace view public.reviews_public as
select
  item_key,
  rating,
  fit,
  size,
  store,
  month,
  nick,
  body,
  yen,
  receipt,
  photos,
  paid_won,
  save_won,
  kr_at,
  created_at,
  left(encode(sha256(convert_to(user_id::text, 'UTF8')), 'hex'), 16) as author_key
from public.reviews;

-- 2) 공개 뷰 조회 권한 부여 (비로그인·로그인 모두 공개 뷰만 전체 조회)
grant usage on schema public to anon, authenticated;
grant select on public.reviews_public to anon, authenticated;

-- 3) 원본 reviews 테이블 전체 공개 조회 차단
--    - 비로그인(anon): reviews 테이블 SELECT 권한 자체를 회수
--    - 로그인(authenticated): 기존 전체 읽기 정책을 지우고 '본인 글만 읽기'로 제한
--      (PostgreSQL에서 본인 후기 수정(upsert)·삭제(delete)가 정상 동작하려면 본인 행에 한한 SELECT 정책이 필요합니다.
--       다른 사람의 행이나 user_id는 절대 조회할 수 없습니다.)
revoke select on public.reviews from anon;

drop policy if exists "reviews read" on public.reviews;
drop policy if exists "reviews read own" on public.reviews;
create policy "reviews read own" on public.reviews
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- 4) Supabase API(PostgREST) 스키마 캐시 즉시 갱신
notify pgrst, 'reload schema';
