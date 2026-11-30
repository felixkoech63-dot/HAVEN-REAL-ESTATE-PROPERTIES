import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

const SUPABASE_SCHEMA_SQL = `-- HAVEN & KEY — Supabase Database, Storage & Row-Level Security Schema
-- Run this script once in your existing Supabase project's SQL Editor.

create extension if not exists pgcrypto;

-- 1. Administrator Registry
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

alter table public.properties enable row level security;

create policy "Public can view properties"
  on public.properties for select to anon, authenticated using (true);
create policy "Admins can insert properties"
  on public.properties for insert to authenticated with check (public.is_admin());
create policy "Admins can update properties"
  on public.properties for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete properties"
  on public.properties for delete to authenticated using (public.is_admin());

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

alter table public.property_images enable row level security;

create policy "Public can view property images"
  on public.property_images for select to anon, authenticated using (true);
create policy "Admins can insert property images"
  on public.property_images for insert to authenticated with check (public.is_admin());
create policy "Admins can update property images"
  on public.property_images for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete property images"
  on public.property_images for delete to authenticated using (public.is_admin());

-- 4. Referral Links & Click Analytics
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

alter table public.referral_links enable row level security;

create policy "Admins can manage referral links"
  on public.referral_links for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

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

alter table public.referral_clicks enable row level security;

create or replace function public.record_referral_click(
  p_property_id uuid,
  p_referral_code text,
  p_referrer_source text default null,
  p_device_type text default null,
  p_user_agent text default null
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_link_id uuid;
  v_clean_code text;
begin
  v_clean_code := left(trim(coalesce(p_referral_code, '')), 80);
  if v_clean_code = '' then return; end if;
  if not exists (select 1 from public.properties where id = p_property_id) then return; end if;

  select id into v_link_id from public.referral_links
  where code = v_clean_code and property_id = p_property_id and is_active = true limit 1;

  insert into public.referral_clicks (
    referral_link_id, property_id, referral_code, referrer_source, device_type, user_agent
  ) values (
    v_link_id, p_property_id, v_clean_code,
    left(coalesce(p_referrer_source, ''), 300),
    left(coalesce(p_device_type, ''), 32),
    left(coalesce(p_user_agent, ''), 300)
  );
end;
$$;

grant execute on function public.record_referral_click(uuid, text, text, text, text) to anon, authenticated;

create policy "Admins can view referral clicks"
  on public.referral_clicks for select to authenticated using (public.is_admin());
create policy "Admins can delete referral clicks"
  on public.referral_clicks for delete to authenticated using (public.is_admin());

-- 5. Inquiries & Site Settings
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

alter table public.inquiries enable row level security;

create policy "Public can submit inquiries"
  on public.inquiries for insert to anon, authenticated
  with check (length(trim(full_name)) >= 2 and length(trim(email)) >= 5 and length(trim(message)) >= 5);
create policy "Admins can view and manage inquiries"
  on public.inquiries for select to authenticated using (public.is_admin());
create policy "Admins can update inquiries"
  on public.inquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete inquiries"
  on public.inquiries for delete to authenticated using (public.is_admin());

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  whatsapp_number text,
  concierge_email text,
  concierge_phone text,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

create policy "Public can read site settings"
  on public.site_settings for select to anon, authenticated using (true);
create policy "Admins can update site settings"
  on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into public.site_settings (id, whatsapp_number, concierge_email, concierge_phone)
values (1, '', '', '') on conflict (id) do nothing;

-- 6. Storage Bucket ('property-images')
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-images', 'property-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "Public can view property image files"
  on storage.objects for select to anon, authenticated using (bucket_id = 'property-images');
create policy "Admins can upload property image files"
  on storage.objects for insert to authenticated with check (bucket_id = 'property-images' and public.is_admin());
create policy "Admins can update property image files"
  on storage.objects for update to authenticated using (bucket_id = 'property-images' and public.is_admin());
create policy "Admins can delete property image files"
  on storage.objects for delete to authenticated using (bucket_id = 'property-images' and public.is_admin());`;

export function SchemaSetupView() {
  const [copiedSql, setCopiedSql] = useState(false);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2400);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-[#0A0A0A]/10 p-6 md:p-8">
        <p className="text-[11px] tracking-[0.16em] uppercase text-[#8A692C] mb-2">
          Existing Supabase Integration
        </p>
        <h3 className="font-editorial text-2xl md:text-3xl text-[#0A0A0A] mb-3">
          Connect Your Supabase Project
        </h3>
        <p className="text-sm text-[#0A0A0A]/70 leading-relaxed max-w-2xl mb-6">
          HAVEN &amp; KEY connects directly to your existing Supabase project without creating any
          new project. Configure the following three steps once:
        </p>

        <ol className="space-y-4 text-sm text-[#0A0A0A]/80 border-t border-[#0A0A0A]/10 pt-5">
          <li>
            <span className="font-semibold text-[#0A0A0A]">01. Environment Variables:</span>{' '}
            Add <code className="font-mono text-xs bg-[#F2EFE9] px-1.5 py-0.5">VITE_SUPABASE_URL</code>{' '}
            and{' '}
            <code className="font-mono text-xs bg-[#F2EFE9] px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code>{' '}
            (and optionally{' '}
            <code className="font-mono text-xs bg-[#F2EFE9] px-1.5 py-0.5">VITE_WHATSAPP_NUMBER</code>)
            in your environment / Secrets configuration.
          </li>
          <li>
            <span className="font-semibold text-[#0A0A0A]">02. Apply SQL Schema &amp; Storage:</span>{' '}
            Paste the SQL script below into your Supabase Dashboard → SQL Editor and run it once.
            It provisions all tables, Row-Level Security policies, referral tracking RPC, and the{' '}
            <code className="font-mono text-xs bg-[#F2EFE9] px-1.5 py-0.5">property-images</code>{' '}
            storage bucket.
          </li>
          <li>
            <span className="font-semibold text-[#0A0A0A]">03. Authorize Your Admin User:</span>{' '}
            Create an account in Supabase Authentication → Users, then run:{' '}
            <code className="block mt-2 font-mono text-xs bg-[#0A0A0A] text-[#FAF9F6] p-3 overflow-x-auto">
              insert into public.admin_users (user_id, email) select id, email from auth.users
              where email = &apos;your-admin@domain.com&apos;;
            </code>
          </li>
        </ol>
      </div>

      <div className="bg-[#0A0A0A] text-[#FAF9F6] border border-[#0A0A0A]">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <span className="text-xs font-mono tracking-[0.08em] text-[#C5A059]">
            supabase/schema.sql
          </span>
          <button
            type="button"
            onClick={handleCopySql}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#C5A059] hover:bg-[#B28D47] text-[#0A0A0A] text-xs font-semibold tracking-[0.1em] uppercase transition-colors cursor-pointer"
          >
            {copiedSql ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied SQL</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Full SQL Schema</span>
              </>
            )}
          </button>
        </div>
        <pre className="p-6 text-xs font-mono leading-relaxed text-[#FAF9F6]/80 overflow-x-auto max-h-[380px]">
          {SUPABASE_SCHEMA_SQL}
        </pre>
      </div>
    </div>
  );
}
