-- Drop & Swap Ghana: database schema for Supabase (Postgres 15+)
-- Run once in the Supabase SQL editor (Dashboard > SQL editor > New query > paste > Run).
-- Safe to re-run: objects are created only if missing, and functions are replaced.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- Settings: points economy, editable by admins in the Admin page
-- ---------------------------------------------------------------
create table if not exists public.settings (
  key text primary key,
  value jsonb not null,
  note text
);
insert into public.settings (key, value, note) values
  ('points_per_garment_dropped', '5', 'Points a member earns for each garment confirmed at a hub'),
  ('points_per_swap_attended', '20', 'Points for attending a swap event, confirmed by the hub lead'),
  ('points_per_repair_job', '25', 'Points a tailor earns per repair job confirmed by a hub lead'),
  ('points_per_sale_maker', '50', 'Points a maker earns when a marketplace order is completed'),
  ('points_per_purchase_buyer', '10', 'Points a buyer earns when a marketplace order is completed'),
  ('ghs_per_point', '0.05', 'Value of one point as marketplace credit, in GHS (20 points = GHS 1)'),
  ('min_points_credit', '100', 'Smallest number of points that can be used as credit on an order'),
  ('max_credit_share', '0.5', 'Credit can pay at most this share of an order (0.5 = half)'),
  ('commission_rate', '0.10', 'Share of each completed sale the platform invoices the maker'),
  ('cash_redemption_enabled', 'false', 'Cash via MoMo stays off until the Fund Keeper confirms a budget and a legal check'),
  ('min_points_cash', '1000', 'Smallest cash redemption, in points'),
  ('monthly_cash_cap_points', '2000', 'Most points one person can cash out per calendar month')
on conflict (key) do nothing;

create or replace function public.setting_num(k text) returns numeric
language sql stable security definer set search_path = public as $$
  select (value #>> '{}')::numeric from public.settings where key = k
$$;

-- ---------------------------------------------------------------
-- Profiles (one per signed-up user)
-- ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  city text,
  role text not null default 'member' check (role in ('member','maker','hub_lead','director','admin')),
  hub_id uuid,
  member_code text unique not null default ('DS-' || upper(substr(encode(gen_random_bytes(4),'hex'),1,6))),
  momo_number text,
  created_at timestamptz not null default now()
);

create or replace function public.setting_bool(k text) returns boolean
language sql stable security definer set search_path = public as $$
  select (value #>> '{}')::boolean from public.settings where key = k
$$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'anon')
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$ select public.my_role() = 'admin' $$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$ select public.my_role() in ('admin','hub_lead','director') $$;

-- New sign-ups get a profile automatically
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, city)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name',''),
          new.raw_user_meta_data->>'phone',
          new.raw_user_meta_data->>'city')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Members cannot promote themselves
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null in the SQL editor and for the service role: allowed
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.hub_id := old.hub_id;
    new.member_code := old.member_code;
  end if;
  return new;
end $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();

-- ---------------------------------------------------------------
-- Hubs (drop, swap, repair, upcycle and training centres)
-- ---------------------------------------------------------------
create table if not exists public.hubs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  area text,
  landmark text,
  lat double precision,
  lng double precision,
  services text[] not null default '{}',
  hours text,
  whatsapp text,
  accepts text,
  director_name text,
  lead_name text,
  lead_id uuid references public.profiles(id),
  status text not null default 'pending' check (status in ('pending','live','paused')),
  verified_at date,
  created_at timestamptz not null default now()
);
alter table public.profiles drop constraint if exists profiles_hub_fk;
alter table public.profiles add constraint profiles_hub_fk foreign key (hub_id) references public.hubs(id) on delete set null;

