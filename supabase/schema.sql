create extension if not exists "pgcrypto";

do $$ begin
  create type profile_role as enum ('corporate', 'creator', 'host');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type listing_channel as enum ('backdrop', 'youtube', 'tiktok', 'ig_fb', 'web_blog');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type listing_status as enum ('open', 'closed');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type bid_status as enum ('pending', 'accepted', 'rejected');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type escrow_state as enum ('awaiting_deposit', 'locked', 'delivered', 'released');
exception when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role profile_role not null,
  display_name text,
  platform text,
  reach_metric text,
  handle text,
  followers_or_views bigint not null default 0 check (followers_or_views >= 0),
  region text,
  organization text,
  primary_field text,
  bio text,
  website_url text,
  qualified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('backdrop', 'youtube', 'tiktok', 'ig_fb', 'x', 'web_blog')),
  title text not null,
  niche text,
  region text,
  reach_metric text,
  destination_url text,
  reach bigint not null default 0 check (reach >= 0),
  reserve_price_ksh bigint not null check (reserve_price_ksh >= 0),
  status listing_status not null default 'open',
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists organization text;
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists reach_metric text;
alter table public.profiles add column if not exists primary_field text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists website_url text;
alter table public.listings alter column channel type text using channel::text;
alter table public.listings add column if not exists destination_url text;
alter table public.listings add column if not exists reach_metric text;
alter table public.listings drop constraint if exists listings_channel_check;
alter table public.listings add constraint listings_channel_check
  check (channel in ('backdrop', 'youtube', 'tiktok', 'ig_fb', 'x', 'web_blog'));

create table if not exists public.listing_offerings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  format text not null check (format in ('image', 'short_mention', 'product_placement', 'short_video', 'backdrop_placement', 'long_mention', 'long_video', 'event_sponsorship')),
  starting_price_ksh bigint not null check (starting_price_ksh > 0),
  content_responsibility text not null default 'creator' check (content_responsibility in ('creator', 'advertiser', 'platform', 'shared')),
  created_at timestamptz not null default now(),
  unique (listing_id, format)
);

create table if not exists public.demo_completed_ads (
  id text primary key,
  advertiser_name text not null,
  provider_name text not null,
  channel text not null,
  ad_format text not null,
  amount_paid bigint not null check (amount_paid > 0),
  currency text not null default 'KES',
  paid_at date not null,
  completed_at date not null,
  is_demo boolean not null default true check (is_demo)
);

insert into public.demo_completed_ads
  (id, advertiser_name, provider_name, channel, ad_format, amount_paid, paid_at, completed_at)
values
  ('sample-1', 'Kioo Coffee', 'Nairobi Food Stories', 'tiktok', 'short_video', 32000, '2026-10-12', '2026-10-19'),
  ('sample-2', 'Mwangaza Mobile', 'Amina Wanjiku', 'youtube', 'long_mention', 84000, '2026-09-04', '2026-09-15'),
  ('sample-3', 'Jirani Bank', 'Kisumu Live Events', 'backdrop', 'backdrop_placement', 125000, '2026-08-21', '2026-08-30'),
  ('sample-4', 'Soko Health', 'Tayo Moves', 'ig_fb', 'image', 14000, '2026-07-10', '2026-07-12'),
  ('sample-5', 'LaunchPad Africa', 'Build Africa Weekly', 'web_blog', 'product_placement', 47000, '2026-06-02', '2026-06-16')
on conflict (id) do nothing;

