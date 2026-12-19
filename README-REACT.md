# Enix Design — React/Vite migration

This project now uses React 19 and Vite as its application entry/build system. The existing Enix Design page markup, visual styles, and proven Supabase/admin workflows are mounted by React during this first migration stage so the current public portfolio, gallery, and admin capabilities are retained while the UI is moved into reusable React components incrementally.

## Local setup (VS Code terminal)
1. Install Node.js LTS.
2. Open this folder in VS Code and run `npm install`.
3. Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (publishable key only).
4. Run `npm run dev` and open the local address printed by Vite.

## Vercel deployment
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Keep the existing Vercel environment variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.
- `scripts-config.mjs` generates `public/config.js` during the build. Do not commit `config.js`, service-role keys, EmailJS settings, or `.env` files.

The public browser config intentionally contains only the Supabase URL and publishable key. Private credentials remain in Supabase Edge Function secrets.

## Routes
- `/` — public portfolio
- `/gallery.html` — gallery
- `/admin.html` — admin workspace

The Supabase SQL files and Edge Functions are retained. Email notifications use EmailJS; Resend is no longer required.