-- Suggestions for new hubs from anyone signed in
create table if not exists public.hub_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null, city text not null, area text, landmark text, services text[] default '{}',
  hours text, host text, whatsapp text, accepts text, host_agreed boolean not null default false,
  status text not null default 'new' check (status in ('new','approved','rejected')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Makers (tailors, upcyclers, trainers) and their products
-- ---------------------------------------------------------------
create table if not exists public.makers (
  id uuid primary key references public.profiles(id) on delete cascade,
  business_name text not null,
  kind text not null check (kind in ('Tailor','Upcycler','Trainer','Organisation')),
  city text not null,
  area text,
  hub_id uuid references public.hubs(id) on delete set null,
  bio text,
  skills text,
  whatsapp text,
  momo_number text,
  link text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create or replace function public.guard_maker() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then new.approved := false; else new.approved := old.approved; end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_maker on public.makers;
create trigger guard_maker before insert or update on public.makers for each row execute function public.guard_maker();

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null references public.makers(id) on delete cascade,
  title text not null,
  description text,
  category text not null check (category in ('Bags','Clothing','Accessories','Home','Kids','Repairs','Other')),
  materials text,
  price_ghs numeric(10,2) not null check (price_ghs > 0),
  quantity int not null default 1 check (quantity >= 0),
  city text not null,
  hub_id uuid references public.hubs(id) on delete set null,
  image_paths text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','live','sold_out','hidden')),
  created_at timestamptz not null default now()
);
create or replace function public.guard_product() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'live' and not exists (select 1 from public.makers m where m.id = new.maker_id and m.approved) then
    raise exception 'Your maker profile must be approved before products go live';
  end if;
  return new;
end $$;
drop trigger if exists guard_product on public.products;
create trigger guard_product before insert or update on public.products for each row execute function public.guard_product();

-- ---------------------------------------------------------------
-- Orders (buyer requests; maker accepts; paid to maker by MoMo or on pickup)
-- ---------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  buyer_id uuid not null references public.profiles(id),
  maker_id uuid not null references public.makers(id),
  quantity int not null default 1 check (quantity > 0),
  unit_price_ghs numeric(10,2) not null,
  points_used int not null default 0 check (points_used >= 0),
  credit_ghs numeric(10,2) not null default 0,
  pickup text,
  note text,
  status text not null default 'requested' check (status in ('requested','accepted','declined','completed','cancelled')),
  commission_ghs numeric(10,2) not null default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- ---------------------------------------------------------------
-- Points ledger: the only source of truth for balances
-- ---------------------------------------------------------------
create table if not exists public.points_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  points int not null,
  reason text not null,
  hub_id uuid references public.hubs(id),
  order_id uuid references public.orders(id),
  redemption_id uuid,
  garments int,
  confirmed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create or replace view public.my_points with (security_invoker = true) as
  select user_id, coalesce(sum(points),0)::int as balance,
         coalesce(sum(points) filter (where points > 0),0)::int as earned
  from public.points_ledger group by user_id;

create or replace function public.balance_of(u uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(points),0)::int from public.points_ledger where user_id = u
$$;

-- Rewards catalogue and redemptions
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null check (kind in ('voucher','perk','cash')),
  points_cost int not null check (points_cost > 0),
  sponsor text,
  description text,
  stock int,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reward_id uuid references public.rewards(id),
  kind text not null check (kind in ('voucher','perk','cash')),
  points int not null check (points > 0),
  details text,
  status text not null default 'requested' check (status in ('requested','fulfilled','rejected')),
  handled_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);

