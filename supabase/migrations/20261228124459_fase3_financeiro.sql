-- Fase 3: despesas, parcelas, orçamento por categoria e sugestões de moeda e IOF.
-- Dinheiro em inteiros na menor unidade da moeda; cotação e IOF em numeric (decimal exato).

alter table public.profiles
  add column default_currency text not null default 'BRL' check (default_currency ~ '^[A-Z]{3}$'),
  add column default_iof_percent numeric(7, 4) not null default 0 check (default_iof_percent between 0 and 100);

-- Permite exigir que a reserva ligada à despesa seja da mesma viagem.
alter table public.transports add unique (id, trip_id, user_id);
alter table public.lodgings add unique (id, trip_id, user_id);
alter table public.activities add unique (id, trip_id, user_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid not null,
  description text not null check (char_length(btrim(description)) between 1 and 200),
  category text not null check (category in
    ('passagem', 'hospedagem', 'alimentacao', 'transporte_local', 'passeios', 'compras', 'seguro', 'documentos', 'outros')),
  date date not null,
  -- Negativo quando é reembolso.
  amount_minor bigint not null check (amount_minor <> 0 and amount_minor between -99999999999999 and 99999999999999),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  exchange_rate numeric(18, 8) not null check (exchange_rate > 0),
  iof_percent numeric(7, 4) not null check (iof_percent between 0 and 100),
  total_cents bigint not null check (total_cents between -99999999999 and 99999999999),
  payment_method text not null check (payment_method in ('credito', 'debito', 'pix', 'dinheiro', 'boleto', 'outro')),
  -- Reserva relacionada, no máximo uma. Excluir a reserva mantém a despesa.
  transport_id uuid,
  lodging_id uuid,
  activity_id uuid,
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expenses_brl_check check (
    currency <> 'BRL' or (exchange_rate = 1 and iof_percent = 0 and total_cents = amount_minor)
  ),
  constraint expenses_booking_check check (num_nonnulls(transport_id, lodging_id, activity_id) <= 1),
  unique (id, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade,
  foreign key (transport_id, trip_id, user_id) references public.transports (id, trip_id, user_id) on delete set null (transport_id),
  foreign key (lodging_id, trip_id, user_id) references public.lodgings (id, trip_id, user_id) on delete set null (lodging_id),
  foreign key (activity_id, trip_id, user_id) references public.activities (id, trip_id, user_id) on delete set null (activity_id)
);
create index expenses_trip_idx on public.expenses (trip_id, user_id);
create index expenses_user_idx on public.expenses (user_id, date);
create index expenses_transport_idx on public.expenses (transport_id, user_id);
create index expenses_lodging_idx on public.expenses (lodging_id, user_id);
create index expenses_activity_idx on public.expenses (activity_id, user_id);

create table public.installments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  expense_id uuid not null,
  number smallint not null check (number between 1 and 99),
  due_date date not null,
  amount_cents bigint not null,
  paid_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (expense_id, number),
  foreign key (expense_id, user_id) references public.expenses (id, user_id) on delete cascade
);
create index installments_expense_idx on public.installments (expense_id, user_id);
create index installments_open_idx on public.installments (user_id, due_date) where paid_on is null;

