-- =====================================================================
-- Antipode：名前もメールも持たないアカウント（匿名ログイン＋あいことば）
-- Supabase の「SQL Editor」に全部貼りつけて、Run を押してください。
-- 何回実行しても大丈夫なように書いてあります。
-- 個人情報（名前・メール・位置）は、どの表にも保存しません。
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- 表 ----------
-- ユーザーID（K7Q2-M9XD のような形）。あいことばは「まぜた形（ハッシュ）」だけを持つ
create table if not exists public.accounts (
  id            uuid primary key default gen_random_uuid(),
  user_id       text not null unique,
  animal        text,
  secret_hash   text,
  failed_tries  int  not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now()
);

-- 端末（匿名ログインの1台）と、ユーザーIDの結びつき。1つのユーザーIDに何台でもつながる
create table if not exists public.devices (
  auth_uid    uuid primary key references auth.users(id) on delete cascade,
  account_id  uuid not null references public.accounts(id) on delete cascade,
  last_seen   timestamptz not null default now()
);

-- 日ごとの記録（カレンダーの数字）
create table if not exists public.day_records (
  account_id  uuid not null references public.accounts(id) on delete cascade,
  day         date not null,
  times       int  not null default 0,          -- 向き合えた回数
  countries   text[] not null default '{}',     -- つながった国（国コード）
  coffee      jsonb not null default '{}',      -- コーヒールームの時間（モードごと、ミリ秒）
  primary key (account_id, day)
);

-- 会った人（相手のユーザーID）。同じ日に同じ人は1行
create table if not exists public.meetings (
  account_id  uuid not null references public.accounts(id) on delete cascade,
  day         date not null,
  other_id    text not null,
  hugged      boolean not null default false,
  primary key (account_id, day, other_id)
);

-- スタンプ帳（向いた場所）
create table if not exists public.stamps (
  account_id  uuid not null references public.accounts(id) on delete cascade,
  place_id    text not null,
  first_day   date not null,
  primary key (account_id, place_id)
);

-- ---------- 鍵（RLS）：自分の記録だけ読める。書きこみは下の関数からだけ ----------
alter table public.accounts    enable row level security;
alter table public.devices     enable row level security;
alter table public.day_records enable row level security;
alter table public.meetings    enable row level security;
alter table public.stamps      enable row level security;

-- いまログインしている端末のアカウント
create or replace function public.my_account() returns uuid
language sql stable security definer set search_path = public as $$
  select account_id from public.devices where auth_uid = auth.uid()
$$;

drop policy if exists "own records" on public.day_records;
create policy "own records" on public.day_records for select to authenticated using (account_id = public.my_account());
drop policy if exists "own meetings" on public.meetings;
create policy "own meetings" on public.meetings for select to authenticated using (account_id = public.my_account());
drop policy if exists "own stamps" on public.stamps;
create policy "own stamps" on public.stamps for select to authenticated using (account_id = public.my_account());
-- accounts と devices は、アプリから直接は読めない（あいことばのハッシュを見せないため）。下の関数で必要なものだけ返す

-- 書きこみは関数だけにする
revoke insert, update, delete on public.accounts, public.devices, public.day_records, public.meetings, public.stamps from anon, authenticated;
revoke select on public.accounts, public.devices from anon, authenticated;

-- ---------- 関数 ----------
-- この端末のユーザーIDを返す。まだなければ作る
create or replace function public.ensure_account() returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  acc  public.accounts;
  uid  text;
  abc  text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   -- まぎらわしい 0 O 1 I L は使わない
  made boolean := false;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  -- ログインが消されている（アカウントを消した）ときは、アプリに知らせて、まっさらからやり直してもらう
  if not exists (select 1 from auth.users where id = auth.uid()) then raise exception 'user gone'; end if;
  select a.* into acc from public.accounts a join public.devices d on d.account_id = a.id where d.auth_uid = auth.uid();
  if not found then
    loop
      uid := '';
      for i in 1..8 loop
        uid := uid || substr(abc, 1 + (get_byte(gen_random_bytes(1), 0) % length(abc)), 1);
        if i = 4 then uid := uid || '-'; end if;
      end loop;
      begin
        insert into public.accounts (user_id) values (uid) returning * into acc;
        exit;
      exception when unique_violation then null;   -- 同じIDができたら、作り直す
      end;
    end loop;
    insert into public.devices (auth_uid, account_id) values (auth.uid(), acc.id);
    made := true;
  else
    update public.devices set last_seen = now() where auth_uid = auth.uid();
  end if;
  return json_build_object('user_id', acc.user_id, 'animal', acc.animal, 'has_secret', acc.secret_hash is not null, 'created', made);
