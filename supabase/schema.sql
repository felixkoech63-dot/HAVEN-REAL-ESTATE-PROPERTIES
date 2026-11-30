-- HAVEN & KEY — Supabase Database, Storage & Row-Level Security Schema
-- Run this script once in your existing Supabase project's SQL Editor.

create extension if not exists pgcrypto;

-- 1. Administrator Registry (controls access to Admin Dashboard & mutations)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create policy "Admins can view admin registry"
  on public.admin_users for select
  to authenticated
  using (auth.uid() = user_id);

-- Helper function for RLS checks
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  );
$$;

-- 2. Properties Table
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  property_type text not null check (
    property_type in ('Villa', 'Mansion', 'Apartment', 'Penthouse', 'Beachfront Home', 'Land')
  ),
  transaction_type text not null check (transaction_type in ('Sale', 'Rent')),
  status text not null default 'Available' check (
    status in ('Available', 'Under Offer', 'Sold', 'Rented')
  ),
  price numeric not null check (price >= 0),
  currency text not null default 'USD',
  continent text not null,
  country text not null,
  city text not null,
  address_line text,
  bedrooms integer check (bedrooms is null or bedrooms >= 0),
  bathrooms numeric check (bathrooms is null or bathrooms >= 0),
  interior_area numeric check (interior_area is null or interior_area >= 0),
  interior_unit text not null default 'sqm' check (interior_unit in ('sqm', 'sqft')),
  land_area numeric check (land_area is null or land_area >= 0),
  land_unit text not null default 'sqm' check (land_unit in ('sqm', 'sqft', 'acres', 'hectares')),
  year_built integer,
  description text not null,
  features text[] not null default '{}',
  featured boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_properties_continent_country on public.properties (continent, country, city);
create index if not exists idx_properties_type_transaction on public.properties (property_type, transaction_type);
create index if not exists idx_properties_slug on public.properties (slug);

alter table public.properties enable row level security;

create policy "Public can view properties"
  on public.properties for select
  to anon, authenticated
  using (true);

create policy "Admins can insert properties"
  on public.properties for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update properties"
  on public.properties for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete properties"
  on public.properties for delete
  to authenticated
  using (public.is_admin());

-- 3. Property Images Table
create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  storage_path text,
  url text not null,
  caption text,
  sort_order integer not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_property_images_property on public.property_images (property_id, sort_order);

alter table public.property_images enable row level security;

create policy "Public can view property images"
  on public.property_images for select
  to anon, authenticated
  using (true);

create policy "Admins can insert property images"
  on public.property_images for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update property images"
  on public.property_images for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete property images"
  on public.property_images for delete
  to authenticated
  using (public.is_admin());

-- 4. Referral Links Table (per-property partner tracking links)
create table if not exists public.referral_links (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  code text not null unique,
  partner_name text not null,
  partner_email text,
  notes text,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_referral_links_property on public.referral_links (property_id);
create index if not exists idx_referral_links_code on public.referral_links (code);

alter table public.referral_links enable row level security;

create policy "Admins can manage referral links"
  on public.referral_links for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Referral Clicks Table
create table if not exists public.referral_clicks (
  id uuid primary key default gen_random_uuid(),
  referral_link_id uuid references public.referral_links(id) on delete set null,
  property_id uuid not null references public.properties(id) on delete cascade,
  referral_code text not null,
  referrer_source text,
  device_type text,
  user_agent text,
  clicked_at timestamptz not null default now()
);

create index if not exists idx_referral_clicks_property on public.referral_clicks (property_id, clicked_at desc);
create index if not exists idx_referral_clicks_code on public.referral_clicks (referral_code);

alter table public.referral_clicks enable row level security;

-- Public visitors can record a click via safe RPC or validated insert
create or replace function public.record_referral_click(
  p_property_id uuid,
  p_referral_code text,
  p_referrer_source text default null,
  p_device_type text default null,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_link_id uuid;
  v_clean_code text;
begin
  v_clean_code := left(trim(coalesce(p_referral_code, '')), 80);
  if v_clean_code = '' then
    return;
  end if;

  if not exists (select 1 from public.properties where id = p_property_id) then
    return;
  end if;

  select id into v_link_id
  from public.referral_links
  where code = v_clean_code
    and property_id = p_property_id
    and is_active = true
  limit 1;

  insert into public.referral_clicks (
    referral_link_id,
    property_id,
    referral_code,
    referrer_source,
    device_type,
    user_agent
  ) values (
    v_link_id,
    p_property_id,
    v_clean_code,
    left(coalesce(p_referrer_source, ''), 300),
    left(coalesce(p_device_type, ''), 32),
    left(coalesce(p_user_agent, ''), 300)
  );
end;
$$;

grant execute on function public.record_referral_click(uuid, text, text, text, text) to anon, authenticated;

create policy "Admins can view referral clicks"
  on public.referral_clicks for select
  to authenticated
  using (public.is_admin());

create policy "Admins can delete referral clicks"
  on public.referral_clicks for delete
  to authenticated
  using (public.is_admin());

-- 6. Client Inquiries Table
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete set null,
  property_title text,
  referral_code text,
  full_name text not null,
  email text not null,
  phone text,
  preferred_contact text not null default 'Email' check (preferred_contact in ('Email', 'WhatsApp', 'Phone')),
  message text not null,
  status text not null default 'New' check (status in ('New', 'Contacted', 'Archived')),
  created_at timestamptz not null default now()
);

create index if not exists idx_inquiries_created_at on public.inquiries (created_at desc);

alter table public.inquiries enable row level security;

create policy "Public can submit inquiries"
  on public.inquiries for insert
  to anon, authenticated
  with check (
    length(trim(full_name)) >= 2
    and length(trim(email)) >= 5
    and length(trim(message)) >= 5
  );

create policy "Admins can view and manage inquiries"
  on public.inquiries for select
  to authenticated
  using (public.is_admin());

create policy "Admins can update inquiries"
  on public.inquiries for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete inquiries"
  on public.inquiries for delete
  to authenticated
  using (public.is_admin());

-- 7. Site Settings Table (WhatsApp Concierge Number & Private Desk Contact)
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  whatsapp_number text,
  concierge_email text,
  concierge_phone text,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

create policy "Public can read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "Admins can update site settings"
  on public.site_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into public.site_settings (id, whatsapp_number, concierge_email, concierge_phone)
values (1, '', '', '')
on conflict (id) do nothing;

-- 8. Storage Bucket for Property Photography
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

create policy "Public can view property image files"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'property-images');

create policy "Admins can upload property image files"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'property-images' and public.is_admin());

create policy "Admins can update property image files"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'property-images' and public.is_admin());

create policy "Admins can delete property image files"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'property-images' and public.is_admin());

-- IMPORTANT FINAL STEP:
-- After creating your admin user in Supabase Authentication -> Users,
-- register them as an administrator by running:
-- insert into public.admin_users (user_id, email)
-- select id, email from auth.users where email = 'your-admin-email@example.com';
