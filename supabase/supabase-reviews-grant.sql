-- JP 후기 권한 보완 (한 번만 실행)
-- 로그인하지 않은 방문자도 후기를 볼 수 있게 하고,
-- 로그인한 사람은 자기 후기를 쓰고 고치고 지울 수 있게 합니다.
-- (누가 무엇을 할 수 있는지는 이미 만들어 둔 RLS 정책이 그대로 지킵니다)
grant usage on schema public to anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant select on public.admins to authenticated;
