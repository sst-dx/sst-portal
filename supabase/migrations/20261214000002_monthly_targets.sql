-- 段階2：月ごとの売上目標と、見込み金額の手入力（上書き）を持つテーブル
-- month は 'YYYY-MM'（例：2026-12）。1か月に1行。
create table if not exists public.monthly_targets (
  month             text primary key check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  target_amount     bigint,          -- 売上目標（円）。後で Issei さんが入れる
  forecast_override bigint,          -- 見込み金額の手入力。空なら見積金額から自動集計
  updated_at        timestamptz not null default now(),
  updated_by        text
);

-- 既存のテーブルと同じ方針：ログインした社員は読み書きできる
alter table public.monthly_targets enable row level security;
drop policy if exists monthly_targets_auth_all on public.monthly_targets;
create policy monthly_targets_auth_all on public.monthly_targets
  for all to authenticated using (true) with check (true);
grant select, insert, update, delete on public.monthly_targets to authenticated;
