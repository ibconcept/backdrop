import { copyFile, mkdir, writeFile } from "node:fs/promises";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) are required"
  );
}

const parsedUrl = new URL(supabaseUrl);
if (parsedUrl.protocol !== "https:" || !parsedUrl.hostname.endsWith(".supabase.co")) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL must be an HTTPS Supabase project URL");
}

const config = {
  supabaseUrl: parsedUrl.origin,
  supabaseAnonKey,
  paystackPublicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "",
};

const outputDirectory = new URL("../dist/", import.meta.url);
await mkdir(outputDirectory, { recursive: true });
await copyFile(new URL("../index.html", import.meta.url), new URL("index.html", outputDirectory));
await writeFile(
  new URL("config.js", outputDirectory),
  `window.BACKDROP_CONFIG = ${JSON.stringify(config)};\n`,
  { mode: 0o644 }
);
