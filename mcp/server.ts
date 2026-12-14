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

async function requireUser(accessToken: string, expectedUserId: string) {
  const { data, error } = await supabase.auth.getUser(accessToken);
  if (error || !data.user) throw new Error("A valid Supabase access token is required");
  if (data.user.id !== expectedUserId) throw new Error("The access token does not match the requested account");
  return data.user;
}

async function requireRole(userId: string, expectedRole: "corporate" | "creator" | "host") {
  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  if (error) throw error;
  if (data.role !== expectedRole) throw new Error(`This action requires the ${expectedRole} role`);
}

server.registerTool(
  "search_inventory_and_creators",
  {
    title: "Search qualified inventory",
    description: "Search open listings and qualified creator or host profiles.",
    inputSchema: {
      channel: z.enum(["backdrop", "youtube", "tiktok", "ig_fb", "x", "web_blog"]).optional(),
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
      user_access_token: z.string().min(1),
      listing_id: z.string().uuid(),
      advertiser_id: z.string().uuid(),
      amount_ksh: z.number().int().positive(),
      brief_text: z.string().min(1),
    },
  },
  async ({ user_access_token, listing_id, advertiser_id, amount_ksh, brief_text }) => {
    await requireUser(user_access_token, advertiser_id);
    await requireRole(advertiser_id, "corporate");
    const { data: listing, error: listingError } = await supabase
      .from("listings")
      .select("id")
      .eq("id", listing_id)
      .eq("status", "open")
      .single();
    if (listingError) throw listingError;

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
  "create_campaign_brief",
  {
    title: "Submit an advertiser campaign brief",
    description: "Save a campaign brief from an authenticated corporate advertiser.",
    inputSchema: {
      user_access_token: z.string().min(1),
      advertiser_id: z.string().uuid(),
      company_name: z.string().trim().min(1),
      contact_name: z.string().trim().min(1),
      contact_email: z.string().email(),
      target_channel: z.enum(["backdrop", "youtube", "tiktok", "ig_fb", "web_blog", "omnichannel"]),
      region: z.string().trim().min(1),
      budget_range: z.string().trim().min(1),
      niche: z.string().trim().min(1),
      brief_text: z.string().trim().min(1),
    },
  },
  async (input) => {
    await requireUser(input.user_access_token, input.advertiser_id);
    await requireRole(input.advertiser_id, "corporate");

    const { user_access_token: _token, ...brief } = input;
    const { data, error } = await supabase
      .from("campaign_briefs")
      .insert(brief)
      .select("*")
      .single();

    if (error) throw error;

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

server.registerTool(
  "create_inventory_listing",
  {
    title: "Submit advertising inventory",
    description: "Register a creator, publisher, or event host and submit an advertising-space listing.",
    inputSchema: {
      user_access_token: z.string().min(1),
      owner_id: z.string().uuid(),
      contact_name: z.string().trim().min(1),
      contact_email: z.string().email(),
      organization: z.string().trim().min(1),
      channel: z.enum(["backdrop", "youtube", "tiktok", "ig_fb", "x", "web_blog"]),
      reach_metric: z.enum(["followers", "monthly_views", "footfall", "monthly_page_views"]),
      title: z.string().trim().min(1),
      niche: z.string().trim().min(1),
      region: z.string().trim().min(1),
      reach: z.number().int().positive(),
      destination_url: z.string().url().optional(),
      reserve_price_ksh: z.number().int().positive(),
      offerings: z.array(z.object({
        format: z.enum(["image", "short_mention", "product_placement", "short_video", "backdrop_placement", "long_mention", "long_video", "event_sponsorship"]),
        starting_price_ksh: z.number().int().positive(),
        content_responsibility: z.enum(["creator", "advertiser", "platform", "shared"]),
      })).max(8).optional(),
    },
  },
  async (input) => {
    await requireUser(input.user_access_token, input.owner_id);
    const validMetrics = {
      backdrop: ["footfall"],
      web_blog: ["monthly_page_views"],
      youtube: ["followers", "monthly_views"],
      tiktok: ["followers", "monthly_views"],
      ig_fb: ["followers", "monthly_views"],
      x: ["followers", "monthly_views"],
    };
    if (!validMetrics[input.channel].includes(input.reach_metric)) {
      throw new Error(`The selected reach metric is not valid for ${input.channel}`);
    }

    const minimumReach = input.reach_metric === "followers" ? 5000 : 25000;
    if (input.reach < minimumReach) {
      throw new Error(`${input.channel} inventory requires at least ${minimumReach} monthly reach`);
    }
    const { data: profile, error: roleError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", input.owner_id)
      .single();
    if (roleError) throw roleError;
    if (input.channel === "backdrop" && profile.role !== "host") {
      throw new Error("Physical event inventory requires the host role");
    }
    if (profile.role !== "creator" && profile.role !== "host") {
      throw new Error("Inventory listings require the creator or host role");
    }

    const { user_access_token: _token, contact_name, contact_email, offerings, ...listingInput } = input;
    const { error: profileError } = await supabase.from("profiles").update({
      platform: input.channel,
      reach_metric: input.reach_metric,
      handle: input.destination_url ?? input.title,
      followers_or_views: input.reach,
      region: input.region,
      organization: input.organization,
    }).eq("id", input.owner_id);
    if (profileError) throw profileError;

    const { error: contactError } = await supabase.from("provider_contacts").upsert({
      owner_id: input.owner_id,
      contact_name,
      email: contact_email,
      organization: input.organization,
    });
    if (contactError) throw contactError;

    const { data, error } = await supabase
      .from("listings")
      .insert({
        owner_id: input.owner_id,
        channel: listingInput.channel,
        title: listingInput.title,
        niche: listingInput.niche,
        region: listingInput.region,
        reach_metric: listingInput.reach_metric,
        reach: listingInput.reach,
        destination_url: listingInput.destination_url,
        reserve_price_ksh: listingInput.reserve_price_ksh,
      })
      .select("*")
      .single();

    if (error) throw error;

    if (offerings?.length) {
      const { error: offeringError } = await supabase.from("listing_offerings").insert(
        offerings.map((offering) => ({ ...offering, listing_id: data.id }))
      );
      if (offeringError) throw offeringError;
    }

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
      user_access_token: z.string().min(1),
      bid_id: z.string().uuid(),
    },
  },
  async ({ user_access_token, bid_id }) => {
    const user = await supabase.auth.getUser(user_access_token);
    if (user.error || !user.data.user) throw new Error("A valid Supabase access token is required");
    const { data: bid, error: bidError } = await supabase
      .from("bids")
      .select("*, listings!inner(owner_id)")
      .eq("id", bid_id)
      .single();

    if (bidError) throw bidError;
    if (bid.advertiser_id !== user.data.user.id && bid.listings.owner_id !== user.data.user.id) {
      throw new Error("Only a bid participant can read escrow status");
    }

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
