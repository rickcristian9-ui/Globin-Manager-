-- GLOBIN MANAGER · cole no SQL Editor do Supabase (pode rodar mais de uma vez)
create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  roblox_id bigint not null unique,
  username text not null,
  display_name text,
  avatar_url text,
  rank_number int not null default 0 check (rank_number between 0 and 255),
  role_name text not null default 'Fora do grupo',
  role_tag text not null default '--',
  globincoins int not null default 0 check (globincoins >= 0),
  referral_code text not null unique,
  referred_by uuid references profiles(id),
  is_muted_until timestamptz,
  vip_until timestamptz,
  synced_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists verification_sessions (
  id uuid primary key default gen_random_uuid(),
  roblox_id bigint not null,
  username text not null,
  code text not null,
  ref text,
  expires_at timestamptz not null,
  verified boolean not null default false
);
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  channel_id text not null default 'geral',
  author_id uuid not null references profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  reply_to_id uuid references messages(id),
  is_pinned boolean not null default false,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists reactions (
  message_id uuid references messages(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  emoji text not null,
  primary key (message_id, user_id, emoji)
);
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null check (type in ('treino','recrutamento','evento','cdp')),
  starts_at timestamptz not null,
  duration_min int not null check (duration_min between 5 and 600),
  host_id uuid references profiles(id),
  description text not null default '',
  max_slots int check (max_slots > 0)
);
create table if not exists event_confirmations (
  event_id uuid references events(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  attended boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create table if not exists redeem_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  reward_type text not null check (reward_type in ('up_rank','globincoin','desconto')),
  reward_value int not null check (reward_value > 0),
  max_uses int not null check (max_uses > 0),
  current_uses int not null default 0,
  expires_at timestamptz,
  created_by uuid references profiles(id)
);
create table if not exists code_redemptions (
  id uuid primary key default gen_random_uuid(),
  code_id uuid not null references redeem_codes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  unique (code_id, user_id)
);
-- price_globin substitui price_brl: venda por dinheiro real fora do Roblox põe o grupo em risco
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  item_type text not null check (item_type in ('patente','divisao','vip','up_codigo','up_indicacao')),
  item_name text not null,
  item_ref text,
  price_globin int not null default 0 check (price_globin >= 0),
  status text not null default 'Pendente' check (status in ('Pendente','Aprovado','Entregue','Recusado')),
  discount_code text,
  created_at timestamptz not null default now()
);
create unique index if not exists orders_one_open on orders(user_id, item_type, coalesce(item_ref,'')) where status in ('Pendente','Aprovado');
create table if not exists action_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  target_roblox_id bigint,
  target_username text,
  action_type text not null,
  old_rank int,
  new_rank int,
  reason text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists system_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('regra','novidade','ajuda')),
  title text not null,
  body text not null,
  updated_at timestamptz not null default now()
);
create table if not exists forms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  fields jsonb not null,
  active boolean not null default true
);
create table if not exists form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references forms(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  answers jsonb not null,
  status text not null default 'Aberto' check (status in ('Aberto','Resolvido','Recusado')),
  created_at timestamptz not null default now()
);
create table if not exists cdp_lessons (id uuid primary key default gen_random_uuid(), title text not null, requirements text not null, position int not null default 0);
create table if not exists cdp_approvals (
  lesson_id uuid references cdp_lessons(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  approved_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  primary key (lesson_id, user_id)
);
create table if not exists accounts (
  profile_id uuid primary key references profiles(id) on delete cascade,
  email text not null unique,
  pass_hash text not null,
  created_at timestamptz not null default now()
);
alter table profiles add column if not exists special text[] not null default '{}';
alter table profiles add column if not exists discord_id text;
create unique index if not exists profiles_discord on profiles(discord_id) where discord_id is not null;
alter table profiles add column if not exists blocked boolean not null default false;
alter table profiles add column if not exists sessions_after timestamptz;
create table if not exists rank_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  rank int not null check (rank between 1 and 255),
  reason text not null,
  status text not null default 'Pendente' check (status in ('Pendente','Aprovada','Recusada')),
  created_at timestamptz not null default now()
);
create unique index if not exists one_pending_request on rank_requests(user_id) where status = 'Pendente';
-- level 0 = pedido de entrada
create table if not exists division_members (
  profile_id uuid references profiles(id) on delete cascade,
  division text not null check (division in ('BAC','BPE','BIP','CIE','CIGS')),
  level int not null default 0 check (level between 0 and 7),
  created_at timestamptz not null default now(),
  primary key (profile_id, division)
);
create table if not exists training_reports (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid references profiles(id) on delete set null,
  trainee_id uuid not null references profiles(id) on delete cascade,
  old_rank int not null, new_rank int not null,
  notes text not null,
  photo_path text not null,
  created_at timestamptz not null default now()
);
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id, name, public) values ('treinos', 'treinos', false) on conflict do nothing;
  end if;