create table if not exists public.campaign_briefs (
  id uuid primary key default gen_random_uuid(),
  advertiser_id uuid not null references public.profiles(id) on delete cascade,
  company_name text not null,
  contact_name text not null,
  contact_email text not null,
  target_channel text not null,
  target_channels text[] not null default '{}',
  ad_format text not null default 'short_video',
  content_responsibility text not null default 'creator',
  region text not null,
  budget_range text not null,
  niche text not null,
  brief_text text not null,
  status text not null default 'pending' check (status in ('pending', 'reviewed', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.campaign_briefs add column if not exists target_channels text[] not null default '{}';
alter table public.campaign_briefs add column if not exists ad_format text not null default 'short_video';
alter table public.campaign_briefs add column if not exists content_responsibility text not null default 'creator';
alter table public.campaign_briefs drop constraint if exists campaign_briefs_target_channel_check;
alter table public.campaign_briefs add constraint campaign_briefs_target_channel_check
  check (target_channel in ('backdrop', 'youtube', 'tiktok', 'ig_fb', 'x', 'web_blog', 'omnichannel'));
alter table public.campaign_briefs drop constraint if exists campaign_briefs_format_check;
alter table public.campaign_briefs add constraint campaign_briefs_format_check
  check (ad_format in ('image', 'short_mention', 'product_placement', 'short_video', 'backdrop_placement', 'long_mention', 'long_video', 'event_sponsorship'));
alter table public.campaign_briefs drop constraint if exists campaign_briefs_content_responsibility_check;
alter table public.campaign_briefs add constraint campaign_briefs_content_responsibility_check
  check (content_responsibility in ('creator', 'advertiser', 'platform', 'shared'));

create table if not exists public.provider_contacts (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  contact_name text not null,
  email text not null,
  organization text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  advertiser_id uuid not null references public.profiles(id) on delete cascade,
  amount_ksh bigint not null check (amount_ksh > 0),
  brief_text text not null,
  status bid_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.completed_ads (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  bid_id uuid references public.bids(id) on delete set null,
  advertiser_id uuid not null references public.profiles(id) on delete restrict,
  provider_id uuid not null references public.profiles(id) on delete restrict,
  advertiser_name text not null,
  provider_name text not null,
  channel text not null,
  ad_format text not null,
  amount_paid bigint not null check (amount_paid > 0),
  currency text not null default 'KES',
  paid_at timestamptz not null,
  completed_at timestamptz not null,
  status text not null default 'completed' check (status in ('pending', 'in_progress', 'completed')),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.escrows (
  id uuid primary key default gen_random_uuid(),
  bid_id uuid not null unique references public.bids(id) on delete cascade,
  amount_ksh bigint not null check (amount_ksh > 0),
  paystack_ref text,
  state escrow_state not null default 'awaiting_deposit',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_owner_idx on public.listings(owner_id);
create index if not exists listings_search_idx on public.listings(channel, region, status, reach);
create index if not exists bids_listing_idx on public.bids(listing_id);
create index if not exists bids_advertiser_idx on public.bids(advertiser_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_escrows_updated_at on public.escrows;
create trigger set_escrows_updated_at before update on public.escrows
for each row execute function public.set_updated_at();

create or replace function public.prevent_profile_role_change()
returns trigger language plpgsql as $$
begin
  if auth.uid() = old.id and new.role is distinct from old.role then
    raise exception 'Profile roles cannot be changed by account holders';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_profile_role_change on public.profiles;
create trigger prevent_profile_role_change before update on public.profiles
for each row execute function public.prevent_profile_role_change();

create or replace function public.sync_profile_qualification()
returns trigger language plpgsql as $$
begin
  new.qualified := coalesce(new.followers_or_views, 0) >= case
    when new.reach_metric = 'followers' then 5000
    when new.reach_metric is null
      and new.platform not in ('backdrop', 'Physical Event Backdrop', 'web_blog', 'Website / Blog Site') then 5000
    else 25000
  end;
  return new;
end;
$$;

drop trigger if exists sync_profile_qualification on public.profiles;
create trigger sync_profile_qualification before insert or update of followers_or_views, reach_metric, platform
on public.profiles for each row execute function public.sync_profile_qualification();

alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.campaign_briefs enable row level security;
alter table public.provider_contacts enable row level security;
alter table public.listing_offerings enable row level security;
alter table public.completed_ads enable row level security;
alter table public.demo_completed_ads enable row level security;
alter table public.bids enable row level security;
alter table public.escrows enable row level security;

drop policy if exists "Profiles are public" on public.profiles;
create policy "Profiles are public" on public.profiles
for select using (true);

drop policy if exists "Users can insert their profile" on public.profiles;
create policy "Users can insert their profile" on public.profiles
for insert with check (auth.uid() = id);

drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile" on public.profiles
for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Open listings are public" on public.listings;
create policy "Open listings are public" on public.listings
for select using (status = 'open' or auth.uid() = owner_id);

drop policy if exists "Public and owner listing offerings" on public.listing_offerings;
create policy "Public and owner listing offerings" on public.listing_offerings
for select using (
  exists (
    select 1 from public.listings l
    where l.id = listing_id and (l.status = 'open' or l.owner_id = auth.uid())
  )
);
drop policy if exists "Owners manage listing offerings" on public.listing_offerings;
create policy "Owners manage listing offerings" on public.listing_offerings
for all using (
  exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid())
) with check (
  exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid())
);

drop policy if exists "Public completed ads and participants can read" on public.completed_ads;
create policy "Public completed ads and participants can read" on public.completed_ads
for select using (
  (status = 'completed' and is_public)
  or auth.uid() = advertiser_id
  or auth.uid() = provider_id
);
drop policy if exists "Demo completed ads are public" on public.demo_completed_ads;
create policy "Demo completed ads are public" on public.demo_completed_ads
for select using (true);

drop policy if exists "Owners can create listings" on public.listings;
create policy "Qualified providers can create listings" on public.listings
for insert with check (
  auth.uid() = owner_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('creator', 'host') and p.qualified
  )
);

drop policy if exists "Owners can update listings" on public.listings;
create policy "Owners can update listings" on public.listings
for update using (
  auth.uid() = owner_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('creator', 'host')
  )
) with check (
  auth.uid() = owner_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('creator', 'host')
  )
);

drop policy if exists "Advertisers can create campaign briefs" on public.campaign_briefs;
create policy "Advertisers can create campaign briefs" on public.campaign_briefs
for insert with check (
  auth.uid() = advertiser_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'corporate'
  )
);

drop policy if exists "Advertisers can read their campaign briefs" on public.campaign_briefs;
create policy "Advertisers can read their campaign briefs" on public.campaign_briefs
for select using (auth.uid() = advertiser_id);

drop policy if exists "Providers can manage their private contact details" on public.provider_contacts;
create policy "Providers can manage their private contact details" on public.provider_contacts
for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Advertisers and listing owners can read bids" on public.bids;
create policy "Advertisers and listing owners can read bids" on public.bids
for select using (
  auth.uid() = advertiser_id
  or auth.uid() in (select owner_id from public.listings where id = listing_id)
);

drop policy if exists "Advertisers can create bids" on public.bids;
create policy "Advertisers can create bids" on public.bids
for insert with check (
  auth.uid() = advertiser_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'corporate'
  )
);

