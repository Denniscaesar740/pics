# MediaVault CMS

A Supabase-powered CMS for uploading, organizing, and viewing photos and videos.

## Features
- **Supabase Auth**: Admin email/password sign-in and account creation.
- **Drag-and-Drop Uploader**: Multi-file photo & video uploads to Supabase Storage (`media` bucket) with live progress and metadata.
- **Organization & Filtering**: Search by title/description/tags, filter by Photos/Videos, filter by Album, and click tag chips.
- **Lightbox & Video Player**: View full-size photos or stream videos, edit titles/albums/tags/descriptions, copy direct URLs, and delete items.

## Setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com/dashboard).
2. **Run the SQL schema**:
   - Open your Supabase Dashboard → **SQL Editor**.
   - Paste and run the contents of `supabase/schema.sql`. This creates the `media_items` table, `media` storage bucket, and Row Level Security (RLS) policies.
3. **Connect your credentials** (either option works):
   - **Option A (`.env` file)**: Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - **Option B (In-app setup)**: Start the app and paste your Project URL and anon key directly into the setup screen.
4. **Run the app**:
   ```bash
   npm install
   npm run dev
   ```
