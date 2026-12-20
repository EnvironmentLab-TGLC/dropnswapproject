-- Hubs can show a photo. Paths starting with assets/ point at the site's own images; https:// links are allowed too.
alter table public.hubs add column if not exists image_url text;
