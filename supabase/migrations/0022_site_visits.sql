-- Tabel pencatatan kunjungan halaman publik untuk grafik analitik Dashboard Admin
create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  visit_date date not null default (timezone('Asia/Jakarta', now()))::date,
  path text not null,
  visitor_id text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_visits_date on public.site_visits (visit_date desc);
create index if not exists idx_site_visits_date_visitor on public.site_visits (visit_date, visitor_id);
create index if not exists idx_site_visits_path on public.site_visits (path);

alter table public.site_visits enable row level security;

drop policy if exists "site_visits_select_authenticated" on public.site_visits;
create policy "site_visits_select_authenticated"
  on public.site_visits
  for select
  to authenticated
  using (true);
