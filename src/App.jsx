import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import {
  adFormats,
  channels,
  channelLabel,
  demoCompletedAds,
  demoCreators,
  formatLabel,
  money,
  roles,
  supabase,
} from "./lib/supabase";

const formatResponsibility = {
  creator: "Creator makes the content",
  advertiser: "Advertiser supplies the creative",
  platform: "Platform coordinates production",
  shared: "Co-created by both parties",
};

function Header() {
  const { profile, user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  async function logout() {
    setSignOutError("");
    try {
      await signOut();
    } catch (error) {
      setSignOutError(error.message);
    }
  }

  const nav = [
    ["/marketplace", "Live bids"],
    ["/creators", "Creators"],
    ["/advertisers", "Advertisers"],
    ["/standards", "Ad standards"],
  ];

  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="Backdrop home">
        <span className="brand-mark">b.</span>
        <span>backdrop<span className="brand-dot">.online</span></span>
      </Link>
      <button className="mobile-menu" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen}>
        {menuOpen ? "Close" : "Menu"}
      </button>
      <nav className={menuOpen ? "main-nav nav-open" : "main-nav"}>
        {nav.map(([to, label]) => (
          <NavLink key={to} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            {label}
          </NavLink>
        ))}
        {user && profile ? (
          <Link className="nav-account" to="/profile" onClick={() => setMenuOpen(false)}>
            {profile.display_name || "My workspace"} <span className="role-pill">{profile.role === "corporate" ? "Advertiser" : profile.role === "host" ? "Media partner" : "Creator"}</span>
          </Link>
        ) : (
          <Link className="nav-account" to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
        )}
      </nav>
      <div className="top-actions">
        {user && profile ? (
          <>
            <Link to="/profile" className="button button-quiet">My workspace</Link>
            <button onClick={logout} className="button button-quiet">Log out</button>
          </>
        ) : (
          <>
            <Link to="/login?role=creator" className="button button-quiet">Join as creator</Link>
            <Link to="/login?role=corporate" className="button button-dark">Sign in</Link>
          </>
        )}
      </div>
      {signOutError && <p className="top-error">{signOutError}</p>}
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <Link to="/" className="brand"><span className="brand-mark">b.</span><span>backdrop<span className="brand-dot">.online</span></span></Link>
      <span>Thoughtful advertising. Fair creator partnerships.</span>
      <Link to="/standards">Marketplace standards</Link>
    </footer>
  );
}