end $$;
alter table training_reports add column if not exists status text not null default 'Pendente' check (status in ('Pendente','Aprovado','Recusado'));
create unique index if not exists one_pending_training on training_reports(trainee_id) where status = 'Pendente';
create table if not exists medals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  medal text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (user_id, medal)
);
create table if not exists shifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index if not exists one_open_shift on shifts(user_id) where ended_at is null;
create index if not exists i_shifts on shifts(started_at desc);
create table if not exists sanctions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null,
  reason text not null,
  issued_by uuid references profiles(id) on delete set null,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists rate_limits (key text primary key, hits int not null, reset_at timestamptz not null);

create index if not exists i_vs on verification_sessions(roblox_id, expires_at);
create index if not exists i_msg on messages(channel_id, created_at desc);
create index if not exists i_ev on events(starts_at);
create index if not exists i_logs on action_logs(created_at desc);
create index if not exists i_logs_t on action_logs(target_roblox_id);
create index if not exists i_notif on notifications(user_id, is_read, created_at desc);
create index if not exists i_orders on orders(user_id, created_at desc);
create index if not exists i_prof_name on profiles(lower(username));

create or replace function touch() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists t_prof on profiles;
create trigger t_prof before update on profiles for each row execute function touch();

create index if not exists i_prof_seen on profiles(last_seen_at desc);
create index if not exists i_prof_special on profiles using gin(special);
create index if not exists i_prof_ref on profiles(referred_by);
create index if not exists i_logs_type on action_logs(action_type, created_at desc);
create index if not exists i_msg_pin on messages(created_at desc) where is_pinned and not is_deleted;

-- logs imutáveis, inclusive para a service role
create or replace function forbid_change() returns trigger language plpgsql as $$ begin raise exception 'action_logs é imutável'; end $$;
drop trigger if exists t_logs on action_logs;
create trigger t_logs before update or delete on action_logs for each row execute function forbid_change();

create or replace function hit_rate(p_key text, p_max int, p_seconds int) returns boolean language plpgsql as $$
declare n int;
begin
  -- faxina ocasional para as tabelas temporárias não crescerem sem fim
  if random() < 0.01 then
    delete from rate_limits where reset_at < now();
    if to_regclass('verification_sessions') is not null then delete from verification_sessions where expires_at < now() - interval '1 day'; end if;
  end if;
  insert into rate_limits as r values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    hits = case when r.reset_at < now() then 1 else r.hits + 1 end,
    reset_at = case when r.reset_at < now() then excluded.reset_at else r.reset_at end
  returning hits into n;
  return n <= p_max;
end $$;

-- resgate atômico: trava a linha do código
create or replace function redeem(p_user uuid, p_code text) returns jsonb language plpgsql as $$
declare c redeem_codes;
begin
  select * into c from redeem_codes where code = upper(p_code) for update;
  if not found then raise exception 'Código inválido'; end if;
  if c.expires_at < now() then raise exception 'Código expirado'; end if;
  if c.current_uses >= c.max_uses then raise exception 'Código esgotado'; end if;
  if exists (select 1 from code_redemptions where code_id = c.id and user_id = p_user) then raise exception 'Você já usou este código'; end if;
  insert into code_redemptions(code_id, user_id) values (c.id, p_user);
  update redeem_codes set current_uses = current_uses + 1 where id = c.id;
  if c.reward_type = 'globincoin' then
    update profiles set globincoins = globincoins + c.reward_value where id = p_user;
  elsif c.reward_type = 'up_rank' then
    insert into orders(user_id, item_type, item_name, item_ref) values (p_user, 'up_codigo', 'UP por código ' || c.code, c.id::text);
  end if;
  return jsonb_build_object('type', c.reward_type, 'value', c.reward_value);
end $$;

