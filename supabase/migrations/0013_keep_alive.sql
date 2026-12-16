-- Keep-alive: dipanggil cron Vercel (/api/keep-alive) setiap hari.
-- Melakukan WRITE ke database supaya tercatat sebagai aktivitas dan
-- project free tier tidak di-pause (query SELECT anon saja ternyata tidak cukup).

create table if not exists public.keep_alive (
  id int primary key default 1 check (id = 1),
  last_ping timestamptz not null default now(),
  ping_count bigint not null default 0
);

-- RLS aktif tanpa policy: tabel tidak bisa diakses langsung via API,
-- hanya lewat fungsi keep_alive_ping() di bawah.
alter table public.keep_alive enable row level security;

create or replace function public.keep_alive_ping()
returns timestamptz
language sql
security definer
set search_path = public
as $$
  insert into public.keep_alive (id, last_ping, ping_count)
  values (1, now(), 1)
  on conflict (id) do update
    set last_ping = now(),
        ping_count = public.keep_alive.ping_count + 1
  returning last_ping;
$$;

revoke all on function public.keep_alive_ping() from public;
grant execute on function public.keep_alive_ping() to anon, authenticated;
