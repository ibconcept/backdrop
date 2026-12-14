import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && anonKey ? createClient(url, anonKey) : null;
export const supabaseReady = Boolean(supabase);

export const channels = [
  { id: "youtube", label: "YouTube", group: "Digital" },
  { id: "tiktok", label: "TikTok", group: "Digital" },
  { id: "ig_fb", label: "Instagram / Facebook", group: "Digital" },
  { id: "x", label: "X", group: "Digital" },
  { id: "web_blog", label: "Website / blog", group: "Digital" },
  { id: "backdrop", label: "Event backdrop / venue", group: "Physical" },
];

export const adFormats = [
  { id: "image", label: "Image / static post", price: "Lowest" },
  { id: "short_mention", label: "Short mention", price: "Low" },
  { id: "product_placement", label: "Product placement", price: "Low–mid" },
  { id: "short_video", label: "Short video", price: "Mid" },
  { id: "backdrop_placement", label: "Backdrop placement", price: "Mid–high" },
  { id: "long_mention", label: "Long-form mention", price: "High" },
  { id: "long_video", label: "Long video / dedicated feature", price: "Highest" },
  { id: "event_sponsorship", label: "Event sponsorship", price: "Premium" },
];

export const roles = [
  { id: "corporate", label: "Advertiser", description: "I want to promote a brand or campaign." },
  { id: "creator", label: "Creator / publisher", description: "I offer an audience, channel, or website." },
  { id: "host", label: "Event / media company", description: "I offer event, venue, or advertising inventory." },
];

export const demoCreators = [
  { id: "demo-creator-1", name: "Amina Wanjiku", channel: "youtube", field: "Beauty & lifestyle", followers: 186000, region: "Kenya", formats: ["short_video", "long_video", "product_placement"], startingPrice: 28000, description: "East African beauty creator with an engaged review audience." },
  { id: "demo-creator-2", name: "Nairobi Food Stories", channel: "tiktok", field: "Food & hospitality", followers: 92000, region: "Kenya", formats: ["short_video", "short_mention", "image"], startingPrice: 12000, description: "Restaurant discovery, short-form video and local food guides." },
  { id: "demo-creator-3", name: "Build Africa Weekly", channel: "web_blog", field: "Business & technology", followers: 74000, region: "East Africa", formats: ["long_mention", "image", "product_placement"], startingPrice: 18000, description: "A business publication covering founders and technology." },
  { id: "demo-creator-4", name: "Kisumu Live Events", channel: "backdrop", field: "Events & entertainment", followers: 31000, region: "Kenya", formats: ["backdrop_placement", "event_sponsorship"], startingPrice: 55000, description: "Verified event inventory for regional launches and live shows." },
  { id: "demo-creator-5", name: "Tayo Moves", channel: "ig_fb", field: "Fitness & wellness", followers: 64000, region: "Nigeria", formats: ["short_video", "short_mention", "image"], startingPrice: 15000, description: "Fitness coach sharing practical, accessible wellness content." },
  { id: "demo-creator-6", name: "Tech by K", channel: "x", field: "Technology", followers: 49000, region: "South Africa", formats: ["short_mention", "long_mention", "product_placement"], startingPrice: 10000, description: "Independent technology commentary and product explainers." },
];

export const demoCompletedAds = [
  { id: "sample-1", advertiser: "Kioo Coffee", paidTo: "Nairobi Food Stories", channel: "tiktok", format: "short_video", amount: 32000, paidAt: "2026-10-12", completedAt: "2026-10-19", isDemo: true },
  { id: "sample-2", advertiser: "Mwangaza Mobile", paidTo: "Amina Wanjiku", channel: "youtube", format: "long_mention", amount: 84000, paidAt: "2026-09-04", completedAt: "2026-09-15", isDemo: true },
  { id: "sample-3", advertiser: "Jirani Bank", paidTo: "Kisumu Live Events", channel: "backdrop", format: "backdrop_placement", amount: 125000, paidAt: "2026-08-21", completedAt: "2026-08-30", isDemo: true },
  { id: "sample-4", advertiser: "Soko Health", paidTo: "Tayo Moves", channel: "ig_fb", format: "image", amount: 14000, paidAt: "2026-07-10", completedAt: "2026-07-12", isDemo: true },
  { id: "sample-5", advertiser: "LaunchPad Africa", paidTo: "Build Africa Weekly", channel: "web_blog", format: "product_placement", amount: 47000, paidAt: "2026-06-02", completedAt: "2026-06-16", isDemo: true },
];

export function money(value) {
  return new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(Number(value || 0));
}

export function channelLabel(id) {
  return channels.find((channel) => channel.id === id)?.label || id || "Other";
}

export function formatLabel(id) {
  return adFormats.find((format) => format.id === id)?.label || id || "Sponsored placement";
}
