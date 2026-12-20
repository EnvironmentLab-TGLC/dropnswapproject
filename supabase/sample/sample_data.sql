-- Drop & Swap Ghana: SAMPLE DATA to show how the platform works.
-- Everything here is fictional and labelled "Sample". Remove it all before launch with remove_sample_data.sql.
-- Run in Supabase: SQL editor > New query > paste > Run. Safe to run twice (it removes old sample data first).
--
-- Sample people can sign in so you can demo each role. Change the password on the next line before running.
-- Emails end in @dropswap.test, which can never receive mail.

-- helper that removes sample data (also used by remove_sample_data.sql)
create or replace function public.remove_sample_data() returns void
language plpgsql security definer set search_path = public, auth as $$
declare sample_users uuid[]; sample_orders uuid[];
begin
  select coalesce(array_agg(id), '{}') into sample_users from auth.users where email like '%@dropswap.test';
  select coalesce(array_agg(id), '{}') into sample_orders from public.orders
    where buyer_id = any(sample_users) or maker_id = any(sample_users) or product_id in (select id from public.products where title like 'Sample:%');
  delete from public.points_ledger where user_id = any(sample_users) or order_id = any(sample_orders)
    or redemption_id in (select id from public.redemptions where reward_id in (select id from public.rewards where title like 'Sample:%'));
  delete from public.orders where id = any(sample_orders);
  delete from public.redemptions where user_id = any(sample_users) or reward_id in (select id from public.rewards where title like 'Sample:%');
  delete from public.impact_logs where note = 'Sample' or logged_by = any(sample_users);
  delete from public.events where title like 'Sample%';
  delete from public.hub_suggestions where user_id = any(sample_users) or name like 'Sample:%';
  delete from public.products where maker_id = any(sample_users) or title like 'Sample:%';
  delete from public.makers where id = any(sample_users);
  delete from public.rewards where title like 'Sample:%';
  update public.profiles set hub_id = null where hub_id in (select id from public.hubs where name like 'Sample hub:%');
  delete from public.hubs where name like 'Sample hub:%';
  delete from auth.identities where user_id = any(sample_users);
  delete from auth.users where id = any(sample_users);
end $$;
revoke execute on function public.remove_sample_data() from public, anon, authenticated;


do $$
declare
  demo_password text := 'ChangeMe-Demo-2026';   -- change this, then share it only with the people running the demo
  u_ama uuid := '0a000000-0000-4000-8000-000000000001';
  u_kwame uuid := '0a000000-0000-4000-8000-000000000002';
  u_kofi uuid := '0a000000-0000-4000-8000-000000000003';
  u_adwoa uuid := '0a000000-0000-4000-8000-000000000004';
  u_esi uuid := '0a000000-0000-4000-8000-000000000005';
  u_efua uuid := '0a000000-0000-4000-8000-000000000006';
  h_accra uuid := '0b000000-0000-4000-8000-000000000001';
  h_kumasi uuid := '0b000000-0000-4000-8000-000000000002';
  h_tak uuid := '0b000000-0000-4000-8000-000000000003';
  h_cape uuid := '0b000000-0000-4000-8000-000000000004';
  h_kof uuid := '0b000000-0000-4000-8000-000000000005';
  p_jacket uuid := '0c000000-0000-4000-8000-000000000001';
  p_tote uuid := '0c000000-0000-4000-8000-000000000002';
  p_shopper uuid := '0c000000-0000-4000-8000-000000000003';
  p_repair uuid := '0c000000-0000-4000-8000-000000000004';
  p_kids uuid := '0c000000-0000-4000-8000-000000000005';
  p_cap uuid := '0c000000-0000-4000-8000-000000000006';
  o1 uuid := '0d000000-0000-4000-8000-000000000001';
  o2 uuid := '0d000000-0000-4000-8000-000000000002';
  o3 uuid := '0d000000-0000-4000-8000-000000000003';
  r_air uuid := '0e000000-0000-4000-8000-000000000001';
  r_ws uuid := '0e000000-0000-4000-8000-000000000002';
  r_early uuid := '0e000000-0000-4000-8000-000000000003';
  rd uuid := '0f000000-0000-4000-8000-000000000001';
  rec record;
