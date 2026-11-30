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
