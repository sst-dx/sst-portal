-- 2026-12-21 石川さん要望：案件を更新したとき、社内LINEに知らせるかどうかを選べるようにする
-- ポータル（portal_v12.html）は「知らせない」を選んだ更新のリクエストに x-sst-notify: off を付ける。
-- その更新では trg_notify_project_edit を動かさない。印がない更新（スマホ版・他の画面・SQL）は今までどおり送る。
-- 通知の本文・送り先（notify_project_edit / Edge Function notify-project-edit）は変えない。

create or replace function public.sst_edit_notify_wanted()
returns boolean
language plpgsql
stable
set search_path = public
as $$
declare
  h text;
begin
  h := current_setting('request.headers', true);
  if h is null or h = '' then
    return true;
  end if;
  return coalesce(h::json->>'x-sst-notify', '') <> 'off';
exception when others then
  return true; -- 読めないときは今までどおり送る（保存は止めない）
end;
$$;

drop trigger if exists trg_notify_project_edit on public.projects;
create trigger trg_notify_project_edit
  after update on public.projects
  referencing old table as old_rows new table as new_rows
  for each statement
  when (public.sst_edit_notify_wanted())
  execute function public.notify_project_edit();

-- 通知の中身に担当営業（hq_staff）を入れる（2026-12-21 isseiさん決定：「担当：○○」を通知に出す）
-- 関数の他の部分（送り先・キーなど）は今のまま残し、項目を1つ足すだけにする
do $$
declare
  def text;
  nd text;
begin
  select pg_get_functiondef('public.notify_project_edit()'::regprocedure) into def;
  if position('''hq_staff'', n.hq_staff' in def) > 0 then
    return; -- 適用済み
  end if;
  nd := replace(def, '''customer_name'', n.customer_name, ''changes''', '''customer_name'', n.customer_name, ''hq_staff'', n.hq_staff, ''changes''');
  if nd = def then
    raise exception 'notify_project_edit の形が想定と違うため止めました';
  end if;
  execute nd;
end;
$$;
