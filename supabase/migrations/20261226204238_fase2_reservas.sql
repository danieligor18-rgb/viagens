-- Fase 2: transportes, hospedagens e atividades.
-- Transportes e hospedagens guardam o instante (UTC) e o fuso IANA de cada local.
-- Atividades guardam data e hora locais, porque a hora é opcional.

create table public.transports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid not null,
  type text not null check (type in ('voo', 'trem', 'onibus', 'carro', 'outro')),
  company text not null default '' check (char_length(company) <= 200),
  number text not null default '' check (char_length(number) <= 200),
  locator text not null default '' check (char_length(locator) <= 200),
  origin text not null check (char_length(btrim(origin)) between 1 and 200),
  destination text not null check (char_length(btrim(destination)) between 1 and 200),
  departure_at timestamptz not null,
  departure_tz text not null check (char_length(departure_tz) between 1 and 64),
  arrival_at timestamptz not null,
  arrival_tz text not null check (char_length(arrival_tz) between 1 and 64),
  seat text not null default '' check (char_length(seat) <= 200),
  baggage text not null default '' check (char_length(baggage) <= 200),
  status text not null check (status in ('a_confirmar', 'confirmada', 'cancelada')),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transports_order_check check (arrival_at > departure_at),
  unique (id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index transports_trip_idx on public.transports (trip_id, user_id);
create index transports_user_idx on public.transports (user_id, departure_at);

create table public.lodgings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  address text not null default '' check (char_length(address) <= 500),
  timezone text not null check (char_length(timezone) between 1 and 64),
  check_in_at timestamptz not null,
  check_out_at timestamptz not null,
  reservation_code text not null default '' check (char_length(reservation_code) <= 200),
  free_cancel_until timestamptz,
  contact text not null default '' check (char_length(contact) <= 200),
  status text not null check (status in ('a_confirmar', 'confirmada', 'cancelada')),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lodgings_order_check check (check_out_at > check_in_at),
  unique (id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index lodgings_trip_idx on public.lodgings (trip_id, user_id);
create index lodgings_user_idx on public.lodgings (user_id, check_in_at);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  date date not null,
  time time,
  timezone text not null check (char_length(timezone) between 1 and 64),
  location text not null default '' check (char_length(location) <= 500),
  reservation_code text not null default '' check (char_length(reservation_code) <= 200),
  link text not null default '' check (link = '' or (link ~ '^https?://' and char_length(link) <= 2000)),
  status text not null check (status in ('a_confirmar', 'confirmada', 'cancelada')),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index activities_trip_idx on public.activities (trip_id, user_id);
create index activities_user_idx on public.activities (user_id, date);

create trigger transports_updated_at before update on public.transports
  for each row execute function public.set_updated_at();
create trigger lodgings_updated_at before update on public.lodgings
  for each row execute function public.set_updated_at();
create trigger activities_updated_at before update on public.activities
  for each row execute function public.set_updated_at();

alter table public.transports enable row level security;
alter table public.lodgings enable row level security;
alter table public.activities enable row level security;

create policy "somente o dono" on public.transports for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.lodgings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.activities for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.transports, public.lodgings, public.activities from anon, authenticated;
grant select, insert, update, delete
  on public.transports, public.lodgings, public.activities to authenticated;
