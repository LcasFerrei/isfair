-- Dados de cada conta, para aparecerem em qualquer aparelho (src/lib/sync.ts).
-- Uma linha por tipo de dado: history, trips, wallets, wallet-tx, bookings, my-rates, currency.
-- Rode uma vez no Supabase: SQL Editor → cole tudo → Run. Pode rodar de novo sem problema.

create table if not exists public.user_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (char_length(key) between 1 and 32),
  value jsonb not null check (pg_column_size(value) < 2000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- A hora da mudança vem sempre do servidor: relógios de aparelhos diferentes não decidem qual versão vale
create or replace function public.user_data_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists user_data_touch on public.user_data;
create trigger user_data_touch
  before insert or update on public.user_data
  for each row execute function public.user_data_touch();

-- Cada pessoa só lê e grava as próprias linhas
alter table public.user_data enable row level security;

drop policy if exists "user_data: ler os próprios" on public.user_data;
create policy "user_data: ler os próprios" on public.user_data
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "user_data: criar os próprios" on public.user_data;
create policy "user_data: criar os próprios" on public.user_data
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "user_data: mudar os próprios" on public.user_data;
create policy "user_data: mudar os próprios" on public.user_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "user_data: apagar os próprios" on public.user_data;
create policy "user_data: apagar os próprios" on public.user_data
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;
-- Servidor (chave service_role, nunca no navegador): suporte e, no futuro, apagar a conta com os dados
grant select, insert, update, delete on public.user_data to service_role;
