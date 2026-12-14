-- 段階1：案件に「納品予定日」と「住所」を追加
-- 既存の行には空（NULL）が入るだけで、データは変わらない。
-- RLS は既存の projects_auth_all（ログインした社員は全列を読み書き可）がそのまま効く。
alter table public.projects
  add column if not exists delivery_date date,
  add column if not exists address text;

comment on column public.projects.delivery_date is '納品予定日';
comment on column public.projects.address is '住所（現場・納品先）';
