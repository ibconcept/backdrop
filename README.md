# backdrop.online

Backdrop is an omnichannel advertising bidding marketplace for physical event
backdrops, social creators, and web publishers.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Copy `.env.example` values into your local MCP environment.
4. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in
   Vercel. The build generates `dist/config.js` and `dist/index.html`; the
   anon/publishable key is intended for browser use and protected by Supabase
   RLS.

The page uses live Supabase reads and writes when the browser configuration is
present and keeps static inventory available as a fallback. The shared
participation form starts with common contact details, then branches into
campaign questions for advertisers or qualification/listing questions for
advertising-space providers. Submissions require a signed-in Supabase account.

## MCP server

```bash
npm install
SUPABASE_URL=https://hwgzcujhsuqbawemmyig.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
npm run mcp
```

Vercel builds the static site with `npm run build`. The build reads
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) and writes public browser configuration
to `dist/config.js`. Never put a database password, JWT secret, service-role
key, or secret API key in a `NEXT_PUBLIC_*` variable.

Email/password signup stores the selected role and display name. Google and
Facebook OAuth must be enabled in Supabase Auth and their callback URLs added
to the Supabase redirect allowlist. TikTok sign-in is not enabled by the
Supabase browser client; it needs a separate TikTok OAuth identity-provider
integration before the UI can safely offer it.

The GitHub Actions CI workflow builds on pushes and pull requests to `master`.
Vercel deploys automatically on push only if the GitHub repository is linked
to the Vercel project and production deployments are enabled.

The server uses the same Supabase tables as the web form and exposes:

- `search_inventory_and_creators`
- `create_ad_brief_or_bid`
- `create_campaign_brief`
- `create_inventory_listing`
- `get_escrow_status`

`create_campaign_brief` saves advertiser submissions to `campaign_briefs`, and
`create_inventory_listing` creates/updates the provider profile and listing.
Mutating and escrow tools require the signed-in user's Supabase access token and
the matching account ID; role and ownership are checked before service-role
database operations. The MCP server uses stdio transport for MCP clients; it is
not an HTTP endpoint for browser forms.
