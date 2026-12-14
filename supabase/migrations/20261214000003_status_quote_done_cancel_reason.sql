-- 段階3：キャンセル理由の列を追加し、「見積作成中」を廃止
-- 1) キャンセル理由（既存の行は空のまま）
alter table public.projects
  add column if not exists cancel_reason text;
comment on column public.projects.cancel_reason is 'キャンセル理由';

-- 2) 「見積作成中」の13件を「対応中」に戻し、経過ログに1件ずつ残す
--    （projects のトリガーは INSERT のときだけ動くので、LINE通知は飛ばない）
with t as (
  update public.projects
     set status = '対応中'
   where status = '見積作成中'
  returning id
)
insert into public.project_logs (project_id, actor, action, detail)
select id, 'システム（一括変更）', 'ステータス変更（一括）',
       '見積作成中 → 対応中（「見積作成中」の廃止のため）'
  from t;
