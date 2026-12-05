-- =========================================================
-- عدّاد الزيارات — منصة المحجة البيضاء
-- لا يحفظ أي بيانات شخصية: الصفحة، واليوم، ومعرّف عشوائي للجهاز فقط
-- (لا IP، ولا اسم، ولا حساب). يقرأ الإحصاءات المدير العام والمشرف فقط.
-- =========================================================
create table if not exists public.page_views (
  id bigserial primary key,
  day date not null default current_date,
  path text not null check (char_length(path) between 1 and 80),
  visitor text check (visitor is null or char_length(visitor) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists page_views_day_idx on public.page_views (day);

alter table public.page_views enable row level security;
-- أي زائر يستطيع إضافة زيارة فقط؛ لا قراءة ولا تعديل ولا حذف
drop policy if exists page_views_insert on public.page_views;
create policy page_views_insert on public.page_views for insert to anon, authenticated with check (true);

-- الإحصاءات (للمدير العام والمشرف فقط)
create or replace function public.page_stats(p_days int default 30)
returns json language plpgsql security definer set search_path = public as $$
declare ok boolean; d int := least(greatest(coalesce(p_days, 30), 1), 365);
begin
  select exists(select 1 from profiles where id = auth.uid() and kind = 'staff' and role in ('owner', 'supervisor')) into ok;
  if not ok then raise exception 'forbidden'; end if;
  return json_build_object(
    'today', (select count(*) from page_views where day = current_date),
    'today_uniq', (select count(distinct visitor) from page_views where day = current_date),
    'views', (select count(*) from page_views where day > current_date - d),
    'uniq', (select count(distinct visitor) from page_views where day > current_date - d),
    'daily', coalesce((select json_agg(x order by x.day) from (
        select day, count(*) n, count(distinct visitor) u from page_views
        where day > current_date - 14 group by day) x), '[]'::json),
    'top', coalesce((select json_agg(x) from (
        select path, count(*) n from page_views
        where day > current_date - d group by path order by count(*) desc limit 12) x), '[]'::json)
  );
end $$;
revoke all on function public.page_stats(int) from public, anon;
grant execute on function public.page_stats(int) to authenticated;
