-- 初詣の同期。既存の accounts / devices と link_device を利用する。
-- このスクリプトは一度だけ、全体を単一のトランザクションで適用する。
create schema if not exists antipode_private;
grant usage on schema antipode_private to authenticated;

create table antipode_private.ema_records (
  account_id uuid not null references public.accounts(id) on delete cascade,
  preview boolean not null,
  year integer not null check (year between 2000 and 9999),
  place_id text not null check (place_id in (
    'hokkaido','takekoma','narita','meiji','senso','kawasaki','atsuta','ise',
    'fushimi','sumiyoshi','izumo','itsukushima','dazaifu','naminoue')),
  day integer not null check (day between 1 and 15),
  animal text not null check (animal in ('tanuki','shimaenaga','momonga','yamane','usagi','yanbaru','iriomote')),
  primary key (account_id, preview, year, place_id),
  check (not preview or (year = 2027 and day = 1))
);
alter table antipode_private.ema_records enable row level security;
revoke all on antipode_private.ema_records from public, anon, authenticated;
-- RLS は既定の拒否。直接の読み書きは許可せず、所有者を照合する同期関数だけを使う。

-- devices と accounts はクライアントから直接読めない。認証中の端末から所有者を確定し、
-- 送信直前にアカウントが切り替わった場合は、旧画面からの書き込みも読み出しも拒否する。
create function antipode_private.sync_ema(p_user_id text, p_preview boolean, p_entries jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  acc uuid;
  result jsonb;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select d.account_id into acc
    from public.devices d join public.accounts a on d.account_id = a.id
    where d.auth_uid = auth.uid() and a.user_id = p_user_id for share of d;
  if acc is null then raise exception 'account changed' using errcode = '42501'; end if;
  if p_preview is null or jsonb_typeof(p_entries) is distinct from 'array'
    or jsonb_array_length(p_entries) > 512 then raise exception 'bad ema request'; end if;

  -- 端末間の重複は早い日付を動物と一緒に残す。同日なら先に保存されたものを維持。
  insert into antipode_private.ema_records as e (account_id,preview,year,place_id,day,animal)
    select distinct on (r.year,r.id) acc,p_preview,r.year,r.id,r.day,r.animal
      from jsonb_to_recordset(p_entries) as r(id text,year integer,day integer,animal text)
      where r.year between 2000 and greatest(2027,extract(year from now()+interval '1 day')::int)
      order by r.year,r.id,r.day
    on conflict (account_id,preview,year,place_id) do update
      set day=excluded.day,animal=excluded.animal where excluded.day < e.day;

  select coalesce(jsonb_agg(jsonb_build_object('id',place_id,'year',year,'day',day,'animal',animal)
    order by year desc,day desc,place_id),'[]'::jsonb) into result
    from antipode_private.ema_records where account_id=acc and preview=p_preview;
  return result;
end $$;
revoke all on function antipode_private.sync_ema(text,boolean,jsonb) from public, anon;
grant execute on function antipode_private.sync_ema(text,boolean,jsonb) to authenticated;

create function public.sync_ema(p_user_id text, p_preview boolean, p_entries jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
  select antipode_private.sync_ema(p_user_id,p_preview,p_entries)
$$;
revoke all on function public.sync_ema(text,boolean,jsonb) from public, anon;
grant execute on function public.sync_ema(text,boolean,jsonb) to authenticated;

-- link_device が認証を済ませて端末の所属を変更したとき、元のアカウントの削除より先にコピー。
-- 元のアカウントを使い続ける別端末の絵馬は残す。
create function antipode_private.merge_ema_on_link() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  insert into antipode_private.ema_records as e (account_id,preview,year,place_id,day,animal)
    select new.account_id,preview,year,place_id,day,animal
      from antipode_private.ema_records where account_id=old.account_id
      order by preview,year,place_id
    on conflict (account_id,preview,year,place_id) do update
      set day=excluded.day,animal=excluded.animal where excluded.day < e.day;
  return new;
end $$;
revoke all on function antipode_private.merge_ema_on_link() from public, anon, authenticated;
create trigger merge_ema_on_link after update of account_id on public.devices
  for each row when (old.account_id is distinct from new.account_id)
  execute function antipode_private.merge_ema_on_link();

-- 絵馬だけの利用者も未使用アカウントの整理対象から除く。既存関数のほかの条件は維持。
do $$
declare
  src text := pg_get_functiondef('public.cleanup_unused_accounts(integer)'::regprocedure);
  marker text := 'and not exists (select 1 from public.stamps s where s.account_id = a.id)';
begin
  if position(marker in src) = 0 then raise exception 'review cleanup_unused_accounts before applying'; end if;
  execute replace(src, marker, marker || E'\n    and not exists (select 1 from antipode_private.ema_records e where e.account_id = a.id)');
end $$;
