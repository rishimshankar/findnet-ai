"use client";
import { useState, useCallback } from "react";
import Icon from "@/components/Icon";
import {
  CATEGORIES, COLORS, BRANDS, CATEGORY_EMOJI,
  SAMPLE_LOST, SAMPLE_FOUND, SAMPLE_ALERTS,
  computeMatchScore, timeAgo,
  type Item, type Alert,
} from "@/lib/data";

// ─── SUB-COMPONENTS ──────────────────────────────────────────────────────────

function GridDots() {
  return (
    <svg className="grid-dots" viewBox="0 0 200 200">
      {Array.from({ length: 100 }, (_, i) => {
        const x = (i % 10) * 22 + 5;
        const y = Math.floor(i / 10) * 22 + 5;
        const dist = Math.sqrt((x - 100) ** 2 + (y - 100) ** 2);
        const delay = dist * 0.01;
        return (
          <circle key={i} cx={x} cy={y} r={dist < 60 ? 2.5 : 1.5}
            fill={dist < 60 ? "var(--accent)" : "var(--text-muted)"}
            opacity={dist < 60 ? 0.8 : 0.3}>
            <animate attributeName="opacity" values={dist < 60 ? "0.8;0.3;0.8" : "0.3;0.15;0.3"} dur="3s" begin={`${delay}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
    </svg>
  );
}

function MapView({ lostItems, foundItems }: { lostItems: Item[]; foundItems: Item[] }) {
  const pins = [
    ...lostItems.map(i => ({ ...i, pinType: i.smartTag ? "smart" : "lost" })),
    ...foundItems.map(i => ({ ...i, pinType: "found" })),
  ];
  const lats = pins.map(p => p.lat);
  const lngs = pins.map(p => p.lng);
  const minLat = Math.min(...lats) - 0.005;
  const maxLat = Math.max(...lats) + 0.005;
  const minLng = Math.min(...lngs) - 0.005;
  const maxLng = Math.max(...lngs) + 0.005;

  return (
    <div className="map-container">
      <div className="map-grid" />
      {pins.map((p, i) => {
        const left = ((p.lng - minLng) / (maxLng - minLng)) * 100;
        const top = ((maxLat - p.lat) / (maxLat - minLat)) * 100;
        const cls = p.pinType === "found" ? "found-pin" : p.pinType === "smart" ? "smart-pin" : "lost-pin";
        return (
          <div key={p.id} className={`map-pin ${cls}`}
            style={{ left: `${Math.max(8, Math.min(92, left))}%`, top: `${Math.max(8, Math.min(92, top))}%`, animationDelay: `${i * 0.3}s` }}
            title={`${p.category}: ${p.desc.slice(0, 40)}...`}>
            <div className="ping" style={{ animationDelay: `${i * 0.3}s` }} />
          </div>
        );
      })}
      <div className="map-legend">
        <div className="map-legend-item"><div className="map-legend-dot" style={{ background: "var(--lost)" }} /> Lost</div>
        <div className="map-legend-item"><div className="map-legend-dot" style={{ background: "var(--found)" }} /> Found</div>
        <div className="map-legend-item"><div className="map-legend-dot" style={{ background: "var(--accent)" }} /> Smart Tag</div>
      </div>
    </div>
  );
}

function ItemCard({ item, onClick }: { item: Item; onClick: (i: Item) => void }) {
  const isLost = item.type === "lost";
  const statusClass = item.status === "matched" ? "matched" : isLost ? "lost" : "found";
  const statusLabel = item.status === "matched" ? "Matched" : isLost ? "Lost" : "Found";

  return (
    <div className="item-card" onClick={() => onClick(item)}>
      <div className="item-card-top">
        <span className={`item-card-badge ${statusClass}`}>{statusLabel}</span>
        <span className="item-card-time">{timeAgo(item.time)}</span>
      </div>
      <div className="item-card-title">
        <span>{CATEGORY_EMOJI[item.category] || "📦"}</span>
        {item.color} {item.brand !== "Unknown" && item.brand !== "Generic" ? item.brand + " " : ""}{item.category}
        {item.smartTag && <span className="smart-tag-badge"><Icon name="bluetooth" size={10} /> {item.smartTag}</span>}
      </div>
      <div className="item-card-desc">{item.desc}</div>
      <div className="item-card-meta">
        <span className="item-card-meta-item"><Icon name="tag" size={14} /> {item.location}</span>
        {isLost && item.radius && <span className="item-card-meta-item"><Icon name="radar" size={14} /> {item.radius}m</span>}
        <span className="item-card-meta-item"><Icon name="shield" size={14} /> {item.userId}</span>
      </div>
      {item.matchScore && (
        <div className="match-bar">
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>AI Match</span>
          <div className="match-bar-track">
            <div className="match-bar-fill" style={{
              width: `${item.matchScore}%`,
              background: item.matchScore > 80 ? "var(--success)" : item.matchScore > 50 ? "var(--warning)" : "var(--danger)"
            }} />
          </div>
          <span className="match-bar-label" style={{
            color: item.matchScore > 80 ? "var(--success)" : item.matchScore > 50 ? "var(--warning)" : "var(--danger)"
          }}>{item.matchScore}%</span>
        </div>
      )}
    </div>
  );
}

function ReportModal({ mode, onClose, onSubmit }: { mode: "lost" | "found"; onClose: () => void; onSubmit: (i: Item) => void }) {
  const isLost = mode === "lost";
  const [form, setForm] = useState({
    category: "", color: "", brand: "", desc: "", location: "",
    radius: 300, smartTag: false, smartTagType: "airtag",
  });
  const update = (k: string, v: string | number | boolean) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = () => {
    if (!form.category || !form.desc || !form.location) return;
    onSubmit({
      id: `${isLost ? "l" : "f"}${Date.now()}`,
      type: isLost ? "lost" : "found",
      category: form.category,
      color: form.color || "Unknown",
      brand: form.brand || "Unknown",
      desc: form.desc,
      location: form.location,
      lat: 40.74 + (Math.random() - 0.5) * 0.04,
      lng: -73.99 + (Math.random() - 0.5) * 0.02,
      time: Date.now(),
      status: isLost ? "searching" : "unclaimed",
      matchScore: null,
      userId: `anon_${Math.random().toString(36).slice(2, 6)}`,
      radius: isLost ? form.radius : null,
      photo: null,
      smartTag: form.smartTag ? form.smartTagType : null,
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isLost ? "Report Lost Item" : "Report Found Item"}</h2>
          <button className="modal-close" onClick={onClose}><Icon name="x" size={16} /></button>
        </div>

        <div className="form-group">
          <label className="form-label">Category</label>
          <div className="form-chips">
            {CATEGORIES.map(c => (
              <button key={c} className={`form-chip ${form.category === c ? "selected" : ""}`}
                onClick={() => update("category", c)}>
                {CATEGORY_EMOJI[c]} {c}
              </button>
            ))}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Color</label>
            <select className="form-input form-select" value={form.color} onChange={e => update("color", e.target.value)}>
              <option value="">Select color</option>
              {COLORS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Brand (optional)</label>
            <select className="form-input form-select" value={form.brand} onChange={e => update("brand", e.target.value)}>
              <option value="">Select brand</option>
              {BRANDS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-input form-textarea" placeholder={isLost ? "Describe your lost item in detail..." : "Describe the item you found..."}
            value={form.desc} onChange={e => update("desc", e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">{isLost ? "Where did you lose it?" : "Where did you find it?"}</label>
          <input className="form-input" placeholder="e.g. 5th Ave & 23rd St"
            value={form.location} onChange={e => update("location", e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Photo (optional)</label>
          <div className="photo-upload">
            <div style={{ marginBottom: 8 }}><Icon name="camera" size={28} /></div>
            <div style={{ fontSize: 13 }}>Click to upload or drag & drop</div>
            <div style={{ fontSize: 11, marginTop: 4, color: "var(--text-muted)" }}>AI will cross-reference with {isLost ? "found" : "lost"} reports</div>
          </div>
        </div>

        {isLost && (
          <>
            <div className="form-group">
              <label className="form-label">Search Radius</label>
              <div className="slider-container">
                <input type="range" className="slider" min="100" max="2000" step="50"
                  value={form.radius} onChange={e => update("radius", parseInt(e.target.value))} />
                <span className="slider-value">{form.radius}m</span>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Smart Tag Connected?</label>
              <div className="smart-tag-toggle">
                <button className={`toggle ${form.smartTag ? "on" : ""}`} onClick={() => update("smartTag", !form.smartTag)} />
                <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  {form.smartTag ? "Yes — enhanced tracking enabled" : "No smart tag"}
                </span>
              </div>
              {form.smartTag && (
                <div className="form-chips" style={{ marginTop: 10 }}>
                  {(["airtag", "smarttag", "tile"] as const).map(t => (
                    <button key={t} className={`form-chip ${form.smartTagType === t ? "selected" : ""}`}
                      onClick={() => update("smartTagType", t)}>
                      {t === "airtag" ? "Apple AirTag" : t === "smarttag" ? "Samsung SmartTag" : "Tile"}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <button className={`btn-submit ${isLost ? "" : "found-btn"}`} onClick={handleSubmit}>
          {isLost ? <><Icon name="search" size={18} /> Broadcast Alert</> : <><Icon name="check" size={18} /> Submit Found Report</>}
        </button>
      </div>
    </div>
  );
}

function MatchDetailModal({ lost, found, onClose }: { lost: Item; found: Item; onClose: () => void }) {
  const score = computeMatchScore(lost, found);
  const factors = [
    { name: "Category", val: lost.category === found.category ? 35 : 0, max: 35 },
    { name: "Color", val: lost.color === found.color ? 25 : 0, max: 25 },
    { name: "Brand", val: lost.brand !== "Unknown" && found.brand !== "Unknown" && lost.brand === found.brand ? 15 : 0, max: 15 },
    { name: "Proximity", val: 12, max: 20 },
    { name: "Description", val: 6, max: 15 },
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">AI Match Analysis</h2>
          <button className="modal-close" onClick={onClose}><Icon name="x" size={16} /></button>
        </div>
        <div className="match-detail">
          <div className="match-pair">
            <div className="match-pair-card">
              <div className="item-card-badge lost" style={{ marginBottom: 8 }}>Lost</div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{CATEGORY_EMOJI[lost.category]} {lost.color} {lost.category}</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{lost.desc.slice(0, 60)}...</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>{lost.location}</div>
            </div>
            <div className="match-pair-arrow">⟷</div>
            <div className="match-pair-card">
              <div className="item-card-badge found" style={{ marginBottom: 8 }}>Found</div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{CATEGORY_EMOJI[found.category]} {found.color} {found.category}</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{found.desc.slice(0, 60)}...</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>{found.location}</div>
            </div>
          </div>

          <div className="match-score-big">
            <div className="match-score-circle">{score}%</div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Match Confidence</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>AI analyzed 5 matching factors</div>
            <div className="match-factors">
              {factors.map(f => (
                <div className="match-factor" key={f.name}>
                  <span className="match-factor-name">{f.name}</span>
                  <span className={`match-factor-score ${f.val >= f.max * 0.7 ? "high" : f.val >= f.max * 0.4 ? "med" : "low"}`}>
                    +{f.val}/{f.max}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="btn-row">
            <button className="btn-primary" onClick={onClose}><Icon name="check" size={16} /> Confirm Match</button>
            <button className="btn-secondary" onClick={onClose}><Icon name="x" size={16} /> Not a Match</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── FEATURES DATA ───────────────────────────────────────────────────────────
const FEATURES = [
  { icon: "search", color: "var(--accent)", bg: "var(--accent-soft)", title: "Decentralized Search", desc: "When you report a lost item, AI anonymously alerts all app users in the area with a description." },
  { icon: "camera", color: "var(--found)", bg: "var(--success-soft)", title: "AI Image Matching", desc: "Upload photos of found items and our AI cross-references them with all active loss reports." },
  { icon: "shield", color: "#a78bfa", bg: "rgba(167,139,250,0.1)", title: "Privacy-First Design", desc: "Uses Bluetooth and WiFi proximity pings without ever tracking your exact location." },
  { icon: "bluetooth", color: "var(--accent)", bg: "var(--accent-soft)", title: "Smart Tag Integration", desc: "Works with Apple AirTags, Samsung SmartTags, and Tile — plus crowd-sourced tracking for non-smart items." },
  { icon: "zap", color: "var(--warning)", bg: "var(--warning-soft)", title: "Real-Time AI Matching", desc: "Analyzes category, color, brand, proximity, and descriptions to find potential matches with confidence scores." },
  { icon: "users", color: "var(--found)", bg: "var(--success-soft)", title: "Community Network", desc: "Every user becomes a potential finder. The more people on the network, the higher the recovery rate." },
];

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function FindNetApp() {
  const [tab, setTab] = useState("dashboard");
  const [lostItems, setLostItems] = useState(SAMPLE_LOST);
  const [foundItems, setFoundItems] = useState(SAMPLE_FOUND);
  const [alerts] = useState(SAMPLE_ALERTS);
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState<"lost" | "found" | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<{ lost: Item; found: Item } | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string; icon: string }[]>([]);

  const addToast = useCallback((text: string, icon = "check") => {
    const id = Date.now();
    setToasts(t => [...t, { id, text, icon }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);

  const handleSubmitReport = (item: Item) => {
    if (item.type === "lost") {
      setLostItems(p => [item, ...p]);
      addToast("Lost item reported — broadcasting alert to nearby users!", "bell");
      setTimeout(() => {
        const bestMatch = foundItems.reduce<{ item: Item; score: number } | null>((best, f) => {
          const s = computeMatchScore(item, f);
          return s > (best?.score || 0) ? { item: f, score: s } : best;
        }, null);
        if (bestMatch && bestMatch.score > 40) {
          addToast(`AI found a potential match (${bestMatch.score}% confidence)!`, "zap");
        }
      }, 2500);
    } else {
      setFoundItems(p => [item, ...p]);
      addToast("Found item submitted — AI is searching for matches...", "search");
      setTimeout(() => {
        const bestMatch = lostItems.reduce<{ item: Item; score: number } | null>((best, l) => {
          const s = computeMatchScore(l, item);
          return s > (best?.score || 0) ? { item: l, score: s } : best;
        }, null);
        if (bestMatch && bestMatch.score > 40) {
          const updatedItem = { ...item, matchScore: bestMatch.score, matchedTo: bestMatch.item.id };
          setFoundItems(p => p.map(f => f.id === item.id ? updatedItem : f));
          addToast(`Match found! ${bestMatch.score}% match with a lost ${bestMatch.item.category}`, "zap");
        }
      }, 3000);
    }
  };

  const handleItemClick = (item: Item) => {
    if (item.status === "matched" || (item.matchScore && item.matchScore > 60)) {
      const other = item.type === "lost"
        ? foundItems.find(f => f.matchedTo === item.id)
        : lostItems.find(l => l.id === item.matchedTo);
      if (other) {
        const lost = item.type === "lost" ? item : other;
        const found = item.type === "found" ? item : other;
        setSelectedMatch({ lost, found });
      }
    }
  };

  const allItems = [...lostItems, ...foundItems].sort((a, b) => b.time - a.time);
  const filteredItems = filter === "all" ? allItems
    : filter === "lost" ? [...lostItems].sort((a, b) => b.time - a.time)
    : [...foundItems].sort((a, b) => b.time - a.time);
  const matchedCount = allItems.filter(i => i.status === "matched" || (i.matchScore && i.matchScore > 60)).length;

  return (
    <>
      {/* HEADER */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <div className="logo-icon">📡</div>
            <span>FindNet<span style={{ color: "var(--accent)" }}>.ai</span></span>
          </div>
          <nav className="nav-tabs">
            {[
              { id: "dashboard", label: "Dashboard", icon: "inbox" },
              { id: "map", label: "Live Map", icon: "map" },
              { id: "features", label: "How It Works", icon: "zap" },
            ].map(t => (
              <button key={t.id} className={`nav-tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={15} /> {t.label}
              </button>
            ))}
          </nav>
          <div className="header-actions">
            <button className="btn-icon" onClick={() => addToast("3 new alerts in your area", "bell")}>
              <Icon name="bell" size={18} />
              <span className="badge">3</span>
            </button>
            <button className="btn-primary" style={{ padding: "8px 16px", fontSize: 13 }} onClick={() => setModal("lost")}>
              <Icon name="plus" size={16} /> Report
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: "0 auto", padding: 24 }}>
        {/* HERO */}
        {tab === "dashboard" && (
          <section className="hero">
            <div className="hero-content">
              <div className="hero-badge"><Icon name="radar" size={14} /> AI-Powered Recovery Network</div>
              <h1>Never lose your <span>stuff</span> for good.</h1>
              <p>AI-powered crowd-sourced item recovery. Report lost items, and our network of anonymous helpers gets instant alerts. Found something? AI matches it to its owner.</p>
              <div className="hero-actions">
                <button className="btn-primary" onClick={() => setModal("lost")}><Icon name="search" size={16} /> I Lost Something</button>
                <button className="btn-secondary" onClick={() => setModal("found")}><Icon name="eye" size={16} /> I Found Something</button>
              </div>
              <div className="hero-stats">
                <div><div className="hero-stat-value">{lostItems.length + foundItems.length}</div><div className="hero-stat-label">Active Reports</div></div>
                <div><div className="hero-stat-value">{matchedCount}</div><div className="hero-stat-label">AI Matches</div></div>
                <div><div className="hero-stat-value">2.4k</div><div className="hero-stat-label">Network Users</div></div>
                <div><div className="hero-stat-value">89%</div><div className="hero-stat-label">Recovery Rate</div></div>
              </div>
            </div>
            <GridDots />
          </section>
        )}

        {/* STATS */}
        {tab === "dashboard" && (
          <div className="stats-bar">
            <div className="stat-card">
              <div className="stat-card-label"><Icon name="search" size={14} /> Active Searches</div>
              <div className="stat-card-value">{lostItems.filter(i => i.status === "searching").length}</div>
              <div className="stat-card-delta">↑ 2 today</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label"><Icon name="inbox" size={14} /> Found Items</div>
              <div className="stat-card-value">{foundItems.length}</div>
              <div className="stat-card-delta">↑ 1 today</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label"><Icon name="zap" size={14} /> AI Matches</div>
              <div className="stat-card-value" style={{ color: "var(--warning)" }}>{matchedCount}</div>
              <div className="stat-card-delta">87% avg confidence</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label"><Icon name="bluetooth" size={14} /> Smart Tags</div>
              <div className="stat-card-value">{lostItems.filter(i => i.smartTag).length}</div>
              <div className="stat-card-delta">AirTag, SmartTag</div>
            </div>
          </div>
        )}

        {/* DASHBOARD FEED + SIDEBAR */}
        {tab === "dashboard" && (
          <div className="content-grid">
            <div>
              <div className="feed-header">
                <div className="feed-title">Recent Activity</div>
                <div className="feed-filter">
                  {(["all", "lost", "found"] as const).map(f => (
                    <button key={f} className={`filter-btn ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>
                      {f === "all" ? "All" : f === "lost" ? "🔴 Lost" : "🟢 Found"}
                    </button>
                  ))}
                </div>
              </div>
              {filteredItems.map(item => (
                <ItemCard key={item.id} item={item} onClick={handleItemClick} />
              ))}
            </div>

            <div className="sidebar">
              <div className="sidebar-card">
                <div className="sidebar-card-title"><Icon name="bell" size={16} /> Area Alerts</div>
                {alerts.map(a => (
                  <div className="alert-item" key={a.id}>
                    {a.text}
                    <div className="alert-item-meta">
                      <span>{timeAgo(a.time)}</span>
                      <span>📍 {a.radius}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="sidebar-card">
                <div className="sidebar-card-title"><Icon name="shield" size={16} /> Privacy Assurance</div>
                {[
                  { icon: "shield", title: "Anonymous Reports", desc: "All reports use randomized anon IDs" },
                  { icon: "wifi", title: "BT/WiFi Ping Only", desc: "No exact GPS tracking — proximity zones only" },
                  { icon: "eye", title: "End-to-End Encrypted", desc: "Messages between finders & owners encrypted" },
                ].map((p, i) => (
                  <div className="privacy-item" key={i}>
                    <div className="privacy-icon"><Icon name={p.icon} size={16} /></div>
                    <div>
                      <div style={{ fontWeight: 600, marginBottom: 2 }}>{p.title}</div>
                      <div style={{ color: "var(--text-secondary)" }}>{p.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="sidebar-card">
                <div className="sidebar-card-title"><Icon name="link" size={16} /> Smart Tag Integration</div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  Connect your AirTag, Samsung SmartTag, or Tile to boost AI matching accuracy and enable real-time proximity signals.
                </div>
                <div className="form-chips" style={{ marginTop: 12 }}>
                  <span className="form-chip selected">Apple AirTag</span>
                  <span className="form-chip selected">SmartTag</span>
                  <span className="form-chip">Tile</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MAP TAB */}
        {tab === "map" && (
          <div>
            <div className="feed-header">
              <div className="feed-title">Live Map — {lostItems.length + foundItems.length} active pins</div>
            </div>
            <MapView lostItems={lostItems} foundItems={foundItems} />
            <div style={{ marginTop: 16 }}>
              <div className="feed-title" style={{ marginBottom: 12 }}>Nearby Items</div>
              {allItems.slice(0, 4).map(item => (
                <ItemCard key={item.id} item={item} onClick={handleItemClick} />
              ))}
            </div>
          </div>
        )}

        {/* FEATURES TAB */}
        {tab === "features" && (
          <div className="features-section">
            <div style={{ textAlign: "center", maxWidth: 600, margin: "0 auto 32px" }}>
              <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: -1, marginBottom: 12 }}>
                How FindNet<span style={{ color: "var(--accent)" }}>.ai</span> Works
              </h2>
              <p style={{ fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                Our AI-powered decentralized network helps you recover lost items faster than ever before.
              </p>
            </div>
            <div className="features-grid">
              {FEATURES.map((f, i) => (
                <div className="feature-card" key={i}>
                  <div className="feature-icon" style={{ background: f.bg, color: f.color }}>
                    <Icon name={f.icon} size={22} />
                  </div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* MODALS */}
      {modal && <ReportModal mode={modal} onClose={() => setModal(null)} onSubmit={handleSubmitReport} />}
      {selectedMatch && <MatchDetailModal lost={selectedMatch.lost} found={selectedMatch.found} onClose={() => setSelectedMatch(null)} />}

      {/* TOASTS */}
      <div className="toast-container">
        {toasts.map(t => (
          <div className="toast" key={t.id}>
            <span><Icon name={t.icon} size={16} /></span>
            {t.text}
          </div>
        ))}
      </div>
    </>
  );
}