begin
  -- start clean
  perform public.remove_sample_data();

  -- 1. Sample people (auth accounts; the profile row is created by the sign-up trigger)
  for rec in select * from (values
    (u_ama,   'ama@dropswap.test',   'Ama Mensah (sample member)', '0240000001', 'Accra'),
    (u_kwame, 'kwame@dropswap.test', 'Kwame Boateng (sample member)', '0240000002', 'Kumasi'),
    (u_kofi,  'kofi@dropswap.test',  'Kofi Asante (sample maker)', '0240000003', 'Accra'),
    (u_adwoa, 'adwoa@dropswap.test', 'Adwoa Owusu (sample tailor)', '0240000004', 'Kumasi'),
    (u_esi,   'esi@dropswap.test',   'Esi Quaye (sample maker, awaiting approval)', '0240000005', 'Cape Coast'),
    (u_efua,  'efua@dropswap.test',  'Efua Darko (sample hub lead)', '0240000006', 'Accra')
  ) as t(id, email, name, phone, city) loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', rec.id, 'authenticated', 'authenticated', rec.email,
      crypt(demo_password, gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', rec.name, 'phone', rec.phone, 'city', rec.city),
      now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), rec.id, rec.id::text, 'email', jsonb_build_object('sub', rec.id::text, 'email', rec.email, 'email_verified', true), now(), now(), now());
  end loop;
  update public.profiles set member_code = 'DS-SAMAMA' where id = u_ama;
  update public.profiles set member_code = 'DS-SAMKWA' where id = u_kwame;
  update public.profiles set member_code = 'DS-SAMKOF' where id = u_kofi;
  update public.profiles set member_code = 'DS-SAMADW' where id = u_adwoa;
  update public.profiles set member_code = 'DS-SAMESI' where id = u_esi;
  update public.profiles set member_code = 'DS-SAMEFU' where id = u_efua;

  -- 2. Sample hubs (locations are approximate city centres; directors and leads not yet appointed)
  insert into public.hubs (id, name, city, area, landmark, lat, lng, services, hours, accepts, director_name, lead_name, status, verified_at, image_url) values
    (h_accra,  'Sample hub: Accra',      'Accra',      'Adabraka',      'Sample landmark', 5.5600, -0.2057, '{drop,swap,repair}',   'Saturdays, 9 am to 1 pm', 'Clean, dry clothes, shoes and bags. Damaged items go to repair or upcycling.', null, 'Efua Darko (sample)', 'live', current_date, 'assets/img/city-accra-800.webp'),
    (h_kumasi, 'Sample hub: Kumasi',     'Kumasi',     'Adum',          'Sample landmark', 6.6930, -1.6240, '{drop,swap}',          'Saturdays, 10 am to 2 pm', 'Clean, dry clothes for swapping. Damaged pieces go to a tailor.', null, null, 'live', current_date, 'assets/img/city-kumasi-800.webp'),
    (h_tak,    'Sample hub: Takoradi',   'Takoradi',   'Market Circle', 'Sample landmark', 4.8980, -1.7570, '{drop,swap,upcycle}',  'Fridays, 3 pm to 6 pm', 'Clothes, shoes and bags. Torn denim welcome for upcycling.', null, null, 'live', current_date, 'assets/img/city-takoradi-800.webp'),
    (h_cape,   'Sample hub: Cape Coast', 'Cape Coast', 'Kotokuraba',    'Sample landmark', 5.1060, -1.2450, '{drop,swap,training}', 'Saturdays, 9 am to 12 noon', 'Clean clothes. Monthly repair class for students.', null, null, 'live', current_date, 'assets/img/city-cape-coast-800.webp'),
    (h_kof,    'Sample hub: Koforidua',  'Koforidua',  'Central',       'Sample landmark', 6.0910, -0.2590, '{drop,repair,upcycle}', 'Wednesdays and Saturdays, 9 am to 1 pm', 'Clothes for repair and upcycling.', null, null, 'live', current_date, 'assets/img/city-koforidua-800.webp');
  update public.profiles set role = 'hub_lead', hub_id = h_accra where id = u_efua;

  -- 3. Makers (two approved, one waiting so the admin queue has something to approve)
  insert into public.makers (id, business_name, kind, city, area, hub_id, bio, skills, whatsapp, momo_number, approved) values
    (u_kofi,  'Sample: Kofi Denim Remakes', 'Upcycler', 'Accra',      'Adabraka',  h_accra,  'Bags, jackets and caps from old jeans and wax print offcuts.', 'Patchwork, bags, alterations', '0240000003', '0240000003', true),
    (u_adwoa, 'Sample: Adum Alterations',   'Tailor',   'Kumasi',     'Adum',      h_kumasi, 'Repairs, hems and zips while you wait.', 'Repairs, zips, hems', '0240000004', '0240000004', true),
    (u_esi,   'Sample: Esi Kids Corner',    'Upcycler', 'Cape Coast', 'Kotokuraba', h_cape,  'Children''s clothes remade from adult shirts.', 'Kids clothing', '0240000005', '0240000005', false);
  update public.profiles set role = 'maker' where id in (u_kofi, u_adwoa, u_esi);

  -- 4. Products (photos are the site's own illustrations)
  insert into public.products (id, maker_id, title, description, category, materials, price_ghs, quantity, city, hub_id, image_paths, status) values
    (p_jacket,  u_kofi,  'Sample: Patchwork denim jacket', 'One of a kind. Denim from two rescued jackets with wax print panels.', 'Clothing', 'Two old jackets, wax print offcuts', 350, 1, 'Accra', h_accra, '{assets/img/route-upcycle-800.webp}', 'live'),
    (p_tote,    u_kofi,  'Sample: Denim and wax print tote', 'Strong tote with an inside pocket. Holds a laptop.', 'Bags', 'Old jeans, wax print lining', 120, 4, 'Accra', h_accra, '{assets/img/sell-maker-800.webp}', 'live'),
    (p_shopper, u_kofi,  'Sample: Fold-away shopper bag', 'Light shopper that folds into its own pocket.', 'Bags', 'Rescued cotton and denim', 80, 6, 'Accra', h_accra, '{assets/img/market-workshop-800.webp}', 'live'),
    (p_repair,  u_adwoa, 'Sample: Zip and hem repair', 'Bring the garment to the Kumasi sample hub on Saturday.', 'Repairs', '', 25, 20, 'Kumasi', h_kumasi, '{assets/img/route-repair-800.webp}', 'live'),
    (p_cap,     u_kofi,  'Sample: Denim bucket hat', 'Draft listing: only the maker can see it.', 'Accessories', 'Denim offcuts', 60, 3, 'Accra', h_accra, '{assets/img/route-swap-800.webp}', 'draft');
  -- (a product from the maker awaiting approval stays a draft)
  insert into public.products (id, maker_id, title, description, category, materials, price_ghs, quantity, city, hub_id, image_paths, status) values
    (p_kids, u_esi, 'Sample: Children''s shirt dress', 'Made from an adult cotton shirt.', 'Kids', 'Adult cotton shirt', 70, 2, 'Cape Coast', h_cape, '{assets/img/join-lab-800.webp}', 'draft');

  -- 5. Points earned at hubs (each confirmed by the sample hub lead)
  insert into public.points_ledger (user_id, points, reason, hub_id, garments, confirmed_by, created_at) values
    (u_ama,   150, 'dropped', h_accra, 30, u_efua, now() - interval '14 days'),
    (u_ama,    20, 'swap',    h_accra, null, u_efua, now() - interval '7 days'),
    (u_ama,    90, 'dropped', h_accra, 18, u_efua, now() - interval '3 days'),
    (u_ama,   200, 'dropped', h_accra, 40, u_efua, now() - interval '1 day'),
    (u_kwame, 110, 'dropped', h_kumasi, 22, u_efua, now() - interval '10 days'),
    (u_kwame,  20, 'swap',    h_kumasi, null, u_efua, now() - interval '7 days'),
    (u_adwoa, 100, 'repair',  h_kumasi, 4, u_efua, now() - interval '6 days');

  -- 6. Orders: one new request, one accepted, one completed with points credit
  insert into public.orders (id, product_id, buyer_id, maker_id, quantity, unit_price_ghs, points_used, credit_ghs, pickup, note, status, commission_ghs, created_at, completed_at) values
    (o1, p_tote,    u_ama,   u_kofi,  1, 120, 0,   0,  'Sample hub: Accra', 'Blue lining please', 'requested', 0, now() - interval '1 day', null),
    (o2, p_shopper, u_kwame, u_kofi,  1, 80,  0,   0,  'Arrange with the maker', '', 'accepted', 0, now() - interval '2 days', null),
    (o3, p_repair,  u_ama,   u_adwoa, 2, 25,  200, 10, 'Sample hub: Kumasi', 'Two zips', 'completed', 5, now() - interval '5 days', now() - interval '4 days');
  update public.products set quantity = quantity - 1 where id = p_shopper;
  update public.products set quantity = quantity - 2 where id = p_repair;
  insert into public.points_ledger (user_id, points, reason, order_id, created_at) values
    (u_ama,  -200, 'order_credit', o3, now() - interval '5 days'),
    (u_adwoa,  50, 'sale',         o3, now() - interval '4 days'),
    (u_ama,    10, 'purchase',     o3, now() - interval '4 days');

  -- 7. Rewards and one redemption waiting for the admin
  insert into public.rewards (id, title, kind, points_cost, sponsor, description, stock) values
    (r_air,   'Sample: GHS 5 airtime',              'voucher', 120, 'Sponsor to be confirmed', 'MTN, Telecel or AirtelTigo', 50),
    (r_ws,    'Sample: Free seat at a repair workshop', 'perk', 150, null, 'Learn hems, buttons and zips', null),
    (r_early, 'Sample: Early entry to the next swap',   'perk',  60, null, 'First 30 minutes before the doors open', null);
  insert into public.redemptions (id, user_id, reward_id, kind, points, details, created_at) values
    (rd, u_kwame, r_air, 'voucher', 120, 'MTN 0240000002', now() - interval '1 day');
  update public.rewards set stock = stock - 1 where id = r_air;
  insert into public.points_ledger (user_id, points, reason, redemption_id, created_at) values (u_kwame, -120, 'redeemed', rd, now() - interval '1 day');

  -- 8. Swap events: two coming up, one held
  insert into public.events (title, event_date, time_text, city, hub_id, venue, details, contact) values
    ('Sample swap: school uniforms and children''s clothes', current_date + 34, '10 am to 2 pm', 'Accra', h_accra, 'Sample hub: Accra', 'Bring up to 10 clean items.', 'Efua (sample), 0240000006'),
    ('Sample swap: Kumasi New Year swap', current_date + 20, '9 am to 1 pm', 'Kumasi', h_kumasi, 'Sample hub: Kumasi', 'Adults and children.', ''),
    ('Sample swap: Accra launch swap', current_date - 8, '10 am to 1 pm', 'Accra', h_accra, 'Sample hub: Accra', '', '');

  -- 9. Impact counts (marked "Sample" in the note so they can be removed)
  insert into public.impact_logs (log_date, kind, count, city, hub_id, note, logged_by) values
    (current_date - 14, 'dropped', 30, 'Accra',  h_accra,  'Sample', u_efua),
    (current_date - 8,  'swapped', 64, 'Accra',  h_accra,  'Sample', u_efua),
    (current_date - 8,  'people',  85, 'Accra',  h_accra,  'Sample', u_efua),
    (current_date - 3,  'dropped', 18, 'Accra',  h_accra,  'Sample', u_efua),
    (current_date - 1,  'dropped', 40, 'Accra',  h_accra,  'Sample', u_efua),
    (current_date - 10, 'dropped', 22, 'Kumasi', h_kumasi, 'Sample', u_efua),
    (current_date - 6,  'repaired', 6, 'Kumasi', h_kumasi, 'Sample', u_efua),
    (current_date - 4,  'remade',   2, 'Kumasi', h_kumasi, 'Sample', u_efua);

  -- 10. A hub suggestion waiting for approval
  insert into public.hub_suggestions (user_id, name, city, area, landmark, services, hours, host, whatsapp, accepts, host_agreed)
  values (u_kwame, 'Sample: Bantama church hall', 'Kumasi', 'Bantama', 'Near the Bantama market', '{drop,swap}', 'Sundays after service', 'Sample host', '0240000007', 'Clean clothes for the monthly swap', true);
end $$;
