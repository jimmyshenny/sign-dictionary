-- 在本機模擬 Supabase 的環境跑（先建立傳道手帳的資料表，再跑 001 兩次）
\set QUIET on
\pset format unaligned
\pset tuples_only on
create temp table results (name text, ok boolean);
grant all on results to anon, authenticated;
create or replace function pg_temp.expect_ok(name text, sql text) returns void language plpgsql as $$
begin execute sql; insert into results values (name, true);
exception when others then insert into results values (name || ' → ' || sqlerrm, false); end $$;
create or replace function pg_temp.expect_fail(name text, sql text) returns void language plpgsql as $$
begin execute sql; insert into results values (name || '（應該被擋卻成功）', false);
exception when others then insert into results values (name, true); end $$;
create or replace function pg_temp.expect_is(name text, sql text, want text) returns void language plpgsql as $$
declare g text; begin execute sql into g; insert into results values (name || case when g is distinct from want then '（得到 ' || coalesce(g, '空的') || '）' else '' end, g is not distinct from want);
exception when others then insert into results values (name || ' → ' || sqlerrm, false); end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ===== 本人 =====
set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select pg_temp.expect_is('整份存一個詞', $q$select sign_save('set','words','w1','{"name":"守時","note":"a","parts":{"shape":"食指","place":"胸口"},"more":[1,2],"level":0}') > 0$q$, 'true');
select pg_temp.expect_is('讀得到自己的詞', $q$select data->>'name' from sign_docs where id='w1'$q$, '守時');
select pg_temp.expect_is('擁有者自動是自己', $q$select user_id::text from sign_docs where id='w1'$q$, '11111111-1111-1111-1111-111111111111');
create temp table keep as select rev from sign_docs where id='w1';
select pg_temp.expect_is('只改一欄', $q$select sign_save('update','words','w1','{"note":"b","parts":{"place":"臉頰"},"more":[3]}') > (select rev from keep)$q$, 'true');
select pg_temp.expect_is('沒改到的欄位都還在', $q$select data::text from sign_docs where id='w1'$q$, '{"more": [3], "name": "守時", "note": "b", "level": 0, "parts": {"place": "臉頰", "shape": "食指"}}');
select pg_temp.expect_ok('把一欄改成空的', $q$select sign_save('update','words','w1','{"note":null}')$q$);
select pg_temp.expect_is('那一欄變成空的', $q$select (data ? 'note' and data->>'note' is null)::text from sign_docs where id='w1'$q$, 'true');
select pg_temp.expect_is('改不存在的詞：回傳空的', $q$select sign_save('update','words','nope','{"note":"x"}')::text$q$, null);
select pg_temp.expect_is('沒有因此多出一筆', $q$select count(*)::text from sign_docs where id='nope'$q$, '0');
select pg_temp.expect_ok('學習紀錄', $q$select sign_save('set','days','2026-12-25','{"r":1,"w":{"w1":1}}')$q$);
select pg_temp.expect_ok('學習紀錄再加一個詞', $q$select sign_save('update','days','2026-12-25','{"w":{"w2":1}}')$q$);
select pg_temp.expect_is('學習紀錄往裡面合併', $q$select data::text from sign_docs where coll='days'$q$, '{"r": 1, "w": {"w1": 1, "w2": 1}}');
select pg_temp.expect_ok('貓咪', $q$select sign_save('set','pet','cat','{"k":9,"c":2}')$q$);
select pg_temp.expect_ok('再存一次同一份（覆蓋，不重複）', $q$select sign_save('set','pet','cat','{"k":10,"c":2}')$q$);
select pg_temp.expect_is('貓咪只有一份', $q$select count(*)::text from sign_docs where coll='pet'$q$, '1');
select pg_temp.expect_ok('刪掉一個詞', $q$select sign_save('delete','words','w1')$q$);
select pg_temp.expect_is('刪掉後內容清空，只留記號', $q$select gone::text || data::text from sign_docs where id='w1'$q$, 'true{}');
select pg_temp.expect_is('刪掉的詞不能再被舊裝置改回來', $q$select sign_save('update','words','w1','{"note":"舊的"}')::text$q$, null);
select pg_temp.expect_ok('重新整份存', $q$select sign_save('set','words','w1','{"name":"守時"}')$q$);
select pg_temp.expect_is('重新整份存就會回來', $q$select gone::text || (data->>'name') from sign_docs where id='w1'$q$, 'false守時');
select pg_temp.expect_fail('不能真的刪除資料列', $q$delete from sign_docs$q$);
select pg_temp.expect_fail('不能冒名別人', $q$insert into sign_docs (user_id, coll, id) values ('22222222-2222-2222-2222-222222222222','words','x')$q$);
select pg_temp.expect_fail('不能改擁有者', $q$update sign_docs set user_id='22222222-2222-2222-2222-222222222222'$q$);
select pg_temp.expect_fail('不能改號碼', $q$update sign_docs set rev=0$q$);
select pg_temp.expect_fail('不能改編號', $q$update sign_docs set id='zz'$q$);
select pg_temp.expect_fail('不能改建立時間', $q$update sign_docs set created_at=now()$q$);
select pg_temp.expect_fail('種類亂寫被擋', $q$select sign_save('set','xxx','a','{}')$q$);
select pg_temp.expect_fail('編號有斜線被擋', $q$select sign_save('set','words','a/b','{}')$q$);
select pg_temp.expect_fail('編號太長被擋', $q$select sign_save('set','words',repeat('a',65),'{}')$q$);
select pg_temp.expect_fail('內容不是物件被擋', $q$select sign_save('set','words','arr','[1]')$q$);
select pg_temp.expect_fail('內容太大被擋', $q$select sign_save('set','words','big',jsonb_build_object('note',repeat('字',20000)))$q$);
select pg_temp.expect_fail('一欄一欄加到太大也被擋', $q$select sign_save('update','words','w1',jsonb_build_object('note',repeat('字',20000)))$q$);
select pg_temp.expect_fail('不支援的動作被擋', $q$select sign_save('drop','words','w1')$q$);
select pg_temp.expect_fail('不能動號碼機', $q$select nextval('public.sign_rev')$q$);
select pg_temp.expect_fail('不能直接呼叫觸發函式', $q$select public.sign_guard()$q$);

