# backdrop.online

Backdrop is a creator-first advertising marketplace for brands, creators,
publishers, event organizers and media companies.

## Product

- React + Vite single-page application with creator-first landing, marketplace,
  creator discovery, advertiser channel filters, ad standards, and editable
  role-specific workspaces.
- The marketplace distinguishes live inventory and bids from completed ads.
  Five seeded demo receipts are explicitly marked as samples.
- Ad formats include images, mentions, product placements, short and long
  video, event backdrops and sponsorships, with transparent relative pricing.
- Campaign and listing forms capture who supplies or creates the content.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` for live
authentication and data. Vite also accepts the existing Vercel variables
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for compatibility.
Only the public anon/publishable key belongs in browser settings; never expose a
service-role key, database password, JWT secret or secret API key.

## Supabase setup

1. Apply `supabase/schema.sql` to the project. It includes role-based RLS,
   listing formats, completed-ad records and clearly labeled sample receipts.
2. Enable Google and Facebook under Supabase Auth providers and allowlist the
   app URL as an OAuth redirect.
3. Configure a Supabase custom OAuth integration for TikTok before using its
   sign-in button; it is not natively supported by the browser client.

Email/password accounts select a display name and one of three roles:
advertiser, creator/publisher, or event/media inventory provider. RLS restricts
campaign creation and bidding to advertiser profiles, and inventory management
to provider profiles.

## Deploy

Vercel uses `npm run build` and the `dist` output directory via `vercel.json`.
Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in
Vercel (or the equivalent `VITE_*` variables). GitHub Actions builds on pushes
and pull requests to `master`.

## MCP server

```bash
SUPABASE_URL=https://your-project.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
npm run mcp
```

The stdio MCP server exposes inventory search, campaign briefs, inventory
listings, bids and escrow status. Mutating and escrow tools require a valid
Supabase access token, verify the account ID and role, and keep the service-role
key server-side. It is not a browser HTTP endpoint.
