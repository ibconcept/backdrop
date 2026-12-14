# backdrop.online

Backdrop is an omnichannel advertising bidding marketplace for physical event
backdrops, social creators, and web publishers.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Copy `.env.example` values into your local MCP environment.
4. Set `window.BACKDROP_CONFIG` in `index.html` or provide the same values through
   a generated `config.js` file for browser deployment.

The page uses live Supabase reads and writes when the browser configuration is
present and keeps static inventory available as a fallback.

## MCP server

```bash
npm install
SUPABASE_URL=https://your-project.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
npm run mcp
```

The server exposes only:

- `search_inventory_and_creators`
- `create_ad_brief_or_bid`
- `get_escrow_status`