-- compra atômica com desconto de uso único
create or replace function place_order(p_user uuid, p_type text, p_name text, p_ref text, p_price int, p_code text) returns orders language plpgsql as $$
declare o orders; final int := p_price; d record;
begin
  perform 1 from profiles where id = p_user for update;
  if coalesce(p_code, '') <> '' then
    select r.id, c.reward_value into d from code_redemptions r join redeem_codes c on c.id = r.code_id
      where r.user_id = p_user and c.code = upper(p_code) and c.reward_type = 'desconto' and r.used_at is null;
    if not found then raise exception 'Desconto não disponível (resgate o código antes)'; end if;
    final := p_price - (p_price * least(d.reward_value, 100) / 100);
    update code_redemptions set used_at = now() where id = d.id;
  end if;
  update profiles set globincoins = globincoins - final where id = p_user and globincoins >= final;
  if not found then raise exception 'GLOBINCOIN insuficiente'; end if;
  insert into orders(user_id, item_type, item_name, item_ref, price_globin, discount_code)
    values (p_user, p_type, p_name, p_ref, final, nullif(upper(p_code), '')) returning * into o;
  return o;
end $$;

create or replace function refund_order(p_order uuid) returns void language plpgsql as $$
declare o orders;
begin
  update orders set status = 'Recusado' where id = p_order and status in ('Pendente','Aprovado') returning * into o;
  if not found then raise exception 'Pedido já finalizado'; end if;
  update profiles set globincoins = globincoins + o.price_globin where id = o.user_id;
end $$;

create or replace function add_coins(p_users uuid[], p_amount int) returns void language sql as $$
  update profiles set globincoins = globincoins + greatest(p_amount, 0) where id = any(p_users);
$$;

create or replace view ranking with (security_invoker = true) as
select p.id, p.username, p.avatar_url, p.role_name, p.role_tag, p.rank_number,
  (select count(*) from event_confirmations c where c.user_id = p.id and c.attended)::int as presencas,
  (select count(*) from event_confirmations c join events e on e.id = c.event_id where c.user_id = p.id and c.attended and e.type = 'treino')::int as treinos,
  (select count(*) from profiles i where i.referred_by = p.id)::int as indicacoes,
  ((select count(*) from event_confirmations c where c.user_id = p.id and c.attended) * 10
   + (select count(*) from profiles i where i.referred_by = p.id) * 25
   + (select count(*) from cdp_approvals a where a.user_id = p.id) * 15)::int as pontos
from profiles p;

