-- ==========================================================
-- Meu Veículo — configuração do banco (Supabase)
-- Cole este arquivo inteiro em: Supabase > SQL Editor > New query > Run
-- ==========================================================

-- Uma linha por usuário e por tipo de dado ('veiculos' e 'abastecimentos').
create table if not exists public.app_data (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  key        text        not null,
  value      jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Segurança: cada usuário só enxerga e altera as PRÓPRIAS linhas.
alter table public.app_data enable row level security;

drop policy if exists "dados do proprio usuario" on public.app_data;
create policy "dados do proprio usuario"
  on public.app_data
  for all
  to authenticated
  using      (auth.uid() = user_id)
  with check (auth.uid() = user_id);
