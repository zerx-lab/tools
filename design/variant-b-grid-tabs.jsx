// Variant B — Grid launcher + tabbed workspace
// Top: brand bar + tabs (multi-tool open). Body: grid home OR tool screen.

const IB = window.Icons;

function VariantB({ screen = "home" }) {
  const tabs = [
    { id: "home", icon: "Grid", label: "Home", closable: false },
    { id: "json", icon: "Json", label: "JSON Formatter" },
    { id: "ports", icon: "Port", label: "Port Viewer", live: true },
    { id: "proc", icon: "Process", label: "Process Explorer", live: true },
    { id: "docker", icon: "Docker", label: "Docker" },
    { id: "settings", icon: "Settings", label: "Settings" },
  ];
  const activeTab = screen === "palette" ? "home" : screen;
  return (
    <div className="screen" data-variant="b">
      <WinBar title="ztools" right={
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <SearchField placeholder="Search…" kbd={["Ctrl","K"]} />
        </div>
      } />
      {/* Tab strip */}
      <div style={{ height: 36, minHeight: 36, display: "flex", alignItems: "flex-end", background: "var(--bg-surface)", borderBottom: "1px solid var(--border)", paddingLeft: 8, paddingRight: 8, gap: 2 }}>
        {tabs.map(t => {
          const Ico = IB[t.icon];
          const active = t.id === activeTab;
          return (
            <div key={t.id} style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "0 10px", height: 30,
              background: active ? "var(--bg-app)" : "transparent",
              borderTop: active ? "1px solid var(--border)" : "1px solid transparent",
              borderLeft: active ? "1px solid var(--border)" : "1px solid transparent",
              borderRight: active ? "1px solid var(--border)" : "1px solid transparent",
              borderBottom: active ? "1px solid var(--bg-app)" : "1px solid transparent",
              borderRadius: "5px 5px 0 0",
              marginBottom: -1,
              fontSize: 12, fontWeight: active ? 500 : 400,
              color: active ? "var(--fg)" : "var(--fg-muted)",
              position: "relative", top: 1,
            }}>
              {Ico && <Ico size={12} />}
              <span>{t.label}</span>
              {t.live && <span className="dot" style={{ background: "var(--ok)", width: 5, height: 5 }} />}
              {t.closable !== false && <IB.X size={10} style={{ marginLeft: 4, opacity: active ? 0.6 : 0.3 }} />}
            </div>
          );
        })}
        <button className="btn btn-ghost btn-icon btn-sm" style={{ marginLeft: 4 }}><IB.Plus size={11} /></button>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 4, paddingRight: 4, paddingBottom: 4, fontSize: 11, color: "var(--fg-muted)" }}>
          <span className="dot" style={{ background: "var(--ok)" }} /> live
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        {screen === "home" || screen === "palette" ? <HomeB /> : null}
        {screen === "json" && <JsonScreen />}
        {screen === "ports" && <PortsScreen />}
        {screen === "proc" && <ProcScreen />}
        {screen === "docker" && <DockerScreen />}
        {screen === "settings" && <SettingsScreen />}
        {screen === "palette" && <PaletteOverlay />}
      </div>
      <div className="statusbar">
        <span><span className="dot" style={{ background: "var(--ok)" }} /> 6 tabs · 2 live</span>
        <div style={{ flex: 1 }} />
        <span>cpu 32%</span><span>mem 58%</span><span>v0.3.1</span>
      </div>
    </div>
  );
}

function HomeB() {
  return (
    <div className="scroll" style={{ flex: 1, minHeight: 0, padding: "32px 40px 40px", background: "var(--bg-app)" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        {/* Hero */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32 }}>
          <div>
            <div className="mono" style={{ fontSize: 11, color: "var(--fg-subtle)", letterSpacing: "0.1em", textTransform: "uppercase" }}>ztools · v0.3.1</div>
            <div style={{ fontSize: 32, fontWeight: 500, letterSpacing: "-0.025em", marginTop: 6 }}>A precise toolbox.</div>
            <div style={{ color: "var(--fg-muted)", fontSize: 13.5, marginTop: 4, maxWidth: 560 }}>
              Native Windows app, GPU-rendered. 24 tools across data, system, and devops.
            </div>
          </div>
          <div style={{ display: "flex", gap: 28, alignItems: "center" }}>
            <Stat2 n="24" l="tools" />
            <div style={{ width: 1, height: 32, background: "var(--border)" }} />
            <Stat2 n="172" l="processes" />
            <div style={{ width: 1, height: 32, background: "var(--border)" }} />
            <Stat2 n="14" l="open ports" />
          </div>
        </div>

        {/* Recent row */}
        <div style={{ marginBottom: 28 }}>
          <SectionHead title="Recent" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
            {window.RECENT_TOOLS.map(id => {
              const t = window.FLAT_TOOLS.find(x => x.id === id);
              return t ? <BigToolCard key={t.id} tool={t} /> : null;
            })}
          </div>
        </div>

        {/* Categories grid */}
        {window.TOOL_CATEGORIES.map(cat => (
          <div key={cat.id} style={{ marginBottom: 28 }}>
            <SectionHead title={cat.label} count={cat.tools.length} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
              {cat.tools.map(t => <BigToolCard key={t.id} tool={t} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stat2({ n, l }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
      <span className="mono" style={{ fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em" }}>{n}</span>
      <span style={{ fontSize: 10.5, color: "var(--fg-subtle)", letterSpacing: "0.06em", textTransform: "uppercase" }}>{l}</span>
    </div>
  );
}

function BigToolCard({ tool }) {
  const Ico = IB[tool.icon] || IB.Folder;
  return (
    <div className="panel focusable" style={{
      padding: 14, display: "flex", flexDirection: "column", gap: 10,
      cursor: "default", height: 102, position: "relative",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div style={{
          width: 32, height: 32, borderRadius: 6,
          background: tool.hot ? "var(--accent-soft)" : "var(--bg-hover)",
          color: tool.hot ? "var(--accent)" : "var(--fg)",
          border: "1px solid " + (tool.hot ? "var(--accent-line)" : "var(--border)"),
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Ico size={16} />
        </div>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {tool.live && <span className="chip ok" style={{ height: 17, fontSize: 10 }}><span className="dot" style={{ background: "var(--ok)", width: 5, height: 5 }} /> live</span>}
          {tool.pinned && <IB.Pin size={11} className="muted" />}
        </div>
      </div>
      <div style={{ marginTop: "auto" }}>
        <div style={{ fontSize: 13, fontWeight: 500, letterSpacing: "-0.005em" }}>{tool.name}</div>
        <div style={{ fontSize: 11, color: "var(--fg-muted)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tool.desc}</div>
      </div>
    </div>
  );
}

Object.assign(window, { VariantB, HomeB, BigToolCard });