-- Swap events and impact logs
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null, event_date date not null, time_text text, city text not null,
  hub_id uuid references public.hubs(id) on delete set null, venue text not null, details text, contact text,
  created_at timestamptz not null default now()
);
create table if not exists public.impact_logs (
  id uuid primary key default gen_random_uuid(),
  log_date date not null default current_date,
  kind text not null check (kind in ('dropped','swapped','repaired','remade','people')),
  count int not null check (count > 0),
  city text not null,
  hub_id uuid references public.hubs(id) on delete set null,
  note text,
  logged_by uuid default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Functions that change points or orders (all checks happen here)
-- ---------------------------------------------------------------

-- Hub lead or admin confirms an activity for a member, found by member code
create or replace function public.award_points(p_member_code text, p_reason text, p_garments int default null, p_hub uuid default null)
returns int language plpgsql security definer set search_path = public as $$
declare u uuid; pts int; me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.role not in ('admin','hub_lead') then raise exception 'Only hub leads and admins can confirm points'; end if;
  select id into u from public.profiles where member_code = upper(trim(p_member_code));
  if u is null then raise exception 'No member with that code'; end if;
  if u = me.id then raise exception 'You cannot award points to yourself'; end if;
  pts := case p_reason
    when 'dropped' then coalesce(p_garments,0) * public.setting_num('points_per_garment_dropped')
    when 'swap' then public.setting_num('points_per_swap_attended')
    when 'repair' then coalesce(p_garments,1) * public.setting_num('points_per_repair_job')
    else null end;
  if pts is null or pts <= 0 then raise exception 'Choose dropped (with garments), swap or repair'; end if;
  if p_reason = 'dropped' and (p_garments is null or p_garments < 1 or p_garments > 200) then raise exception 'Garments must be between 1 and 200'; end if;
  insert into public.points_ledger (user_id, points, reason, hub_id, garments, confirmed_by)
    values (u, pts, p_reason, coalesce(p_hub, me.hub_id), p_garments, me.id);
  if p_reason in ('dropped','repair') then
    insert into public.impact_logs (kind, count, city, hub_id, note)
      values (case when p_reason='dropped' then 'dropped' else 'repaired' end, coalesce(p_garments,1),
              coalesce((select city from public.hubs where id = coalesce(p_hub, me.hub_id)), coalesce(me.city,'Other')),
              coalesce(p_hub, me.hub_id), 'Confirmed with member ' || upper(trim(p_member_code)));
  end if;
  return pts;
end $$;

-- Buyer places an order request, optionally using points as credit
create or replace function public.place_order(p_product uuid, p_quantity int, p_points int, p_pickup text, p_note text)
returns uuid language plpgsql security definer set search_path = public as $$
declare pr public.products; total numeric; credit numeric; oid uuid; bal int;
begin
  if auth.uid() is null then raise exception 'Kindly sign in first'; end if;
  select * into pr from public.products where id = p_product and status = 'live' for update;
  if pr.id is null then raise exception 'This product is not available'; end if;
  if pr.maker_id = auth.uid() then raise exception 'You cannot order your own product'; end if;
  if p_quantity < 1 or p_quantity > pr.quantity then raise exception 'Only % left', pr.quantity; end if;
  total := pr.price_ghs * p_quantity;
  p_points := coalesce(p_points,0);
  if p_points > 0 then
    if p_points < public.setting_num('min_points_credit') then raise exception 'Use at least % points', public.setting_num('min_points_credit'); end if;
    bal := public.balance_of(auth.uid());
    if p_points > bal then raise exception 'You have % points', bal; end if;
    credit := round(p_points * public.setting_num('ghs_per_point'), 2);
    if credit > total * public.setting_num('max_credit_share') then raise exception 'Points can pay at most half of this order'; end if;
  else credit := 0; end if;
  insert into public.orders (product_id, buyer_id, maker_id, quantity, unit_price_ghs, points_used, credit_ghs, pickup, note)
    values (pr.id, auth.uid(), pr.maker_id, p_quantity, pr.price_ghs, p_points, credit, p_pickup, p_note) returning id into oid;
  if p_points > 0 then
    insert into public.points_ledger (user_id, points, reason, order_id) values (auth.uid(), -p_points, 'order_credit', oid);
  end if;
  return oid;
end $$;

-- Maker accepts, declines or completes; buyer can cancel a request
create or replace function public.update_order(p_order uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then raise exception 'Order not found'; end if;
  if p_status = 'cancelled' then
    if o.buyer_id <> auth.uid() or o.status <> 'requested' then raise exception 'Only the buyer can cancel a request that is not yet accepted'; end if;
  elsif p_status in ('accepted','declined') then
    if o.maker_id <> auth.uid() or o.status <> 'requested' then raise exception 'Only the maker can accept or decline a new request'; end if;
  elsif p_status = 'completed' then
    if not (o.maker_id = auth.uid() or public.is_admin()) or o.status <> 'accepted' then raise exception 'Only the maker can complete an accepted order'; end if;
  else raise exception 'Unknown status'; end if;

  if p_status in ('cancelled','declined') and o.points_used > 0 then
    insert into public.points_ledger (user_id, points, reason, order_id) values (o.buyer_id, o.points_used, 'order_refund', o.id);
  end if;
  if p_status = 'accepted' then
    update public.products set quantity = quantity - o.quantity,
      status = case when quantity - o.quantity <= 0 then 'sold_out' else status end
      where id = o.product_id and quantity >= o.quantity;
    if not found then raise exception 'Not enough stock left'; end if;
  end if;
  if p_status = 'completed' then
    update public.orders set commission_ghs = round(o.unit_price_ghs * o.quantity * public.setting_num('commission_rate'), 2), completed_at = now() where id = o.id;
    insert into public.points_ledger (user_id, points, reason, order_id) values
      (o.maker_id, public.setting_num('points_per_sale_maker'), 'sale', o.id),
      (o.buyer_id, public.setting_num('points_per_purchase_buyer'), 'purchase', o.id);
    insert into public.impact_logs (kind, count, city, note)
      values ('remade', o.quantity, coalesce((select city from public.products where id = o.product_id),'Other'), 'Marketplace sale');
  end if;
  update public.orders set status = p_status where id = o.id;
end $$;

-- Member asks to redeem points for a reward or cash
create or replace function public.request_redemption(p_reward uuid, p_kind text, p_points int, p_details text)
returns uuid language plpgsql security definer set search_path = public as $$
declare r public.rewards; rew uuid; rid uuid; bal int; cost int; month_cash int;
begin
  if auth.uid() is null then raise exception 'Kindly sign in first'; end if;
  bal := public.balance_of(auth.uid());
  if p_kind = 'cash' then
    if not coalesce(public.setting_bool('cash_redemption_enabled'), false) then
      raise exception 'Cash redemption is not open yet';
    end if;
    cost := p_points;
    if cost < public.setting_num('min_points_cash') then raise exception 'Cash out at least % points', public.setting_num('min_points_cash'); end if;
    select coalesce(sum(points),0) into month_cash from public.redemptions
      where user_id = auth.uid() and kind = 'cash' and status <> 'rejected' and date_trunc('month', created_at) = date_trunc('month', now());
    if month_cash + cost > public.setting_num('monthly_cash_cap_points') then raise exception 'Monthly cash limit reached'; end if;
    if coalesce(p_details,'') = '' then raise exception 'Add your MoMo number'; end if;
  else
    select * into r from public.rewards where id = p_reward and active and kind = p_kind;
    if r.id is null then raise exception 'This reward is not available'; end if;
    if r.stock is not null and r.stock < 1 then raise exception 'This reward is out of stock'; end if;
    cost := r.points_cost; rew := r.id;
    if r.stock is not null then update public.rewards set stock = stock - 1 where id = r.id; end if;
  end if;
  if cost > bal then raise exception 'You have % points', bal; end if;
  insert into public.redemptions (user_id, reward_id, kind, points, details) values (auth.uid(), rew, p_kind, cost, p_details) returning id into rid;
  insert into public.points_ledger (user_id, points, reason, redemption_id) values (auth.uid(), -cost, 'redeemed', rid);
  return rid;
end $$;

-- Admin fulfils or rejects a redemption (rejection refunds the points)
create or replace function public.handle_redemption(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare d public.redemptions;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select * into d from public.redemptions where id = p_id for update;
  if d.status <> 'requested' then raise exception 'Already handled'; end if;
  if p_status = 'rejected' then
    insert into public.points_ledger (user_id, points, reason, redemption_id) values (d.user_id, d.points, 'redemption_refund', d.id);
    if d.reward_id is not null then update public.rewards set stock = stock + 1 where id = d.reward_id and stock is not null; end if;
  elsif p_status <> 'fulfilled' then raise exception 'Unknown status'; end if;
  update public.redemptions set status = p_status, handled_by = auth.uid(), handled_at = now() where id = d.id;
end $$;

-- Admin approves a hub suggestion into a live hub
create or replace function public.approve_suggestion(p_id uuid, p_lat double precision, p_lng double precision, p_director text, p_lead text)
returns uuid language plpgsql security definer set search_path = public as $$
declare s public.hub_suggestions; hid uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select * into s from public.hub_suggestions where id = p_id and status = 'new';
  if s.id is null then raise exception 'Suggestion not found'; end if;
  insert into public.hubs (name, city, area, landmark, lat, lng, services, hours, whatsapp, accepts, director_name, lead_name, status, verified_at)
    values (s.name, s.city, s.area, s.landmark, p_lat, p_lng, s.services, s.hours, s.whatsapp, s.accepts, nullif(p_director,''), nullif(p_lead,''), 'live', current_date)
    returning id into hid;
  update public.hub_suggestions set status = 'approved' where id = s.id;
  return hid;
end $$;

-- Public numbers for the Impact page
create or replace view public.impact_totals as
  select kind, city, sum(count)::int as total from public.impact_logs group by kind, city;

-- Settlement per maker: commission they owe minus credit the platform owes them
create or replace view public.maker_settlements with (security_invoker = true) as
  select maker_id,
         count(*) filter (where status='completed')::int as sales,
         coalesce(sum(unit_price_ghs*quantity) filter (where status='completed'),0) as gross_ghs,
         coalesce(sum(commission_ghs) filter (where status='completed'),0) as commission_ghs,
         coalesce(sum(credit_ghs) filter (where status='completed'),0) as credit_owed_ghs,
         coalesce(sum(commission_ghs - credit_ghs) filter (where status='completed'),0) as net_due_ghs
  from public.orders group by maker_id;

-- ---------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------
alter table public.settings enable row level security;
alter table public.profiles enable row level security;
alter table public.hubs enable row level security;
alter table public.hub_suggestions enable row level security;
alter table public.makers enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.points_ledger enable row level security;
alter table public.rewards enable row level security;
alter table public.redemptions enable row level security;
alter table public.events enable row level security;
alter table public.impact_logs enable row level security;

do $$ declare t text; begin
  for t in select unnest(array['settings','profiles','hubs','hub_suggestions','makers','products','orders','points_ledger','rewards','redemptions','events','impact_logs']) loop
    execute format('drop policy if exists "read" on public.%I', t);
    execute format('drop policy if exists "write" on public.%I', t);
    execute format('drop policy if exists "insert" on public.%I', t);
    execute format('drop policy if exists "update" on public.%I', t);
    execute format('drop policy if exists "delete" on public.%I', t);
  end loop; end $$;

create policy "read" on public.settings for select using (true);
create policy "write" on public.settings for all using (public.is_admin()) with check (public.is_admin());

create policy "read" on public.profiles for select using (id = auth.uid() or public.is_staff()
  or exists (select 1 from public.orders o where o.maker_id = auth.uid() and o.buyer_id = profiles.id));
create policy "update" on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

create policy "read" on public.hubs for select using (status = 'live' or public.is_staff());
create policy "write" on public.hubs for all using (public.is_admin()) with check (public.is_admin());

create policy "read" on public.hub_suggestions for select using (user_id = auth.uid() or public.is_admin());
create policy "insert" on public.hub_suggestions for insert with check (user_id = auth.uid());
create policy "update" on public.hub_suggestions for update using (public.is_admin());

create policy "read" on public.makers for select using (approved or id = auth.uid() or public.is_staff());
create policy "insert" on public.makers for insert with check (id = auth.uid());
create policy "update" on public.makers for update using (id = auth.uid() or public.is_admin());
create policy "delete" on public.makers for delete using (public.is_admin());

create policy "read" on public.products for select using (
  (status in ('live','sold_out') and exists (select 1 from public.makers m where m.id = maker_id and m.approved))
  or maker_id = auth.uid() or public.is_staff());
create policy "insert" on public.products for insert with check (maker_id = auth.uid());
create policy "update" on public.products for update using (maker_id = auth.uid() or public.is_admin());
create policy "delete" on public.products for delete using (maker_id = auth.uid() or public.is_admin());

create policy "read" on public.orders for select using (buyer_id = auth.uid() or maker_id = auth.uid() or public.is_admin());

create policy "read" on public.points_ledger for select using (user_id = auth.uid() or public.is_staff());

create policy "read" on public.rewards for select using (active or public.is_admin());
create policy "write" on public.rewards for all using (public.is_admin()) with check (public.is_admin());

create policy "read" on public.redemptions for select using (user_id = auth.uid() or public.is_admin());

create policy "read" on public.events for select using (true);
create policy "write" on public.events for all using (public.is_staff()) with check (public.is_staff());

create policy "read" on public.impact_logs for select using (true);
create policy "insert" on public.impact_logs for insert with check (public.is_staff());
create policy "delete" on public.impact_logs for delete using (public.is_admin());

-- Table access for the website (row level security above still decides which rows)
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.hubs, public.makers, public.products, public.rewards, public.events, public.impact_logs to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Functions callable by signed-in users only
revoke execute on function public.award_points(text,text,int,uuid) from public, anon;
revoke execute on function public.place_order(uuid,int,int,text,text) from public, anon;
revoke execute on function public.update_order(uuid,text) from public, anon;
revoke execute on function public.request_redemption(uuid,text,int,text) from public, anon;
revoke execute on function public.handle_redemption(uuid,text) from public, anon;
revoke execute on function public.approve_suggestion(uuid,double precision,double precision,text,text) from public, anon;
grant execute on function public.award_points(text,text,int,uuid) to authenticated;
grant execute on function public.place_order(uuid,int,int,text,text) to authenticated;
grant execute on function public.update_order(uuid,text) to authenticated;
grant execute on function public.request_redemption(uuid,text,int,text) to authenticated;
grant execute on function public.handle_redemption(uuid,text) to authenticated;
grant execute on function public.approve_suggestion(uuid,double precision,double precision,text,text) to authenticated;
grant select on public.impact_totals to anon, authenticated;
grant select on public.my_points, public.maker_settlements to authenticated;

-- ---------------------------------------------------------------
-- Storage for product photos (public bucket; each maker writes only their own folder)
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('products','products', true) on conflict (id) do nothing;
drop policy if exists "maker uploads own" on storage.objects;
create policy "maker uploads own" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "maker deletes own" on storage.objects;
create policy "maker deletes own" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and (storage.foldername(name))[1] = auth.uid()::text);
