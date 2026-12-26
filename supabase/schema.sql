-- Kiro Bosaso: initial public property catalogue schema.
-- Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  property_type text not null check (property_type in ('room', 'family_house', 'apartment')),
  monthly_rent numeric(12,2) not null check (monthly_rent >= 0),
  district text,
  address text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  bedrooms integer check (bedrooms is null or bedrooms >= 0),
  bathrooms integer check (bathrooms is null or bathrooms >= 0),
  area_sqm numeric(10,2),
  cover_image_url text,
  ai_3d_image_url text,
  status text not null default 'available' check (status in ('available', 'rented', 'draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.properties enable row level security;

drop policy if exists "Public can read available properties" on public.properties;
create policy "Public can read available properties"
on public.properties for select
to anon, authenticated
using (status = 'available');

create index if not exists properties_status_idx on public.properties(status);
create index if not exists properties_location_idx on public.properties(latitude, longitude);

insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view property images" on storage.objects;
create policy "Public can view property images"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'property-images');

-- Important:
-- No public INSERT/UPDATE/DELETE policies are created.
-- Add secure admin authentication and role checks before enabling admin writes.
