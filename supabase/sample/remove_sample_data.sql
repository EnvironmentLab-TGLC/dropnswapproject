-- Drop & Swap Ghana: remove every piece of SAMPLE DATA before launch.
-- Run in Supabase: SQL editor > New query > paste > Run. Real accounts and data are not touched.
-- (The function is also created by sample_data.sql; this file creates it too, so it works on its own.)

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

select public.remove_sample_data();
