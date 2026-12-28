-- Fase 4: documentos (com arquivos privados), tarefas e modelos de checklist.

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  -- Caminho no bucket "documentos": usuário/viagem/arquivo.
  path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  -- Reserva relacionada, no máximo uma. Excluir a reserva mantém o documento.
  transport_id uuid,
  lodging_id uuid,
  activity_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint documents_path_check check (starts_with(path, user_id::text || '/' || trip_id::text || '/')),
  constraint documents_booking_check check (num_nonnulls(transport_id, lodging_id, activity_id) <= 1),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade,
  foreign key (transport_id, trip_id, user_id) references public.transports (id, trip_id, user_id) on delete set null (transport_id),
  foreign key (lodging_id, trip_id, user_id) references public.lodgings (id, trip_id, user_id) on delete set null (lodging_id),
  foreign key (activity_id, trip_id, user_id) references public.activities (id, trip_id, user_id) on delete set null (activity_id)
);
create index documents_trip_idx on public.documents (trip_id, user_id);
create index documents_user_idx on public.documents (user_id);
create index documents_transport_idx on public.documents (transport_id, trip_id, user_id);
create index documents_lodging_idx on public.documents (lodging_id, trip_id, user_id);
create index documents_activity_idx on public.documents (activity_id, trip_id, user_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index tasks_trip_idx on public.tasks (trip_id, user_id);
create index tasks_open_idx on public.tasks (user_id, due_date) where not done;

create table public.checklists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  items text[] not null check (cardinality(items) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index checklists_user_idx on public.checklists (user_id);

create trigger documents_updated_at before update on public.documents
  for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger checklists_updated_at before update on public.checklists
  for each row execute function public.set_updated_at();

alter table public.documents enable row level security;
alter table public.tasks enable row level security;
alter table public.checklists enable row level security;

create policy "somente o dono" on public.documents for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.tasks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.checklists for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.documents, public.tasks, public.checklists from anon, authenticated;
grant select, insert, update, delete on public.documents, public.tasks, public.checklists to authenticated;

-- Arquivos: bucket privado, até 10 MB, só PDF e imagem. Cada usuário só alcança a própria pasta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

create policy "documentos: dono vê" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos: dono envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos: dono apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