drop policy if exists "Listing owners can update bids" on public.bids;
create policy "Listing owners can update bids" on public.bids
for update using (
  auth.uid() in (select owner_id from public.listings where id = listing_id)
) with check (
  auth.uid() in (select owner_id from public.listings where id = listing_id)
);

drop policy if exists "Bid participants can read escrows" on public.escrows;
create policy "Bid participants can read escrows" on public.escrows
for select using (
  auth.uid() in (
    select b.advertiser_id
    from public.bids b
    where b.id = bid_id
  )
  or auth.uid() in (
    select l.owner_id
    from public.bids b
    join public.listings l on l.id = b.listing_id
    where b.id = bid_id
  )
);

create or replace function public.accept_bid(p_bid_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_listing_id uuid;
  v_owner_id uuid;
  v_advertiser_id uuid;
  v_amount bigint;
  v_escrow_id uuid;
begin
  select b.listing_id, b.advertiser_id, b.amount_ksh, l.owner_id
    into v_listing_id, v_advertiser_id, v_amount, v_owner_id
  from public.bids b
  join public.listings l on l.id = b.listing_id
  where b.id = p_bid_id;

  if v_owner_id is null or v_owner_id <> auth.uid() then
    raise exception 'Only the listing owner can accept this bid';
  end if;

  update public.bids
  set status = 'accepted'
  where id = p_bid_id and status = 'pending';

  insert into public.escrows (bid_id, amount_ksh, state)
  values (p_bid_id, v_amount, 'awaiting_deposit')
  on conflict (bid_id) do nothing
  returning id into v_escrow_id;

  return v_escrow_id;
end;
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_role profile_role;
begin
  if coalesce(new.raw_app_meta_data->>'provider', 'email') <> 'email' then
    return new;
  end if;

  v_role := case
    when new.raw_user_meta_data->>'role' in ('creator', 'host')
      then (new.raw_user_meta_data->>'role')::profile_role
    else 'corporate'::profile_role
  end;

  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    v_role,
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
