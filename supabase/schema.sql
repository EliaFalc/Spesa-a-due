-- =============================================================
-- Spesa a Due — schema del database Supabase
-- Incolla tutto questo file nel SQL Editor di Supabase e premi "Run".
-- Si può rieseguire senza problemi: crea solo ciò che manca.
-- =============================================================

create extension if not exists pgcrypto;

-- Una "casa" = due persone che dividono le spese
create table if not exists public.households (
  id           uuid primary key default gen_random_uuid(),
  names        text[] not null default array['A','B'],
  currency     text not null default 'CHF',
  invite_code  text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at   timestamptz not null default now()
);

-- Chi fa parte della casa: slot 0 = chi l'ha creata, slot 1 = chi si è unito
-- Budget mensile per categoria, es. {"alimentari": 600, "snack": 40} (aggiunto nella v1.1)
alter table public.households add column if not exists budgets jsonb not null default '{}'::jsonb;

-- Quota delle spese comuni a carico della persona 1 (slot 0), in percentuale: 50 = metà ciascuno (v1.2)
alter table public.households add column if not exists share0 numeric(5,2) not null default 50 check (share0 between 0 and 100);

create table if not exists public.members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  slot         smallint not null check (slot in (0, 1)),
  created_at   timestamptz not null default now(),
  primary key (household_id, user_id),
  unique (household_id, slot),
  unique (user_id)                      -- una persona sta in una sola casa
);

