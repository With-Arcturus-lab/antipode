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
-- ニックネーム（表示名）。本人が決める。10文字まで。なくてもよい
alter table public.accounts add column if not exists nickname text;
do $$ begin
  alter table public.accounts add constraint accounts_nickname_len check (nickname is null or char_length(nickname) between 1 and 10);
exception when duplicate_object then null; end $$;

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
  return json_build_object('user_id', acc.user_id, 'animal', acc.animal, 'nickname', acc.nickname, 'has_secret', acc.secret_hash is not null, 'created', made);
end $$;

-- あいことばを決める（まだ無いときだけ）。保存するのはハッシュだけ
create or replace function public.set_secret(p text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  -- 6つの単語（中国語は1文字が1語なので、短くても6語あればよい）
  if length(coalesce(p, '')) < 12 and coalesce(array_length(string_to_array(p, '・'), 1), 0) < 6 then raise exception 'too short'; end if;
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
  -- 一致したときだけ通す。空（NULL）や空文字は、まちがいとして数える
  if p is null or length(p) = 0 or crypt(p, target.secret_hash) is distinct from target.secret_hash then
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
    insert into public.family_members (room_id, account_id, nickname, joined_at)
      select room_id, target.id, nickname, joined_at from public.family_members where account_id = old
    on conflict (room_id, account_id) do nothing;
    update public.devices set account_id = target.id, last_seen = now() where auth_uid = auth.uid();
    -- ほかに端末がつながっていない古いアカウントは消す
    delete from public.accounts a where a.id = old and not exists (select 1 from public.devices d where d.account_id = old);
  elsif old is null then
    insert into public.devices (auth_uid, account_id) values (auth.uid(), target.id);
  end if;
  return json_build_object('ok', true, 'user_id', target.user_id, 'animal', target.animal, 'nickname', target.nickname);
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
  delete from public.accounts where id = acc;      -- 端末のつながり・記録・会った人・スタンプ・家族の部屋のメンバーも、いっしょに消える
  delete from public.family_rooms r where not exists (select 1 from public.family_members m where m.room_id = r.id);   -- だれもいなくなった家族の部屋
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

-- =====================================================================
-- 家族の部屋：決まった人とだけ会える部屋（6人まで）
-- 呼び名は本人が決めて、同じ部屋の人にだけ見える。位置は保存しない
-- =====================================================================
create table if not exists public.family_rooms (
  id           uuid primary key default gen_random_uuid(),
  invite_code  text not null unique,
  created_at   timestamptz not null default now()
);
create table if not exists public.family_members (
  room_id     uuid not null references public.family_rooms(id) on delete cascade,
  account_id  uuid not null references public.accounts(id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 10),
  joined_at   timestamptz not null default now(),
  primary key (room_id, account_id)
);
alter table public.family_rooms   enable row level security;
alter table public.family_members enable row level security;
revoke all on public.family_rooms, public.family_members from anon, authenticated;

-- 招待コード（まぎらわしい文字を使わない16文字）
create or replace function public.family_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare abc text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; c text := '';
begin
  for i in 1..16 loop c := c || substr(abc, 1 + (get_byte(gen_random_bytes(1), 0) % length(abc)), 1); end loop;
  return c;
end $$;

create or replace function public.clean_nick(n text) returns text
language sql immutable as $$ select left(btrim(regexp_replace(coalesce(n, ''), '\s+', ' ', 'g')), 10) $$;

-- 家族の部屋をつくる（1人5部屋まで）
create or replace function public.create_family(nick text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare acc uuid := public.my_account(); r public.family_rooms; n text := public.clean_nick(nick);
begin
  if acc is null then raise exception 'no account'; end if;
  if n = '' then return json_build_object('ok', false, 'reason', 'nick'); end if;
  if (select count(*) from public.family_members where account_id = acc) >= 5 then return json_build_object('ok', false, 'reason', 'too_many'); end if;
  loop
    begin insert into public.family_rooms (invite_code) values (public.family_code()) returning * into r; exit;
    exception when unique_violation then null; end;
  end loop;
  insert into public.family_members (room_id, account_id, nickname) values (r.id, acc, n);
  return json_build_object('ok', true, 'id', r.id, 'code', r.invite_code);
end $$;

-- 招待コードで、どんな部屋かをのぞく（入る前の確認用）
create or replace function public.peek_family(code text) returns json
language plpgsql security definer set search_path = public as $$
declare r public.family_rooms; acc uuid := public.my_account();
begin
  select * into r from public.family_rooms where invite_code = upper(btrim(code));
  if not found then return json_build_object('ok', false, 'reason', 'invalid'); end if;
  return json_build_object('ok', true,
    'count', (select count(*) from public.family_members where room_id = r.id),
    'names', (select coalesce(json_agg(nickname order by joined_at), '[]') from public.family_members where room_id = r.id),
    'member', exists (select 1 from public.family_members where room_id = r.id and account_id = acc));
end $$;

-- 招待コードで入る（6人まで）
create or replace function public.join_family(code text, nick text) returns json
language plpgsql security definer set search_path = public as $$
declare acc uuid := public.my_account(); r public.family_rooms; n text := public.clean_nick(nick);
begin
  if acc is null then raise exception 'no account'; end if;
  if n = '' then return json_build_object('ok', false, 'reason', 'nick'); end if;
  select * into r from public.family_rooms where invite_code = upper(btrim(code)) for update;
  if not found then return json_build_object('ok', false, 'reason', 'invalid'); end if;
  if exists (select 1 from public.family_members where room_id = r.id and account_id = acc) then
    return json_build_object('ok', true, 'id', r.id, 'already', true);
  end if;
  if (select count(*) from public.family_members where room_id = r.id) >= 6 then return json_build_object('ok', false, 'reason', 'full'); end if;
  if (select count(*) from public.family_members where account_id = acc) >= 5 then return json_build_object('ok', false, 'reason', 'too_many'); end if;
  insert into public.family_members (room_id, account_id, nickname) values (r.id, acc, n);
  return json_build_object('ok', true, 'id', r.id);
end $$;

-- 自分が入っている家族の部屋と、そのメンバー
create or replace function public.my_families() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
    'id', r.id, 'code', r.invite_code,
    'members', (select json_agg(json_build_object('user_id', a.user_id, 'nickname', m2.nickname, 'animal', a.animal, 'me', a.id = public.my_account()) order by m2.joined_at)
                from public.family_members m2 join public.accounts a on a.id = m2.account_id where m2.room_id = r.id)
  ) order by m.joined_at), '[]')
  from public.family_members m join public.family_rooms r on r.id = m.room_id
  where m.account_id = public.my_account()