function Layout() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/creators" element={<CreatorsPage />} />
          <Route path="/advertisers" element={<AdvertisersPage />} />
          <Route path="/standards" element={<StandardsPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/advertise" element={<ProtectedRoute role="corporate"><CampaignPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

function ProtectedRoute({ role, children }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user || !profile) return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname)}${role ? `&role=${role}` : ""}`} replace />;
  if (role && profile.role !== role) {
    return <Notice title="This workspace is for advertisers" text="Sign in with an advertiser account, or return to your account profile." action={<Link className="button button-dark" to="/profile">Go to my workspace</Link>} />;
  }
  return children;
}

function HomePage() {
  const { profile } = useAuth();
  return (
    <>
      <section className="hero hero-influencer">
        <div className="hero-copy">
          <span className="eyebrow">Creator-first advertising marketplace</span>
          <h1>Your audience.<br /><em>Your terms.</em></h1>
          <p>Meet brands that value your voice. Compare fair offers across short video, long-form, mentions, product placement, event spaces and more.</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/login?role=creator">Join as a creator <span aria-hidden="true">→</span></Link>
            <Link className="button button-outline" to="/creators">Explore creator inventory</Link>
          </div>
          <div className="hero-proof"><span className="proof-dot" /> Clear terms before you accept · No hidden fees</div>
        </div>
        <div className="hero-panel">
          <div className="panel-top"><span>Creator spotlight</span><span className="live-tag">● VERIFIED SAMPLE</span></div>
          <div className="spotlight-avatar">AW</div>
          <h2>Amina Wanjiku</h2>
          <p>Beauty & lifestyle · Kenya</p>
          <div className="spotlight-stats"><div><strong>186K</strong><span>followers</span></div><div><strong>4.8%</strong><span>engagement</span></div><div><strong>3</strong><span>formats</span></div></div>
          <div className="spotlight-offer"><span>Short video from</span><strong>KSh 28,000</strong></div>
          <Link to="/creators" className="panel-link">Discover creators <span>↗</span></Link>
        </div>
      </section>

      <section className="section section-tight">
        <div className="section-heading">
          <div><span className="eyebrow">Built for both sides</span><h2>One marketplace, two clear workspaces.</h2></div>
          {profile && <Link to="/profile" className="text-link">Open my workspace →</Link>}
        </div>
        <div className="two-cards">
          <article className="role-card creator-card">
            <span className="card-kicker">For creators & media partners</span>
            <h3>Make your inventory work harder.</h3>
            <p>Set your formats, audience, pricing and content terms. Keep control of what you create and where it appears.</p>
            <Link to="/login?role=creator" className="text-link">Set up a creator profile →</Link>
          </article>
          <article className="role-card advertiser-card">
            <span className="card-kicker">For advertisers</span>
            <h3>Find the right voice and placement.</h3>
            <p>Filter by channel, field, format and region. Build a campaign brief and see completed placements transparently.</p>
            <Link to="/advertisers" className="text-link">Explore advertising inventory →</Link>
          </article>
        </div>
      </section>

      <CreatorsPage compact />
    </>
  );
}

function useInventory() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setLoading(false);
      return () => { active = false; };
    }
    async function load() {
      const { data, error: requestError } = await supabase
        .from("listings")
        .select("*, profiles:owner_id(display_name,handle,qualified,organization), listing_offerings(*)")
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!active) return;
      if (requestError) {
        setError(requestError.message);
      } else {
        setListings(data || []);
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  const items = listings.length ? listings : demoCreators.map((item) => ({
    id: item.id,
    title: item.name,
    channel: item.channel,
    niche: item.field,
    region: item.region,
    reach: item.followers,
    reserve_price_ksh: item.startingPrice,
    status: "open",
    profiles: { display_name: item.name, handle: item.name, qualified: true },
    listing_offerings: item.formats.map((format) => ({ format, starting_price_ksh: item.startingPrice })),
    is_demo: true,
  }));
  return { listings: items, loading, error, isDemo: !listings.length };
}

function MarketplacePage() {
  const [tab, setTab] = useState("live");
  const { listings, loading, error, isDemo } = useInventory();
  return (
    <PageIntro eyebrow="The marketplace" title="Live bids & completed ads" text="Browse open advertising inventory, understand the format and price before bidding, and review completed placements with clear payment details.">
      <div className="tab-row" role="tablist">
        <button className={tab === "live" ? "tab active" : "tab"} onClick={() => setTab("live")}>Live inventory</button>
        <button className={tab === "completed" ? "tab active" : "tab"} onClick={() => setTab("completed")}>Completed placements</button>
      </div>
      {tab === "live" ? (
        <>
          {isDemo && <DemoNotice />}
          {error && <InlineError text={`Live inventory unavailable: ${error}`} />}
          {loading && <Loading />}
          <div className="inventory-grid">{listings.map((item) => <BidCard key={item.id} listing={item} />)}</div>
        </>
      ) : <CompletedAds />}
    </PageIntro>
  );
}

function CreatorsPage({ compact = false }) {
  const { listings, loading, error, isDemo } = useInventory();
  const [channel, setChannel] = useState("all");
  const [field, setField] = useState("all");
  const [region, setRegion] = useState("all");
  const [format, setFormat] = useState("all");
  const fields = useMemo(() => ["all", ...new Set(listings.map((listing) => listing.niche).filter(Boolean))], [listings]);
  const filtered = listings.filter((listing) =>
    (channel === "all" || listing.channel === channel) &&
    (field === "all" || listing.niche === field) &&
    (region === "all" || listing.region === region) &&
    (format === "all" || listing.listing_offerings?.some((offer) => offer.format === format))
  );
  return (
    <section className={compact ? "section section-tight creator-discovery" : "section"}>
      {compact ? (
        <div className="section-heading">
          <div><span className="eyebrow">Creator directory</span><h2>Creators worth working with.</h2></div>
        </div>
      ) : (
        <div className="page-heading">
          <span className="eyebrow">Find your next partner</span>
          <h1>Creators & media inventory</h1>
          <p>Filter independently by channel, specialty, market and content format. Profiles below are sample listings until your Supabase inventory is connected.</p>
        </div>
      )}
      <div className="filters" aria-label="Filter creator inventory">
        <Filter label="Channel" value={channel} onChange={setChannel} options={[["all", "All channels"], ...channels.map(({ id, label }) => [id, label])]} />
        <Filter label="Field" value={field} onChange={setField} options={fields.map((value) => [value, value === "all" ? "All fields" : value])} />
        <Filter label="Region" value={region} onChange={setRegion} options={[["all", "All regions"], ...[...new Set(listings.map((item) => item.region).filter(Boolean))].map((value) => [value, value])]} />
        <Filter label="Format" value={format} onChange={setFormat} options={[["all", "Any format"], ...adFormats.map(({ id, label }) => [id, label])]} />
      </div>
      {isDemo && <DemoNotice />}
      {error && <InlineError text={`Live creator inventory unavailable: ${error}`} />}
      {loading && <Loading />}
      <div className="inventory-grid">{filtered.slice(0, compact ? 3 : undefined).map((listing) => <ListingCard key={listing.id} listing={listing} />)}</div>
      {!filtered.length && <EmptyState title="No creators match those filters" text="Try widening the channel, field or format filters." />}
      {compact && <div className="center-action"><Link className="button button-outline" to="/creators">See all creators and filters →</Link></div>}
    </section>
  );
}

function AdvertisersPage() {
  const { listings, error, isDemo } = useInventory();
  const [selectedChannels, setSelectedChannels] = useState([]);
  const [format, setFormat] = useState("all");
  const [physicalOnly, setPhysicalOnly] = useState(false);
  const filtered = listings.filter((listing) => {
    if (physicalOnly && listing.channel !== "backdrop") return false;
    if (selectedChannels.length && !selectedChannels.includes(listing.channel)) return false;
    if (format !== "all" && !listing.listing_offerings?.some((offer) => offer.format === format)) return false;
    return true;
  });
  function toggleChannel(id) {
    setSelectedChannels((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }
  return (
    <PageIntro eyebrow="For advertisers" title="Plan across people, platforms and places" text="Pick the channels and formats that fit your audience—from TikTok and YouTube to Facebook, X and physical event backdrops.">
      <div className="advertiser-filter-panel">
        <div className="filter-title">Choose channels</div>
        <div className="toggle-list">
          {channels.map(({ id, label, group }) => (
            <label key={id} className={selectedChannels.includes(id) ? "toggle-choice selected" : "toggle-choice"}>
              <input type="checkbox" checked={selectedChannels.includes(id)} onChange={() => toggleChannel(id)} />
              <span>{label}</span><small>{group}</small>
            </label>
          ))}
        </div>
        <label className="physical-toggle"><input type="checkbox" checked={physicalOnly} onChange={(event) => setPhysicalOnly(event.target.checked)} /> Show event / physical inventory only</label>
        <Filter label="Creative format" value={format} onChange={setFormat} options={[["all", "All formats"], ...adFormats.map(({ id, label }) => [id, label])]} />
      </div>
      <div className="campaign-callout">
        <div><strong>Ready to brief a campaign?</strong><span>Choose your target channels, budget and who is responsible for making the creative.</span></div>
        <Link className="button button-primary" to="/advertise">Build campaign brief →</Link>
      </div>
      {isDemo && <DemoNotice />}
      {error && <InlineError text={`Live inventory unavailable: ${error}`} />}
      <div className="inventory-grid">{filtered.map((listing) => <ListingCard key={listing.id} listing={listing} />)}</div>
      {!filtered.length && <EmptyState title="No placements match yet" text="Try a different mix of channels and formats." />}
    </PageIntro>
  );
}

function CampaignPage() {
  const { profile, user } = useAuth();
  const [company, setCompany] = useState(profile.organization || "");
  const [targets, setTargets] = useState([]);
  const [format, setFormat] = useState("short_video");
  const [region, setRegion] = useState(profile.region || "Kenya");
  const [budget, setBudget] = useState("50000-150000");
  const [field, setField] = useState(profile.primary_field || "");
  const [brief, setBrief] = useState("");
  const [responsibility, setResponsibility] = useState("creator");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  function toggleTarget(value) {
    setTargets((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  }

  async function submit(event) {
    event.preventDefault();
    if (!supabase) return setMessage("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel to submit campaigns.");
    if (!targets.length) return setMessage("Choose at least one target channel.");
    setSaving(true);
    setMessage("");
    const { error } = await supabase.from("campaign_briefs").insert({
      advertiser_id: user.id,
      company_name: company.trim(),
      contact_name: profile.display_name || user.email,
      contact_email: user.email,
      target_channel: targets[0],
      target_channels: targets,
      ad_format: format,
      region,
      budget_range: budget,
      niche: field.trim() || "General",
      brief_text: brief.trim(),
      content_responsibility: responsibility,
    });
    setSaving(false);
    if (error) setMessage(error.message);
    else {
      setMessage("Campaign brief submitted. You can track it from your workspace.");
      window.setTimeout(() => navigate("/profile"), 900);
    }
  }

  return (
    <PageIntro eyebrow="Advertiser workspace" title="Create one clear campaign brief" text="Choose platforms and placements, set your budget, and agree who produces the creative before anyone accepts the work.">
      <form className="form-card wide-form" onSubmit={submit}>
        <div className="form-grid">
          <label>Brand or company<input required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Your brand name" /></label>
          <label>Industry / field<input required value={field} onChange={(e) => setField(e.target.value)} placeholder="e.g. fintech, food, beauty" /></label>
          <label>Target region<select value={region} onChange={(e) => setRegion(e.target.value)}><option>Kenya</option><option>East Africa</option><option>Nigeria</option><option>South Africa</option><option>Pan-Africa</option><option>Global</option></select></label>
          <label>Budget range<select value={budget} onChange={(e) => setBudget(e.target.value)}><option value="under-50000">Under KSh 50,000</option><option value="50000-150000">KSh 50,000–150,000</option><option value="150000-500000">KSh 150,000–500,000</option><option value="500000-plus">KSh 500,000+</option></select></label>
        </div>
        <fieldset><legend>Where should the campaign appear?</legend><div className="check-grid">{channels.map(({ id, label }) => <label key={id} className="check-option"><input type="checkbox" checked={targets.includes(id)} onChange={() => toggleTarget(id)} />{label}</label>)}</div></fieldset>
        <div className="form-grid">
          <label>Preferred ad format<select value={format} onChange={(e) => setFormat(e.target.value)}>{adFormats.map(({ id, label, price }) => <option key={id} value={id}>{label} · {price}</option>)}</select></label>
          <label>Who creates the content?<select value={responsibility} onChange={(e) => setResponsibility(e.target.value)}>{Object.entries(formatResponsibility).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        <label>Campaign brief<textarea required rows="5" value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Describe the product, audience, key message and deliverables." /></label>
        <TermsHint responsibility={responsibility} />
        {message && <InlineMessage text={message} />}
        <button className="button button-primary" disabled={saving}>{saving ? "Submitting…" : "Submit campaign brief"}</button>
      </form>
    </PageIntro>
  );
}

function ProfilePage() {
  const { profile, user, refreshProfile } = useAuth();
  const [name, setName] = useState(profile.display_name || "");
  const [organization, setOrganization] = useState(profile.organization || "");
  const [region, setRegion] = useState(profile.region || "");
  const [field, setField] = useState(profile.primary_field || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [website, setWebsite] = useState(profile.website_url || "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [listingTitle, setListingTitle] = useState("");
  const [channel, setChannel] = useState(profile.role === "host" ? "backdrop" : "youtube");
  const [reach, setReach] = useState("");
  const [niche, setNiche] = useState(profile.primary_field || "");
  const [formats, setFormats] = useState([]);
  const [responsibility, setResponsibility] = useState("creator");

  async function saveProfile(event) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase is not configured.");
    setSaving(true);
    setMessage("");
    const { error } = await supabase.from("profiles").update({
      display_name: name.trim(),
      organization: organization.trim(),
      region,
      primary_field: field.trim(),
      bio: bio.trim(),
      website_url: website.trim() || null,
    }).eq("id", user.id);
    setSaving(false);
    if (error) return setMessage(error.message);
    await refreshProfile();
    setMessage("Profile saved.");
  }

  async function addInventory(event) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase is not configured.");
    if (!formats.length) return setMessage("Choose at least one ad format.");
    const reachNumber = Number(reach);
    const minimum = channel === "backdrop" ? 25000 : 5000;
    if (reachNumber < minimum) return setMessage(`This listing needs at least ${minimum.toLocaleString()} followers, views or monthly footfall.`);
    const offerPrice = Number(document.getElementById("offer-price").value) || 10000;
    setSaving(true);
    setMessage("");
    const { error: profileError } = await supabase.from("profiles").update({
      platform: channel,
      reach_metric: channel === "backdrop" ? "footfall" : "followers",
      followers_or_views: reachNumber,
      region,
      primary_field: niche.trim(),
      handle: website || name.trim(),
    }).eq("id", user.id);
    if (profileError) {
      setSaving(false);
      return setMessage(profileError.message);
    }
    const { data: listing, error: listingError } = await supabase.from("listings").insert({
      owner_id: user.id,
      title: listingTitle.trim(),
      channel,
      niche: niche.trim(),
      region,
      reach: reachNumber,
      reach_metric: channel === "backdrop" ? "footfall" : "followers",
      reserve_price_ksh: offerPrice,
      destination_url: website || null,
      status: "open",
    }).select("id").single();
    if (listingError) {
      setSaving(false);
      return setMessage(listingError.message);
    }
    const offers = formats.map((format) => ({
      listing_id: listing.id,
      format,
      starting_price_ksh: offerPrice,
      content_responsibility: responsibility,
    }));
    const { error: offerError } = await supabase.from("listing_offerings").insert(offers);
    setSaving(false);
    if (offerError) return setMessage(`Listing saved, but its formats were not saved: ${offerError.message}`);
    setListingTitle("");
    setReach("");
    setMessage("Inventory listing published.");
  }

  function toggleFormat(id) {
    setFormats((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return (
    <PageIntro eyebrow="My workspace" title={`Welcome, ${profile.display_name || user.email}`} text="Edit your profile and manage the campaigns or advertising inventory associated with your account.">
      <div className="profile-layout">
        <section className="profile-card">
          <div className="profile-badge">{profile.role === "corporate" ? "Advertiser" : profile.role === "host" ? "Event / media partner" : "Creator / publisher"}</div>
          <h2>Public profile</h2>
          <form className="stack-form" onSubmit={saveProfile}>
            <label>Full name<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label>{profile.role === "corporate" ? "Company / brand" : "Channel owner / company"}<input value={organization} onChange={(e) => setOrganization(e.target.value)} /></label>
            <label>Primary field<input value={field} onChange={(e) => setField(e.target.value)} placeholder="e.g. sport, tech, food, general" /></label>
            <label>Region<select value={region} onChange={(e) => setRegion(e.target.value)}><option value="">Select a region</option><option>Kenya</option><option>East Africa</option><option>Nigeria</option><option>South Africa</option><option>Pan-Africa</option><option>Global</option></select></label>
            <label>Website / channel link<input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" /></label>
            <label>About<textarea rows="4" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell people what you do and who you reach." /></label>
            {message && <InlineMessage text={message} />}
            <button className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
          </form>
        </section>
        <section className="profile-card">
          {profile.role === "corporate" ? (
            <>
              <div className="profile-badge">Campaigns</div><h2>Advertise on backdrop.online</h2>
              <p>Build a campaign brief for one or more channels, choose content ownership and keep your submitted briefs in one place.</p>
              <Link to="/advertise" className="button button-dark">Create a campaign brief →</Link>
              <MyCampaigns />
              <MyBids role={profile.role} />
            </>
          ) : (
            <>
              <div className="profile-badge">Seller workspace</div><h2>Offer advertising inventory</h2>
              <p>As a creator, publisher, event or media company, choose a field, channels and the ad formats you are willing to sell.</p>
              <form className="stack-form" onSubmit={addInventory}>
                <label>Listing title<input required value={listingTitle} onChange={(e) => setListingTitle(e.target.value)} placeholder="e.g. Nairobi home & design channel" /></label>
                <label>Channel<select value={channel} onChange={(e) => setChannel(e.target.value)}>{channels.filter((item) => profile.role === "host" || item.id !== "backdrop").map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></label>
                <label>Followers / monthly views / footfall<input required type="number" min={channel === "backdrop" ? 25000 : 5000} value={reach} onChange={(e) => setReach(e.target.value)} /></label>
                <label>Field / niche<input required value={niche} onChange={(e) => setNiche(e.target.value)} placeholder="Choose a specialty or General" /></label>
                <fieldset><legend>Formats available</legend><div className="check-grid">{adFormats.map(({ id, label }) => <label key={id} className="check-option"><input type="checkbox" checked={formats.includes(id)} onChange={() => toggleFormat(id)} />{label}</label>)}</div></fieldset>
                <label>Starting price per format (KSh)<input id="offer-price" type="number" min="1" defaultValue="10000" required /></label>
                <label>Who produces the content?<select value={responsibility} onChange={(e) => setResponsibility(e.target.value)}>{Object.entries(formatResponsibility).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                {message && <InlineMessage text={message} />}
                <button className="button button-primary" disabled={saving}>{saving ? "Publishing…" : "Publish inventory"}</button>
              </form>
              <MyInventory />
              <MyBids role={profile.role} />
            </>
          )}
        </section>
      </div>
    </PageIntro>
  );
}

function MyCampaigns() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) return;
    supabase.from("campaign_briefs").select("id,company_name,target_channels,target_channel,region,budget_range,status,created_at")
      .eq("advertiser_id", user.id).order("created_at", { ascending: false })
      .then(({ data, error: queryError }) => {
        if (queryError) setError(queryError.message);
        else setItems(data || []);
      });
  }, [user.id]);
  return <div className="my-records"><h3>My campaign briefs</h3>{error && <InlineError text={error} />}{items.length ? items.map((item) => <article key={item.id}><strong>{item.company_name}</strong><span>{(item.target_channels || [item.target_channel]).map(channelLabel).join(", ")} · {item.region}</span><small>{item.status} · {item.budget_range}</small></article>) : <p>No campaign briefs yet.</p>}</div>;
}

function MyInventory() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) return;
    supabase.from("listings").select("id,title,channel,reach,status").eq("owner_id", user.id).order("created_at", { ascending: false })
      .then(({ data, error: queryError }) => {
        if (queryError) setError(queryError.message);
        else setItems(data || []);
      });
  }, [user.id]);
  return <div className="my-records"><h3>My inventory</h3>{error && <InlineError text={error} />}{items.length ? items.map((item) => <article key={item.id}><strong>{item.title}</strong><span>{channelLabel(item.channel)} · {Number(item.reach).toLocaleString()} reach</span><small>{item.status}</small></article>) : !error && <p>No inventory listings yet.</p>}</div>;
}

function MyBids({ role }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [savingId, setSavingId] = useState("");
  useEffect(() => {
    if (!supabase) return;
    let query = supabase.from("bids")
      .select("id,amount_ksh,status,created_at,listings!inner(title,channel,owner_id)")
      .order("created_at", { ascending: false })
      .limit(50);
    query = role === "corporate" ? query.eq("advertiser_id", user.id) : query.eq("listings.owner_id", user.id);
    query.then(({ data, error: queryError }) => {
      if (queryError) setError(queryError.message);
      else setItems(data || []);
    });
  }, [role, user.id]);
  async function acceptOffer(id) {
    setSavingId(id);
    setError("");
    setMessage("");
    const { error: acceptError } = await supabase.rpc("accept_bid", { p_bid_id: id });
    setSavingId("");
    if (acceptError) return setError(acceptError.message);
    setItems((current) => current.map((item) => item.id === id ? { ...item, status: "accepted" } : item));
    setMessage("Offer accepted. The escrow record is awaiting the advertiser's deposit.");
  }
  const heading = role === "corporate" ? "My bids" : "Offers on my inventory";
  return (
    <div className="my-records">
      <h3>{heading}</h3>
      {error && <InlineError text={error} />}
      {message && <InlineMessage text={message} />}
      {items.length ? items.map((item) => (
        <article key={item.id}>
          <strong>{item.listings.title}</strong>
          <span>{channelLabel(item.listings.channel)} · {money(item.amount_ksh)}</span>
          <small>{item.status} · {formatDate(item.created_at)}</small>
          {role !== "corporate" && item.status === "pending" && <button className="button button-small button-primary" disabled={savingId === item.id} onClick={() => acceptOffer(item.id)}>{savingId === item.id ? "Accepting…" : "Accept offer"}</button>}
        </article>
      )) : !error && <p>{role === "corporate" ? "No bids submitted yet." : "No offers received yet."}</p>}
    </div>
  );
}

function CompletedAds() {
  const [records, setRecords] = useState([]);
  const [demoRecords, setDemoRecords] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) return;
    Promise.all([
      supabase.from("completed_ads").select("id,advertiser_name,provider_name,channel,ad_format,amount_paid,paid_at,completed_at")
        .eq("status", "completed").eq("is_public", true).order("paid_at", { ascending: false }).limit(50),
      supabase.from("demo_completed_ads").select("id,advertiser_name,provider_name,channel,ad_format,amount_paid,paid_at,completed_at")
        .order("paid_at", { ascending: false }),
    ]).then(([realResult, demoResult]) => {
      if (realResult.error) setError(realResult.error.message);
      else setRecords(realResult.data || []);
      if (!demoResult.error) setDemoRecords(demoResult.data || []);
    });
  }, []);
  const rows = records.length ? records.map((item) => ({
    id: item.id,
    advertiser: item.advertiser_name,
    paidTo: item.provider_name,
    channel: item.channel,
    format: item.ad_format,
    amount: item.amount_paid,
    paidAt: item.paid_at,
    completedAt: item.completed_at,
    isDemo: false,
  })) : (demoRecords.length ? demoRecords.map((item) => ({
    id: item.id,
    advertiser: item.advertiser_name,
    paidTo: item.provider_name,
    channel: item.channel,
    format: item.ad_format,
    amount: item.amount_paid,
    paidAt: item.paid_at,
    completedAt: item.completed_at,
    isDemo: true,
  })) : demoCompletedAds);
  return (
    <div className="completed-panel">
      <div className="panel-heading"><div><span className="eyebrow">Completed & paid</span><h2>Real work. Clear receipts.</h2></div><span className="demo-label">Sample results clearly marked</span></div>
      {error && <InlineError text={`Completed ads unavailable: ${error}`} />}
      <div className="table-wrap"><table><thead><tr><th>Advertiser</th><th>Paid to</th><th>Channel & format</th><th>Paid</th><th>Completed</th></tr></thead>
        <tbody>{rows.map((item) => <tr key={item.id}><td>{item.advertiser}{item.isDemo && <small className="sample-chip">SAMPLE</small>}</td><td>{item.paidTo}</td><td>{channelLabel(item.channel)}<small>{formatLabel(item.format)}</small></td><td className="money-cell">{money(item.amount)}</td><td>{formatDate(item.completedAt)}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}

function StandardsPage() {
  const responsibility = [
    ["Creator-made", "The creator or publisher makes the agreed content and submits it for review."],
    ["Advertiser-supplied", "The advertiser supplies final copy, artwork or footage; the creator posts or places it as agreed."],
    ["Platform-coordinated", "The marketplace coordinates production or editing. Scope, deadlines and fees are agreed before acceptance."],
    ["Co-created", "Both sides contribute. The brief records who supplies each asset and who approves the final version."],
  ];
  return (
    <PageIntro eyebrow="Shared standards" title="Clear ad terms before work begins" text="Choose the content format, scope, approvals, ownership and payment terms up front. Never rely on an unclear promise in a message thread.">
      <div className="standards-grid">
        <section className="standards-card"><span className="eyebrow">Formats & relative pricing</span><h2>Price reflects effort and reach.</h2><p>Indicative ranking only. The final price is set by the seller and agreed in the campaign brief.</p>
          <div className="format-rank">{[...adFormats].reverse().map((item, index) => <div className="rank-row" key={item.id}><span className="rank-number">{String(index + 1).padStart(2, "0")}</span><strong>{item.label}</strong><span className={`price-tier tier-${item.price.toLowerCase().replace(/[^a-z]/g, "")}`}>{item.price}</span></div>)}</div>
        </section>
        <section className="standards-card"><span className="eyebrow">Content ownership</span><h2>Who makes the creative?</h2><div className="responsibility-list">{responsibility.map(([title, text]) => <article key={title}><span className="responsibility-check">✓</span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div></section>
      </div>
      <section className="terms-box"><h2>Every accepted campaign should say</h2><div className="terms-list"><span>✓ Deliverables and publishing dates</span><span>✓ Review rounds and approval deadline</span><span>✓ Paid amount, currency and payment date</span><span>✓ Usage rights, duration and platforms</span><span>✓ Disclosure and brand safety expectations</span><span>✓ Cancellation, revision and late-payment terms</span></div><p>These marketplace guidelines are not legal advice. Parties should agree on jurisdiction-specific contract terms for larger engagements.</p></section>
    </PageIntro>
  );
}

function ListingCard({ listing }) {
  const offers = listing.listing_offerings || [];
  const price = offers.length ? Math.min(...offers.map((offer) => Number(offer.starting_price_ksh || listing.reserve_price_ksh))) : Number(listing.reserve_price_ksh || 0);
  const formatIds = offers.length ? offers.map((offer) => offer.format) : demoCreators.find((item) => item.id === listing.id)?.formats || [];
  return (
    <article className="inventory-card">
      <div className="listing-top"><span className="channel-tag">{channelLabel(listing.channel)}</span>{listing.is_demo && <span className="sample-chip">SAMPLE</span>}</div>
      <h3>{listing.title}</h3>
      <p className="listing-owner">{listing.profiles?.display_name || listing.profiles?.handle || "Independent media partner"} · {listing.region || "Global"}</p>
      <p className="listing-description">{listing.niche || "General audience"} · {Number(listing.reach || 0).toLocaleString()} followers / monthly reach</p>
      <div className="format-tags">{formatIds.slice(0, 3).map((id) => <span key={id}>{formatLabel(id)}</span>)}</div>
      <div className="listing-bottom"><div><small>Starting from</small><strong>{money(price)}</strong></div><Link className="button button-small button-dark" to="/advertise">Brief this placement</Link></div>
    </article>
  );
}

function BidCard({ listing }) {
  const { user, profile } = useAuth();
  const [amount, setAmount] = useState(Number(listing.reserve_price_ksh || 0));
  const [brief, setBrief] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  async function placeBid(event) {
    event.preventDefault();
    if (!user) return setMessage("Sign in as an advertiser to place a bid.");
    if (profile?.role !== "corporate") return setMessage("Only advertiser accounts can place bids.");
    if (!supabase) return setMessage("Supabase is not configured.");
    setSaving(true);
    const { error } = await supabase.from("bids").insert({
      listing_id: listing.id,
      advertiser_id: user.id,
      amount_ksh: Number(amount),
      brief_text: brief.trim() || `Bid for ${listing.title}`,
      status: "pending",
    });
    setSaving(false);
    setMessage(error ? error.message : "Bid submitted. The seller will see it in their workspace.");
  }
  return (
    <article className="inventory-card bid-card">
      <div className="listing-top"><span className="channel-tag">{channelLabel(listing.channel)}</span>{listing.is_demo && <span className="sample-chip">SAMPLE</span>}</div>
      <h3>{listing.title}</h3><p className="listing-owner">Offered by {listing.profiles?.display_name || listing.profiles?.handle || "Media partner"}</p>
      <p className="listing-description">{Number(listing.reach || 0).toLocaleString()} audience reach · {listing.region || "Global"} · {listing.niche || "General field"}</p>
      <form className="bid-form" onSubmit={placeBid}>
        <label>Your offer (KSh)<input type="number" min={Number(listing.reserve_price_ksh || 1)} required value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
        <label>Campaign note<input value={brief} onChange={(event) => setBrief(event.target.value)} placeholder="Optional note for the seller" /></label>
        {message && <InlineMessage text={message} />}
        {!user && <Link className="text-link" to="/login?role=corporate">Sign in as an advertiser to bid →</Link>}
        <button className="button button-primary" disabled={saving || listing.is_demo}>{listing.is_demo ? "Sample listing" : saving ? "Submitting…" : "Place bid"}</button>
      </form>
    </article>
  );
}

function PageIntro({ eyebrow, title, text, children }) {
  return <div className="page-wrap"><div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p></div>{children}</div>;
}

function Filter({ label, value, onChange, options }) {
  return <label className="filter-select"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>;
}

function TermsHint({ responsibility }) {
  return <aside className="terms-hint"><strong>Before the campaign goes live</strong><span>{formatResponsibility[responsibility]}. Agree the publishing date, approval window and usage rights with the seller.</span><Link to="/standards">Review marketplace standards →</Link></aside>;
}

function AuthPage() {
  const { user, profile, loading, authError, supabaseReady, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const roleParam = params.get("role");
  const requestedRole = roles.some((role) => role.id === roleParam) ? roleParam : "corporate";
  const returnTo = params.get("returnTo") || (requestedRole === "corporate" ? "/advertise" : "/profile");
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [role, setRole] = useState(requestedRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    if (user && profile && !loading) navigate(returnTo, { replace: true });
  }, [user, profile, loading, navigate, returnTo]);

  async function submit(event) {
    event.preventDefault();
    if (!supabase) return setMessage("Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the Vercel project to enable accounts.");
    setBusy(true);
    setMessage("");
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { display_name: name.trim(), role } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) return setMessage(result.error.message);
    if (mode === "signup" && !result.data.session) {
      setMessage("Check your email to confirm the account, then return to sign in.");
      setMode("signin");
      return;
    }
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return setMessage(userError?.message || "Sign-in did not complete.");
    const { data: savedProfile, error: profileError } = await supabase.from("profiles").select("*").eq("id", userData.user.id).maybeSingle();
    if (profileError) return setMessage(profileError.message);
    if (mode === "signin") {
      if (!savedProfile || savedProfile.role !== role) {
        await supabase.auth.signOut();
        return setMessage("This account has a different role. Select the role assigned to this account.");
      }
      if (savedProfile.display_name && savedProfile.display_name.trim().toLocaleLowerCase() !== name.trim().toLocaleLowerCase()) {
        await supabase.auth.signOut();
        return setMessage("The name does not match this account. Use the profile name.");
      }
      if (!savedProfile.display_name) {
        const { error } = await supabase.from("profiles").update({ display_name: name.trim() }).eq("id", userData.user.id);
        if (error) return setMessage(error.message);
      }
    }
    navigate(returnTo, { replace: true });
  }

  async function socialLogin(provider) {
    if (!supabase) return setMessage("Supabase is not configured yet.");
    if (!name.trim()) return setMessage("Enter your name before continuing with social sign-in.");
    setBusy(true);
    sessionStorage.setItem("backdrop.pendingRole", JSON.stringify({ name: name.trim(), role }));
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}${returnTo}` } });
    if (error) {
      sessionStorage.removeItem("backdrop.pendingRole");
      setBusy(false);
      setMessage(error.message);
    }
  }

  return (
    <PageIntro eyebrow="Your account" title={mode === "signup" ? "Create your workspace" : "Sign in to the right workspace"} text="Name and account type are required so campaigns and advertising inventory open in the correct place.">
      <form className="form-card auth-card" onSubmit={submit}>
        <div className="auth-role-grid">{roles.map((item) => <button type="button" className={role === item.id ? "role-choice selected" : "role-choice"} key={item.id} onClick={() => setRole(item.id)}><strong>{item.label}</strong><span>{item.description}</span></button>)}</div>
        <label>Full name<input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Email<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Password<input required type="password" minLength="8" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        {message && <InlineMessage text={message} />}
        {authError && <InlineError text={authError} />}
        {signOutError && <InlineError text={signOutError} />}
        {user && !profile && <button type="button" className="mode-toggle" onClick={async () => {
          try {
            setSignOutError("");
            await signOut();
          } catch (error) {
            setSignOutError(error.message);
          }
        }}>Sign out to use a different account</button>}
        { !supabaseReady && <InlineMessage text="Demo browsing works now; account and write actions need the Supabase public URL and anon/publishable key." /> }
        <button className="button button-primary full-button" disabled={busy}>{busy ? "Working…" : mode === "signup" ? "Create account" : "Sign in"}</button>
        <button type="button" className="mode-toggle" onClick={() => { setMessage(""); setMode((current) => current === "signin" ? "signup" : "signin"); }}>{mode === "signup" ? "Already registered? Sign in" : "New here? Create an account"}</button>
        <div className="social-divider">or continue with</div>
        <div className="social-row">
          <button type="button" onClick={() => socialLogin("google")} disabled={busy}>Google</button>
          <button type="button" onClick={() => socialLogin("facebook")} disabled={busy}>Facebook</button>
          <button type="button" onClick={() => socialLogin("tiktok")} disabled={busy}>TikTok</button>
        </div>
        <p className="auth-footnote">Enable Google and Facebook in Supabase Auth. TikTok requires a configured custom OAuth provider. Allowlist this app URL for each provider.</p>
      </form>
    </PageIntro>
  );
}

function Loading() {
  return <div className="loading-state"><span className="spinner" /> Loading…</div>;
}

function Notice({ title, text, action }) {
  return <div className="notice-page"><h1>{title}</h1><p>{text}</p>{action}</div>;
}

function InlineError({ text }) {
  return <p className="inline-error" role="alert">{text}</p>;
}

function InlineMessage({ text }) {
  return <p className="inline-message" role="status">{text}</p>;
}

function EmptyState({ title, text }) {
  return <div className="empty-state"><h3>{title}</h3><p>{text}</p></div>;
}

function DemoNotice() {
  return <p className="demo-notice"><strong>Demo inventory:</strong> these example profiles and prices are clearly labeled sample content; live inventory loads when Supabase is configured.</p>;
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

function NotFound() {
  return <Notice title="Page not found" text="That page may have moved. Explore live bids or return home." action={<Link to="/marketplace" className="button button-primary">Browse marketplace</Link>} />;
}

export default function App() {
  return <Layout />;
}
