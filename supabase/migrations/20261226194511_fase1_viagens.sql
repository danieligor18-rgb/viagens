-- Fase 1: perfis, viagens e viajantes.
-- Toda tabela tem user_id e RLS: cada usuário só acessa os próprios dados.

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  destinations text[] not null default '{}',
  start_date date not null,
  end_date date not null,
  purpose text not null check (purpose in ('lazer', 'trabalho', 'familia', 'outro')),
  status text not null check (status in ('ideia', 'planejada', 'confirmada', 'concluida', 'cancelada')),
  -- Centavos de BRL. O teto mantém o valor exato também no JavaScript.
  budget_cents bigint check (budget_cents between 0 and 99999999999),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trips_dates_check check (end_date >= start_date),
  unique (id, user_id)
);
create index trips_user_start_idx on public.trips (user_id, start_date);

create table public.travelers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index travelers_user_name_idx on public.travelers (user_id, lower(btrim(name)));

-- As chaves compostas impedem ligar registros de usuários diferentes.
-- user_id está na chave primária para a API reconhecer a relação muitos-para-muitos.
create table public.trip_travelers (
  trip_id uuid not null,
  traveler_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (trip_id, traveler_id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade,
  foreign key (traveler_id, user_id) references public.travelers (id, user_id) on delete cascade
);
create index trip_travelers_traveler_idx on public.trip_travelers (traveler_id, user_id);
create index trip_travelers_user_idx on public.trip_travelers (user_id);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trips_updated_at before update on public.trips
  for each row execute function public.set_updated_at();
create trigger travelers_updated_at before update on public.travelers
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.travelers enable row level security;
alter table public.trip_travelers enable row level security;

create policy "somente o dono" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.trips for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.travelers for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.trip_travelers for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.profiles, public.trips, public.travelers, public.trip_travelers from anon, authenticated;
grant select, insert, update, delete
  on public.profiles, public.trips, public.travelers, public.trip_travelers to authenticated;

-- Grava a viagem e seus viajantes de uma só vez: ou tudo é salvo, ou nada.
-- Sem p_id cria; com p_id altera. Roda com as permissões de quem chama (RLS vale).
create function public.save_trip(
  p_name text,
  p_destinations text[],
  p_start_date date,
  p_end_date date,
  p_purpose text,
  p_status text,
  p_budget_cents bigint,
  p_notes text,
  p_traveler_ids uuid[],
  p_id uuid default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
begin
  if p_id is null then
    insert into public.trips (name, destinations, start_date, end_date, purpose, status, budget_cents, notes)
    values (p_name, p_destinations, p_start_date, p_end_date, p_purpose, p_status, p_budget_cents, p_notes)
    returning id into v_id;
  else
    update public.trips set
      name = p_name, destinations = p_destinations, start_date = p_start_date, end_date = p_end_date,
      purpose = p_purpose, status = p_status, budget_cents = p_budget_cents, notes = p_notes
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'Viagem não encontrada' using errcode = 'P0002';
    end if;
  end if;

  delete from public.trip_travelers
  where trip_id = v_id and traveler_id <> all (p_traveler_ids);

  insert into public.trip_travelers (trip_id, traveler_id)
  select v_id, t from unnest(p_traveler_ids) as t
  on conflict do nothing;

  return v_id;
end $$;

revoke execute on function public.save_trip from public, anon;
grant execute on function public.save_trip to authenticated;
