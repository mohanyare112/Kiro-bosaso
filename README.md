# Kiro Bosaso

A mobile-first, map-first rental discovery PWA for Bosaso.

## Stack
- React + Vite
- MapLibre GL JS
- Supabase Database and Storage
- Cloudflare Pages hosting

## Setup
1. Open your Supabase project and run `supabase/schema.sql` in SQL Editor.
2. Copy `.env.example` to `.env` for local development and fill in the Supabase Project URL and Publishable Key.
3. Run `npm install`.
4. Run `npm run dev` to test locally.
5. Run `npm run build` before deploying.

## Cloudflare Pages
- Framework preset: Vite
- Build command: `npm run build`
- Build output directory: `dist`
- Add environment variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`

## GitHub
Upload the contents of this folder to the root of your `Kiro-bosaso` repository.

## Current scope and honest limitations
- The first screen is a Bosaso hybrid satellite map.
- MapLibre supports zoom, drag/pan, rotate and tilt gestures; navigation controls are included.
- Rental markers and property details load from the Supabase `properties` table.
- The app intentionally shows an empty state if there are no published properties. It does not invent sample listings.
- The AI 3D view is shown only when a real `ai_3d_image_url` has been added for a property. AI 3D generation is not yet integrated.
- Live street-level imagery is not included. Satellite imagery coverage and freshness depend on the imagery provider.
- Public visitors can read available properties only. Admin sign-in and secure admin write policies must be implemented before an admin dashboard can safely create or edit listings.
- Never put a Supabase `service_role` or `sb_secret` key in frontend code. Use only the publishable key in the browser, with Row Level Security enabled.