-- ===== 另一個帳號 =====
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select pg_temp.expect_is('別人看不到我的資料', $q$select count(*)::text from sign_docs$q$, '0');
select pg_temp.expect_is('別人改不到我的詞', $q$select sign_save('update','words','w1','{"note":"hack"}')::text$q$, null);
select pg_temp.expect_is('別人刪不到我的詞', $q$select sign_save('delete','words','w1')::text$q$, null);
select pg_temp.expect_ok('別人存同樣編號的詞，是存成他自己的', $q$select sign_save('set','words','w1','{"name":"別人的"}')$q$);
select pg_temp.expect_is('別人只看到自己那一份', $q$select string_agg(data->>'name', ',') from sign_docs$q$, '別人的');
select pg_temp.expect_ok('直接改全部也只動到自己的', $q$update sign_docs set data='{"name":"改"}'$q$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select pg_temp.expect_is('我的詞沒有被動到', $q$select data->>'name' from sign_docs where id='w1' and coll='words'$q$, '守時');

-- ===== 有登入的角色，但沒有帳號 =====
set request.jwt.claim.sub = '';
select pg_temp.expect_fail('沒有帳號不能存', $q$select sign_save('set','words','z','{}')$q$);
select pg_temp.expect_is('沒有帳號什麼都看不到', $q$select count(*)::text from sign_docs$q$, '0');

-- ===== 沒登入 =====
set role anon;
select pg_temp.expect_fail('沒登入不能讀', $q$select * from sign_docs$q$);
select pg_temp.expect_fail('沒登入不能寫', $q$insert into sign_docs (coll,id) values ('words','x')$q$);
select pg_temp.expect_fail('沒登入不能呼叫存檔', $q$select sign_save('set','words','x','{}')$q$);
select pg_temp.expect_fail('沒登入不能呼叫合併', $q$select sign_merge('{}','{}')$q$);

-- ===== 數量上限、刪除帳號 =====
reset role; reset request.jwt.claim.sub;
select pg_temp.expect_fail('超過 5000 份被擋', $q$insert into sign_docs (user_id, coll, id) select '22222222-2222-2222-2222-222222222222','words','n'||g from generate_series(1,5001) g$q$);
delete from auth.users where id='22222222-2222-2222-2222-222222222222';
select pg_temp.expect_is('刪除帳號，資料一起刪掉', $q$select count(*)::text from sign_docs where user_id='22222222-2222-2222-2222-222222222222'$q$, '0');
select pg_temp.expect_is('其他人的資料還在', $q$select (count(*)>0)::text from sign_docs$q$, 'true');
select pg_temp.expect_is('每張表都有開 RLS', $q$select bool_and(relrowsecurity)::text from pg_class where relname='sign_docs'$q$, 'true');

select case when ok then 'PASS ' else 'FAIL ' end || name from results where not ok;
select count(*) filter (where ok) || '/' || count(*) || ' PASS' from results;