end $$;

-- あいことばを決める（まだ無いときだけ）。保存するのはハッシュだけ
create or replace function public.set_secret(p text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if length(coalesce(p, '')) < 12 then raise exception 'too short'; end if;
  update public.accounts set secret_hash = crypt(p, gen_salt('bf', 10))
   where id = public.my_account() and secret_hash is null;
  return found;
end $$;

-- 動物をおぼえる
create or replace function public.set_animal(a text) returns void
language sql security definer set search_path = public as $$
  update public.accounts set animal = left(a, 20) where id = public.my_account();
$$;

-- ユーザーIDとあいことばで、この端末をそのアカウントにつなぐ。
-- この端末にあった記録は、つなぐ先へ足し合わせる。5回まちがえると10分お休み
create or replace function public.link_device(u text, p text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  target public.accounts;
  old    uuid := public.my_account();
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into target from public.accounts where user_id = upper(trim(u)) for update;
  if not found or target.secret_hash is null then return json_build_object('ok', false, 'reason', 'wrong'); end if;
  if target.locked_until is not null and target.locked_until > now() then
    return json_build_object('ok', false, 'reason', 'locked', 'until', target.locked_until);
  end if;
  if crypt(p, target.secret_hash) <> target.secret_hash then
    update public.accounts set failed_tries = case when failed_tries + 1 >= 5 then 0 else failed_tries + 1 end,
      locked_until = case when failed_tries + 1 >= 5 then now() + interval '10 minutes' else locked_until end
     where id = target.id;
    return json_build_object('ok', false, 'reason', 'wrong');
  end if;
  update public.accounts set failed_tries = 0, locked_until = null where id = target.id;
  if old is not null and old <> target.id then
    -- この端末の記録を、つなぐ先に足し合わせる
    insert into public.day_records (account_id, day, times, countries, coffee)
      select target.id, day, times, countries, coffee from public.day_records where account_id = old
    on conflict (account_id, day) do update set
      times = day_records.times + excluded.times,
      countries = array(select distinct unnest(day_records.countries || excluded.countries)),
      coffee = (select coalesce(jsonb_object_agg(k, v), '{}') from (
        select k, sum(v::bigint) as v from (
          select key k, value v from jsonb_each_text(day_records.coffee)
          union all select key, value from jsonb_each_text(excluded.coffee)) s group by k) t);
    insert into public.meetings (account_id, day, other_id, hugged)
      select target.id, day, other_id, hugged from public.meetings where account_id = old
    on conflict (account_id, day, other_id) do update set hugged = meetings.hugged or excluded.hugged;
    insert into public.stamps (account_id, place_id, first_day)
      select target.id, place_id, first_day from public.stamps where account_id = old
    on conflict (account_id, place_id) do update set first_day = least(stamps.first_day, excluded.first_day);
    update public.devices set account_id = target.id, last_seen = now() where auth_uid = auth.uid();
    -- ほかに端末がつながっていない古いアカウントは消す
    delete from public.accounts a where a.id = old and not exists (select 1 from public.devices d where d.account_id = old);
  elsif old is null then
    insert into public.devices (auth_uid, account_id) values (auth.uid(), target.id);
  end if;
  return json_build_object('ok', true, 'user_id', target.user_id, 'animal', target.animal);
end $$;

-- 向き合えた（同じ相手は、その日1行。回数は毎回ふえる）
create or replace function public.add_face(d date, other text, country text) returns void
language plpgsql security definer set search_path = public as $$
declare acc uuid := public.my_account();
begin
  if acc is null then raise exception 'no account'; end if;
  insert into public.day_records (account_id, day, times, countries)
    values (acc, d, 1, case when country is null then '{}' else array[left(country, 2)] end)
  on conflict (account_id, day) do update set
    times = day_records.times + 1,
    countries = case when country is null or left(country, 2) = any(day_records.countries) then day_records.countries
                     else day_records.countries || left(country, 2) end;
  insert into public.meetings (account_id, day, other_id) values (acc, d, left(other, 20))
  on conflict do nothing;
end $$;

-- ハグできた
create or replace function public.add_hug(d date, other text) returns void
language plpgsql security definer set search_path = public as $$
declare acc uuid := public.my_account();
begin
  if acc is null then raise exception 'no account'; end if;
  insert into public.meetings (account_id, day, other_id, hugged) values (acc, d, left(other, 20), true)
  on conflict (account_id, day, other_id) do update set hugged = true;
end $$;

-- コーヒールームにいた時間（モードごとに足す）
create or replace function public.add_coffee(d date, mode text, ms int) returns void
language plpgsql security definer set search_path = public as $$
declare acc uuid := public.my_account();
begin
  if acc is null then raise exception 'no account'; end if;
  if ms <= 0 or ms > 3600000 or mode not in ('work','break','meal','nap','gaze','read') then return; end if;
  insert into public.day_records (account_id, day, coffee) values (acc, d, jsonb_build_object(mode, ms))
  on conflict (account_id, day) do update set
    coffee = day_records.coffee || jsonb_build_object(mode, coalesce((day_records.coffee->>mode)::bigint, 0) + ms);
end $$;

-- スタンプ
create or replace function public.add_stamp(place text, d date) returns void
language plpgsql security definer set search_path = public as $$
declare acc uuid := public.my_account();
begin
  if acc is null then raise exception 'no account'; end if;
  insert into public.stamps (account_id, place_id, first_day) values (acc, left(place, 60), d)
  on conflict do nothing;
end $$;

-- これまでスマホの中にだけあった記録を、まとめて引っ越す（最初の1回だけ使う）
create or replace function public.import_local(days jsonb, stamps jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare acc uuid := public.my_account(); k text; v jsonb; o text;
begin
  if acc is null then raise exception 'no account'; end if;
  for k, v in select * from jsonb_each(coalesce(days, '{}')) loop
    insert into public.day_records (account_id, day, times, countries, coffee)
      values (acc, k::date, coalesce((v->>'times')::int, 0),
              array(select left(jsonb_array_elements_text(coalesce(v->'countries', '[]')), 2)),
              coalesce(v->'coffeeModes', '{}'))
    on conflict (account_id, day) do nothing;
    for o in select jsonb_array_elements_text(coalesce(v->'faced', '[]')) loop
      insert into public.meetings (account_id, day, other_id) values (acc, k::date, left(o, 20)) on conflict do nothing;
    end loop;
    for o in select jsonb_array_elements_text(coalesce(v->'hugged', '[]')) loop
      insert into public.meetings (account_id, day, other_id, hugged) values (acc, k::date, left(o, 20), true)
      on conflict (account_id, day, other_id) do update set hugged = true;
    end loop;
  end loop;
  for k, v in select * from jsonb_each(coalesce(stamps, '{}')) loop
    insert into public.stamps (account_id, place_id, first_day) values (acc, left(k, 60), (v #>> '{}')::date)
    on conflict do nothing;
  end loop;
end $$;

-- アカウントを消す：ユーザーIDと記録をすべて消し、つながっていた端末のログインも消す。元には戻せない
create or replace function public.delete_my_account() returns boolean
language plpgsql security definer set search_path = public as $$
declare acc uuid := public.my_account(); uids uuid[];
begin
  if acc is null then return false; end if;
  select array_agg(auth_uid) into uids from public.devices where account_id = acc;
  delete from public.accounts where id = acc;      -- 端末のつながり・記録・会った人・スタンプも、いっしょに消える
  begin
    delete from auth.users where id = any(uids);   -- 匿名ログインそのものも消す（個人情報は入っていない）
  exception when others then null;                 -- 消せない設定のときも、記録は上で消えている
  end;
  return true;
end $$;

-- 関数を使えるのは、ログインしている端末だけ（匿名ログインも含む）
revoke all on function public.my_account(), public.ensure_account(), public.set_secret(text), public.set_animal(text),
  public.link_device(text, text), public.add_face(date, text, text), public.add_hug(date, text),
  public.add_coffee(date, text, int), public.add_stamp(text, date), public.import_local(jsonb, jsonb), public.delete_my_account() from public, anon;
grant execute on function public.my_account(), public.ensure_account(), public.set_secret(text), public.set_animal(text),
  public.link_device(text, text), public.add_face(date, text, text), public.add_hug(date, text),
  public.add_coffee(date, text, int), public.add_stamp(text, date), public.import_local(jsonb, jsonb), public.delete_my_account() to authenticated;
grant select on public.day_records, public.meetings, public.stamps to authenticated;