-- Scontrini: le righe sono salvate come JSON
-- ogni riga: {"orig": testo stampato, "name": nome leggibile, "amount": 2.40,
--             "cat": "alimentari", "who": "c" (comune) | 0 | 1, "ai": categoria proposta dall'AI}
create table if not exists public.receipts (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  store        text not null default '',
  date         date not null default current_date,
  total        numeric(10,2) not null default 0,
  paid_by      smallint not null check (paid_by in (0, 1)),
  lines        jsonb not null default '[]'::jsonb,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
-- Divisione specifica di uno scontrino (null = quella della casa) (v1.2)
alter table public.receipts add column if not exists share0 numeric(5,2) check (share0 between 0 and 100);
create index if not exists receipts_household_date on public.receipts (household_id, date desc);

-- Pagamenti tra i due (Twint, contanti, bonifico) che riducono il saldo
create table if not exists public.settlements (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  from_slot    smallint not null check (from_slot in (0, 1)),
  amount       numeric(10,2) not null check (amount > 0),
  date         date not null default current_date,
  created_at   timestamptz not null default now()
);

-- Correzioni di categoria che l'app impara
create table if not exists public.category_rules (
  household_id uuid not null references public.households(id) on delete cascade,
  key          text not null,
  cat          text not null,
  updated_at   timestamptz not null default now(),
  primary key (household_id, key)
);

-- ---------- funzioni di supporto ----------
create or replace function public.is_member(h uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where household_id = h and user_id = auth.uid());
$$;

-- Crea una nuova casa e ti mette nello slot 0
create or replace function public.create_household(my_name text, other_name text, cur text default 'CHF')
returns public.households language plpgsql security definer set search_path = public as $$
declare h public.households;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'already_member';
  end if;
  insert into public.households (names, currency)
    values (array[left(coalesce(nullif(trim(my_name),''),'A'),24), left(coalesce(nullif(trim(other_name),''),'B'),24)],
            left(coalesce(nullif(trim(cur),''),'CHF'),5))
    returning * into h;
  insert into public.members (household_id, user_id, slot) values (h.id, auth.uid(), 0);
  return h;
end $$;

-- Entra in una casa con il codice di invito e ti mette nello slot 1
create or replace function public.join_household(code text, my_name text default null)
returns public.households language plpgsql security definer set search_path = public as $$
declare h public.households;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'already_member';
  end if;
  select * into h from public.households where invite_code = upper(trim(code));
  if h.id is null then raise exception 'invalid_code'; end if;
  if exists (select 1 from public.members where household_id = h.id and slot = 1) then
    raise exception 'household_full';
  end if;
  insert into public.members (household_id, user_id, slot) values (h.id, auth.uid(), 1);
  if my_name is not null and trim(my_name) <> '' then
    update public.households set names[2] = left(trim(my_name),24) where id = h.id returning * into h;
  end if;
  return h;
end $$;

-- Esci dalla casa (la casa viene cancellata se resta vuota)
create or replace function public.leave_household()
returns void language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  delete from public.members where user_id = auth.uid() returning household_id into h;
  if h is not null and not exists (select 1 from public.members where household_id = h) then
    delete from public.households where id = h;
  end if;
end $$;

-- ---------- sicurezza: ognuno vede solo la propria casa ----------
alter table public.households     enable row level security;
alter table public.members        enable row level security;
alter table public.receipts       enable row level security;
alter table public.settlements    enable row level security;
alter table public.category_rules enable row level security;

drop policy if exists "households read"   on public.households;
drop policy if exists "households update" on public.households;
create policy "households read"   on public.households for select to authenticated using (public.is_member(id));
create policy "households update" on public.households for update to authenticated using (public.is_member(id)) with check (public.is_member(id));

drop policy if exists "members read" on public.members;
create policy "members read" on public.members for select to authenticated using (public.is_member(household_id));

drop policy if exists "receipts all" on public.receipts;
create policy "receipts all" on public.receipts for all to authenticated
  using (public.is_member(household_id)) with check (public.is_member(household_id));

drop policy if exists "settlements all" on public.settlements;
create policy "settlements all" on public.settlements for all to authenticated
  using (public.is_member(household_id)) with check (public.is_member(household_id));

drop policy if exists "rules all" on public.category_rules;
create policy "rules all" on public.category_rules for all to authenticated
  using (public.is_member(household_id)) with check (public.is_member(household_id));

-- Permessi espliciti per l'API (richiesti dai progetti Supabase recenti)
grant usage on schema public to authenticated;
grant select, update on public.households to authenticated;
grant select on public.members to authenticated;
grant select, insert, update, delete on public.receipts, public.settlements, public.category_rules to authenticated;
revoke all on function public.create_household(text, text, text) from public, anon;
revoke all on function public.join_household(text, text) from public, anon;
revoke all on function public.leave_household() from public, anon;
grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.create_household(text, text, text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;
grant execute on function public.leave_household() to authenticated;

-- Aggiornamenti in tempo reale tra i due telefoni
do $$ begin
  begin alter publication supabase_realtime add table public.receipts;    exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.settlements; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.households;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members;     exception when duplicate_object then null; end;
end $$;

-- v2: cambio e lista della spesa
-- Aggiornamento v2: eseguire PRIMA di pubblicare i file. Non elimina dati.
begin;
alter table public.receipts add column if not exists original_currency text not null default 'CHF';
alter table public.receipts add column if not exists original_total numeric(14,4);
alter table public.receipts add column if not exists fx_rate numeric(18,8) not null default 1;
alter table public.receipts add column if not exists fx_date date;
alter table public.receipts add column if not exists fx_source text;
-- Gli importi storici sono CHF solo per le case già in CHF.
-- Non convertire automaticamente case configurate in altre valute.
create table if not exists public.shopping_items (
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references public.households(id) on delete cascade,
 name text not null check (length(trim(name)) between 1 and 120),
 product_key text not null default '',
 unit text not null default 'pz' check (unit in ('pz','kg','l')),
 qty numeric(12,3) not null default 1 check (qty > 0),
 preferred_store text not null default '',
 done boolean not null default false,
 created_at timestamptz not null default now()
);
create index if not exists shopping_house_idx on public.shopping_items(household_id,created_at);
alter table public.shopping_items enable row level security;
drop policy if exists "shopping household only" on public.shopping_items;
create policy "shopping household only" on public.shopping_items for all to authenticated
 using (public.is_member(household_id)) with check (public.is_member(household_id));
grant select,insert,update,delete on public.shopping_items to authenticated;
do $$ begin
 begin alter publication supabase_realtime add table public.shopping_items; exception when duplicate_object then null; end;
end $$;
commit;
