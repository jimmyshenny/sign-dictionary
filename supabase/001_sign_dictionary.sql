-- ============================================================
-- 我的手語詞典：資料表
-- 放在「傳道手帳」同一個 Supabase 專案，但資料分開存，不會動到傳道手帳的任何資料。
-- 可以重複執行，不會刪掉已經存在的資料。
-- ============================================================

-- 每改一次就拿一個更大的號碼，其他裝置只要抓「比上次大」的就好
create sequence if not exists public.sign_rev;
revoke all on sequence public.sign_rev from public, anon, authenticated;

-- 一列就是一份資料：words＝詞彙和筆記、days＝每天練過哪些詞、pet＝貓咪、meta＝加過哪幾週的新詞
create table if not exists public.sign_docs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  coll text not null check (coll in ('words', 'days', 'pet', 'meta')),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 40000),
  gone boolean not null default false,        -- 刪掉的留一個記號，其他裝置才知道要刪
  rev bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, coll, id)
);
create index if not exists sign_docs_rev_idx on public.sign_docs (user_id, rev);

-- 擁有者、種類、編號、建立時間不能改；號碼和更新時間由資料庫自己填
create or replace function public.sign_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id;
    new.coll := old.coll;
    new.id := old.id;
    new.created_at := old.created_at;
  elsif (select count(*) from public.sign_docs where user_id = new.user_id) >= 5000 then
    raise exception '資料太多了' using errcode = '54000';
  end if;
  if new.gone then new.data := '{}'::jsonb; end if;
  new.rev := nextval('public.sign_rev');
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.sign_guard() from public, anon, authenticated;

drop trigger if exists sign_docs_guard on public.sign_docs;
create trigger sign_docs_guard
  before insert or update on public.sign_docs
  for each row execute function public.sign_guard();

-- 只更新有改到的欄位：兩邊都是物件就往裡面合併，其他（文字、數字、清單）整個換掉
create or replace function public.sign_merge(a jsonb, b jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  k text;
  r jsonb := a;
begin
  for k in select jsonb_object_keys(b) loop
    if jsonb_typeof(a -> k) = 'object' and jsonb_typeof(b -> k) = 'object' then
      r := jsonb_set(r, array[k], public.sign_merge(a -> k, b -> k));
    else
      r := jsonb_set(r, array[k], b -> k);
    end if;
  end loop;
  return r;
end;
$$;
revoke execute on function public.sign_merge(jsonb, jsonb) from public, anon;
grant execute on function public.sign_merge(jsonb, jsonb) to authenticated;

-- 存一份資料。set＝整份存、update＝只改有給的欄位、delete＝刪掉。
-- 回傳新的號碼；update 或 delete 找不到那一份時回傳空的。
-- 用登入者自己的權限執行（security invoker），所以下面的 RLS 一樣有效。
create or replace function public.sign_save(p_mode text, p_coll text, p_id text, p_data jsonb default '{}'::jsonb)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  n bigint;
begin
  if me is null then raise exception '請先登入' using errcode = '42501'; end if;
  if p_mode = 'set' then
    insert into public.sign_docs (coll, id, data) values (p_coll, p_id, p_data)
    on conflict (user_id, coll, id) do update set data = excluded.data, gone = false
    returning rev into n;
  elsif p_mode = 'update' then
    update public.sign_docs d set data = public.sign_merge(d.data, p_data)
    where d.user_id = me and d.coll = p_coll and d.id = p_id and not d.gone
    returning d.rev into n;
  elsif p_mode = 'delete' then
    update public.sign_docs d set gone = true, data = '{}'::jsonb
    where d.user_id = me and d.coll = p_coll and d.id = p_id
    returning d.rev into n;
  else
    raise exception '不支援的動作' using errcode = '22023';
  end if;
  return n;
end;
$$;
revoke execute on function public.sign_save(text, text, text, jsonb) from public, anon;
grant execute on function public.sign_save(text, text, text, jsonb) to authenticated;

-- ---------- 權限：先全部收回，再只給需要的欄位 ----------
revoke all on public.sign_docs from anon, authenticated;
grant select on public.sign_docs to authenticated;
grant insert (coll, id, data) on public.sign_docs to authenticated;
grant update (data, gone) on public.sign_docs to authenticated;

-- ---------- Row Level Security：每個人只能讀寫自己的資料 ----------
alter table public.sign_docs enable row level security;
drop policy if exists "own sign docs read" on public.sign_docs;
create policy "own sign docs read" on public.sign_docs
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own sign docs insert" on public.sign_docs;
create policy "own sign docs insert" on public.sign_docs
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "own sign docs update" on public.sign_docs;
create policy "own sign docs update" on public.sign_docs
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

notify pgrst, 'reload schema';