$$;

create or replace function public.set_family_nick(room uuid, nick text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n text := public.clean_nick(nick);
begin
  if n = '' then return false; end if;
  update public.family_members set nickname = n where room_id = room and account_id = public.my_account();
  return found;
end $$;

-- 招待URLを作り直す（古いURLは使えなくなる）。メンバーならだれでもできる
create or replace function public.reset_family_code(room uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text;
begin
  if not exists (select 1 from public.family_members where room_id = room and account_id = public.my_account()) then return null; end if;
  loop
    begin update public.family_rooms set invite_code = public.family_code() where id = room returning invite_code into c; exit;
    exception when unique_violation then null; end;
  end loop;
  return c;
end $$;

-- 部屋から抜ける。だれもいなくなった部屋は消す
create or replace function public.leave_family(room uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.family_members where room_id = room and account_id = public.my_account();
  delete from public.family_rooms r where r.id = room and not exists (select 1 from public.family_members m where m.room_id = room);
  return true;
end $$;

revoke all on function public.family_code(), public.create_family(text), public.peek_family(text), public.join_family(text, text),
  public.my_families(), public.set_family_nick(uuid, text), public.reset_family_code(uuid), public.leave_family(uuid) from public, anon;
grant execute on function public.create_family(text), public.peek_family(text), public.join_family(text, text),
  public.my_families(), public.set_family_nick(uuid, text), public.reset_family_code(uuid), public.leave_family(uuid) to authenticated;

-- =====================================================================
-- ニックネーム（表示名）：本人だけが決めて、変えられる
-- 談話室で、ほかの人にも見える。本名は使わないよう、アプリで案内する
-- =====================================================================
create or replace function public.set_nickname(n text) returns text
language plpgsql security definer set search_path = public as $$
declare v text := public.clean_nick(n);
begin
  if public.my_account() is null then raise exception 'no account'; end if;
  if v = '' then v := null; end if;   -- 空にしたら、ニックネームなし
  update public.accounts set nickname = v where id = public.my_account();
  return v;
end $$;
revoke all on function public.set_nickname(text) from public, anon;
grant execute on function public.set_nickname(text) to authenticated;

-- =====================================================================
-- 使われていないアカウントの片づけ（毎日1回、自動）
-- 消すのは、次のすべてに当てはまるアカウントだけ：
--   ・作ってから30日以上たっている
--   ・どの端末からも、30日以上開かれていない
--   ・記録（カレンダー・会った人・スタンプ）が1つもない
--   ・家族の部屋に入っていない
-- 一度だけ開いた人や、テストで作ったアカウントが、たまり続けないようにする
-- =====================================================================
create or replace function public.cleanup_unused_accounts(days int default 30) returns int
language plpgsql security definer set search_path = public as $$
declare
  cutoff timestamptz := now() - make_interval(days => greatest(days, 7));   -- 7日より短くはしない（まちがって消さないため）
  accs uuid[]; uids uuid[]; n int := 0;
begin
  select array_agg(a.id) into accs
  from public.accounts a
  where a.created_at < cutoff
    and coalesce((select max(d.last_seen) from public.devices d where d.account_id = a.id), a.created_at) < cutoff
    and not exists (select 1 from public.day_records r where r.account_id = a.id)
    and not exists (select 1 from public.meetings m where m.account_id = a.id)
    and not exists (select 1 from public.stamps s where s.account_id = a.id)
    and not exists (select 1 from public.family_members f where f.account_id = a.id);
  if accs is not null then
    select array_agg(auth_uid) into uids from public.devices where account_id = any(accs);
    delete from public.accounts where id = any(accs);   -- 端末のつながりも、いっしょに消える
    n := cardinality(accs);
    begin
      delete from auth.users where id = any(uids);      -- 匿名ログインそのものも消す
    exception when others then null;
    end;
  end if;
  -- アカウントまでできずに残った、古い匿名ログインも消す
  begin
    delete from auth.users u
    where u.is_anonymous and u.created_at < cutoff
      and not exists (select 1 from public.devices d where d.auth_uid = u.id);
  exception when others then null;
  end;
  delete from public.family_rooms r where not exists (select 1 from public.family_members m where m.room_id = r.id);
  return n;
end $$;
-- アプリからは呼べない（毎日の自動実行だけが使う）
revoke all on function public.cleanup_unused_accounts(int) from public, anon, authenticated;

-- 毎日 4:17（日本時間 13:17）に実行する。もう登録してあれば、上書きされるだけ
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('antipode-cleanup', '17 4 * * *', 'select public.cleanup_unused_accounts(30)');
exception when others then
  raise notice '自動の片づけを登録できませんでした（pg_cron が使えません）：%', sqlerrm;
end $$;

