-- Antipode 修正：アカウント引き継ぎ（link_device）で、あいことばが空のときに通ってしまう穴をふさぐ
-- Supabase の SQL Editor に貼って、1回だけ実行してください。表やデータは変わりません（関数を1つ置きかえるだけ）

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

