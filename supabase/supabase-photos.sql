-- JP 상품 사진 저장 표 (한 번만 실행)
create table public.product_photos (
  item_key text primary key,
  img text,
  url text,
  shop text,
  price int,
  source text default 'yahoo',
  checked_at timestamptz default now()
);
alter table public.product_photos enable row level security;
-- 누구나 읽기만 가능 (쓰기는 Edge Function만)
create policy "product photos read" on public.product_photos for select using (true);
