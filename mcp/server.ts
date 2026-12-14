import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
}

const supabase = createClient(supabaseUrl, supabaseKey);
const server = new McpServer({
  name: "backdrop.online",
  version: "1.0.0",
});

server.registerTool(
  "search_inventory_and_creators",
  {
    title: "Search qualified inventory",
    description: "Search open listings and qualified creator or host profiles.",
    inputSchema: {
      channel: z.enum(["backdrop", "youtube", "tiktok", "ig_fb", "web_blog"]).optional(),
      niche: z.string().optional(),
      region: z.string().optional(),
      min_reach: z.number().int().nonnegative().optional(),
    },
  },
  async ({ channel, niche, region, min_reach }) => {
    let query = supabase
      .from("listings")
      .select("*, profiles:owner_id!inner(*)")
      .eq("status", "open")
      .eq("profiles.qualified", true);

    if (channel) query = query.eq("channel", channel);
    if (niche) query = query.ilike("niche", `%${niche}%`);
    if (region) query = query.ilike("region", `%${region}%`);
    if (min_reach !== undefined) query = query.gte("reach", min_reach);

    const { data, error } = await query.limit(100);
    if (error) throw error;

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
    };
  }
);

server.registerTool(
  "create_ad_brief_or_bid",
  {
    title: "Create an advertising bid",
    description: "Create a pending bid against open listing inventory.",
    inputSchema: {
      listing_id: z.string().uuid(),
      advertiser_id: z.string().uuid(),
      amount_ksh: z.number().int().positive(),
      brief_text: z.string().min(1),
    },
  },
  async ({ listing_id, advertiser_id, amount_ksh, brief_text }) => {
    const { data, error } = await supabase
      .from("bids")
      .insert({
        listing_id,
        advertiser_id,
        amount_ksh,
        brief_text,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) throw error;

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

server.registerTool(
  "get_escrow_status",
  {
    title: "Get escrow status",
    description: "Read a bid and its escrow state. It never executes payouts.",
    inputSchema: {
      bid_id: z.string().uuid(),
    },
  },
  async ({ bid_id }) => {
    const { data: bid, error: bidError } = await supabase
      .from("bids")
      .select("*")
      .eq("id", bid_id)
      .single();

    if (bidError) throw bidError;

    const { data: escrow, error: escrowError } = await supabase
      .from("escrows")
      .select("*")
      .eq("bid_id", bid_id)
      .maybeSingle();

    if (escrowError) throw escrowError;

    return {
      content: [{
        type: "text",
        text: JSON.stringify({ bid, escrow: escrow ?? null }, null, 2),
      }],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