create table public.category_budgets (
  trip_id uuid not null,
  category text not null check (category in
    ('passagem', 'hospedagem', 'alimentacao', 'transporte_local', 'passeios', 'compras', 'seguro', 'documentos', 'outros')),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount_cents bigint not null check (amount_cents between 0 and 99999999999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (trip_id, category, user_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index category_budgets_user_idx on public.category_budgets (user_id);

create trigger expenses_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();
create trigger installments_updated_at before update on public.installments
  for each row execute function public.set_updated_at();
create trigger category_budgets_updated_at before update on public.category_budgets
  for each row execute function public.set_updated_at();

-- Toda despesa tem ao menos uma parcela e a soma delas é o total. Conferido no fim da transação.
-- "security definer" porque, ao excluir um usuário, quem confere é o serviço de login, sem acesso às tabelas.
create function public.check_installments_sum() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_expense_id uuid;
  v_total bigint;
  v_sum bigint;
begin
  if tg_table_name = 'expenses' then
    v_expense_id := new.id;
  elsif tg_op = 'DELETE' then
    v_expense_id := old.expense_id;
  else
    v_expense_id := new.expense_id;
  end if;
  select total_cents into v_total from public.expenses where id = v_expense_id;
  if found then
    select sum(amount_cents) into v_sum from public.installments where expense_id = v_expense_id;
    if v_sum is distinct from v_total then
      raise exception 'A soma das parcelas difere do total da despesa' using errcode = '23514';
    end if;
  end if;
  return null;
end $$;

revoke execute on function public.check_installments_sum from public, anon, authenticated;

create constraint trigger expenses_sum after insert or update of total_cents on public.expenses
  deferrable initially deferred for each row execute function public.check_installments_sum();
create constraint trigger installments_sum after insert or delete or update of amount_cents, expense_id on public.installments
  deferrable initially deferred for each row execute function public.check_installments_sum();

alter table public.expenses enable row level security;
alter table public.installments enable row level security;
alter table public.category_budgets enable row level security;

create policy "somente o dono" on public.expenses for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.installments for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "somente o dono" on public.category_budgets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.expenses, public.installments, public.category_budgets from anon, authenticated;
grant select, insert, update, delete
  on public.expenses, public.installments, public.category_budgets to authenticated;

-- Grava a despesa e suas parcelas de uma só vez. p_expense tem as colunas da despesa;
-- p_installments é uma lista de {number, due_date, amount_cents}. Ao alterar, as datas de
-- pagamento já registradas são mantidas. p_first_paid_on só vale para despesa nova.
create function public.save_expense(
  p_expense jsonb,
  p_installments jsonb,
  p_first_paid_on date default null,
  p_id uuid default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v public.expenses := jsonb_populate_record(null::public.expenses, p_expense);
  v_id uuid;
begin
  if p_id is null then
    insert into public.expenses (trip_id, description, category, date, amount_minor, currency, exchange_rate,
      iof_percent, total_cents, payment_method, transport_id, lodging_id, activity_id, notes)
    values (v.trip_id, v.description, v.category, v.date, v.amount_minor, v.currency, v.exchange_rate,
      v.iof_percent, v.total_cents, v.payment_method, v.transport_id, v.lodging_id, v.activity_id, v.notes)
    returning id into v_id;
  else
    update public.expenses set
      trip_id = v.trip_id, description = v.description, category = v.category, date = v.date,
      amount_minor = v.amount_minor, currency = v.currency, exchange_rate = v.exchange_rate,
      iof_percent = v.iof_percent, total_cents = v.total_cents, payment_method = v.payment_method,
      transport_id = v.transport_id, lodging_id = v.lodging_id, activity_id = v.activity_id, notes = v.notes
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'Despesa não encontrada' using errcode = 'P0002';
    end if;
  end if;

  delete from public.installments
  where expense_id = v_id and number > jsonb_array_length(p_installments);

  insert into public.installments (expense_id, number, due_date, amount_cents, paid_on)
  select v_id, i.number, i.due_date, i.amount_cents,
    case when p_id is null and i.number = 1 then p_first_paid_on end
  from jsonb_to_recordset(p_installments) as i (number smallint, due_date date, amount_cents bigint)
  on conflict (expense_id, number) do update
    set due_date = excluded.due_date, amount_cents = excluded.amount_cents;

  return v_id;
end $$;

-- Substitui o orçamento por categoria da viagem. p_budgets: lista de {category, amount_cents}.
create function public.save_category_budgets(p_trip_id uuid, p_budgets jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.category_budgets where trip_id = p_trip_id;
  insert into public.category_budgets (trip_id, category, amount_cents)
  select p_trip_id, b.category, b.amount_cents
  from jsonb_to_recordset(p_budgets) as b (category text, amount_cents bigint);
end $$;

revoke execute on function public.save_expense, public.save_category_budgets from public, anon;
grant execute on function public.save_expense, public.save_category_budgets to authenticated;