-- RLS: nenhum acesso direto pelo navegador (anon/authenticated). Todo acesso passa pelas API Routes,
-- que usam a service role e conferem a patente lida do banco a cada requisição.
do $$ declare t text; begin
  foreach t in array array['profiles','verification_sessions','messages','reactions','events','event_confirmations','redeem_codes','code_redemptions','orders','action_logs','notifications','system_settings','documents','forms','form_submissions','cdp_lessons','cdp_approvals','accounts','rank_requests','division_members','training_reports','medals','shifts','sanctions','rate_limits'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;
revoke all on ranking from anon, authenticated;
revoke execute on function hit_rate(text,int,int), redeem(uuid,text), place_order(uuid,text,text,text,int,text), refund_order(uuid), add_coins(uuid[],int) from public, anon, authenticated;
grant execute on function hit_rate(text,int,int), redeem(uuid,text), place_order(uuid,text,text,text,int,text), refund_order(uuid), add_coins(uuid[],int) to service_role;

insert into forms(slug, title, fields) values
 ('free-rank','Denúncia de Free Rank','[{"name":"acusado","label":"Nick do acusado","type":"text","required":true},{"name":"relato","label":"O que aconteceu","type":"textarea","required":true},{"name":"prova","label":"Link da prova","type":"text","required":false}]'),
 ('divisao','Alistamento em Divisão','[{"name":"divisao","label":"Divisão","type":"text","required":true},{"name":"motivo","label":"Por que quer entrar","type":"textarea","required":true}]'),
 ('recurso','Recurso de Rebaixamento','[{"name":"data","label":"Data do rebaixamento","type":"text","required":true},{"name":"defesa","label":"Sua defesa","type":"textarea","required":true}]'),
 ('transferencia','Transferir Patente','[{"name":"origem","label":"Conta ou grupo de origem","type":"text","required":true},{"name":"patente","label":"Patente que possuía","type":"text","required":true},{"name":"prova","label":"Link da prova","type":"text","required":true}]'),
 ('bugs','Bugs e Ideias','[{"name":"titulo","label":"Título","type":"text","required":true},{"name":"detalhe","label":"Detalhes","type":"textarea","required":true}]')
on conflict (slug) do nothing;
insert into documents(category, title, body)
select * from (values ('ajuda','Como usar o painel','## Começando\n- Use a barra de baixo para navegar.\n- Toque em **Sincronizar Patente** após ser promovido no jogo.'),
 ('regra','Regulamento Geral','## Conduta\n- Respeite a hierarquia.\n- Free rank é proibido.')) v(c,t,b)
where not exists (select 1 from documents);

-- o servidor (service_role) precisa de acesso explícito às tabelas
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
-- faz a API do Supabase enxergar as tabelas novas na hora
notify pgrst, 'reload schema';

-- ===== UP por código (grupo Exército Brasileiro) =====
create table if not exists up_codes (
  code text primary key,
  sigla text not null,
  target_roblox_id bigint,
  max_uses int not null default 1 check (max_uses between 1 and 500),
  uses int not null default 0,
  free boolean not null default false,
  revoked boolean not null default false,
  created_by text not null,
  created_by_id bigint,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table if not exists up_redemptions (
  id bigint generated always as identity primary key,
  code text not null references up_codes(code),
  roblox_id bigint not null,
  username text not null,
  old_rank text not null,
  new_rank text not null,
  status text not null default 'pendente' check (status in ('pendente','ok','falhou')),
  detail text not null default '',
  method text not null default '',
  ip text not null default '',
  created_at timestamptz not null default now()
);
-- um resgate em andamento por pessoa e um uso por pessoa em cada código
create unique index if not exists u_up_pending on up_redemptions(roblox_id) where status = 'pendente';
create unique index if not exists u_up_once on up_redemptions(code, roblox_id) where status <> 'falhou';
create table if not exists up_wl (
  roblox_id bigint primary key,
  username text not null,
  added_at timestamptz not null default now()
);

-- reserva o uso do código de forma atômica (trava, validade, limite e carência)
create or replace function up_claim(p_code text, p_roblox bigint, p_username text, p_old text, p_cdp_hours int, p_method text, p_ip text)
returns bigint language plpgsql as $$
declare c up_codes; last_at timestamptz; new_id bigint;
begin
  perform pg_advisory_xact_lock(p_roblox);
  update up_redemptions r set status = 'falhou', detail = 'expirou sem resposta' where r.roblox_id = p_roblox and r.status = 'pendente' and r.created_at < now() - interval '2 minutes';
  select * into c from up_codes where code = p_code for update;
  if not found or c.revoked then raise exception 'Código inválido ou revogado.'; end if;
  if c.expires_at < now() then raise exception 'Código expirado.'; end if;
  if c.target_roblox_id is not null and c.target_roblox_id <> p_roblox then raise exception 'Este código é de outro militar.'; end if;
  if exists (select 1 from up_redemptions r where r.code = p_code and r.roblox_id = p_roblox and r.status <> 'falhou') then raise exception 'Você já usou este código.'; end if;
  if (select count(*) from up_redemptions r where r.code = p_code and r.status <> 'falhou') >= c.max_uses then raise exception 'Código esgotado.'; end if;
  if exists (select 1 from up_redemptions r where r.roblox_id = p_roblox and r.status = 'pendente') then raise exception 'Já existe um UP em andamento.'; end if;
  if not c.free then
    select max(r.created_at) into last_at from up_redemptions r where r.roblox_id = p_roblox and r.status = 'ok';
    if last_at is not null and last_at + make_interval(hours => p_cdp_hours) > now() then
      raise exception 'Carência (CDP): liberado em % (horário de Brasília).', to_char((last_at + make_interval(hours => p_cdp_hours)) at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI');
    end if;
  end if;
  insert into up_redemptions(code, roblox_id, username, old_rank, new_rank, method, ip)
    values (p_code, p_roblox, p_username, p_old, c.sigla, p_method, p_ip) returning id into new_id;
  update up_codes set uses = uses + 1 where code = p_code;
  return new_id;
end $$;

create or replace function up_release(p_code text) returns void language sql as $$
  update up_codes set uses = greatest(uses - 1, 0) where code = p_code;
$$;
revoke execute on function up_release(text) from public, anon, authenticated;
grant execute on function up_release(text) to service_role;

alter table up_codes enable row level security;
alter table up_redemptions enable row level security;
alter table up_wl enable row level security;
revoke all on up_codes, up_redemptions, up_wl from anon, authenticated;
revoke execute on function up_claim(text,bigint,text,text,int,text,text) from public, anon, authenticated;
grant all on up_codes, up_redemptions, up_wl to service_role;
grant usage on all sequences in schema public to service_role;
grant execute on function up_claim(text,bigint,text,text,int,text,text) to service_role;
notify pgrst, 'reload schema';
