// Variant C — Command Palette first, dashboard canvas
// A radically different take: persistent search bar at top center + "boards" of widgets.

const IC = window.Icons;

function VariantC({ screen = "home" }) {
  return (
    <div className="screen" data-variant="c">
      <WinBar
        title="ztools"
        right={<span className="chip" style={{ height: 18 }}><span className="dot" style={{ background: "var(--ok)" }} /> live</span>}
      />
      {/* Persistent palette bar — always visible at top */}
      <div style={{ height: 56, minHeight: 56, display: "flex", alignItems: "center", justifyContent: "center", borderBottom: "1px solid var(--border)", background: "var(--bg-surface)", padding: "0 16px", gap: 10 }}>
        <div style={{ fontSize: 11, color: "var(--fg-subtle)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>z &gt;</div>
        <div style={{
          flex: 1, maxWidth: 720,
          display: "flex", alignItems: "center", gap: 10,
          height: 36, padding: "0 14px",
          background: "var(--bg-input)",
          border: "1px solid " + (screen === "palette" ? "var(--accent)" : "var(--border-strong)"),
          borderRadius: 8,
          boxShadow: screen === "palette" ? "0 0 0 3px var(--accent-soft)" : "none",
        }}>
          <IC.Search size={14} className="muted" />
          <span style={{ flex: 1, color: screen === "palette" ? "var(--fg)" : "var(--fg-subtle)", fontSize: 13 }}>
            {screen === "palette" ? "port" : "Type a tool, command, or # for processes…"}
            {screen === "palette" && <span style={{ width: 1, height: 14, background: "var(--accent)", display: "inline-block", verticalAlign: "middle", marginLeft: 1, animation: "blink 1s infinite" }} />}
          </span>
          <div style={{ display: "flex", gap: 3 }}>
            <span className="kbd">Ctrl</span><span className="kbd">K</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button className="btn btn-ghost btn-icon"><IC.History size={13} /></button>
          <button className="btn btn-ghost btn-icon"><IC.Settings size={13} /></button>
        </div>
      </div>

      <style>{`@keyframes blink { 50% { opacity: 0; } }`}</style>

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", position: "relative" }}>
        {screen === "home" && <HomeC />}
        {screen === "json" && <JsonScreen />}
        {screen === "ports" && <PortsScreen />}
        {screen === "proc" && <ProcScreen />}
        {screen === "docker" && <DockerScreen />}
        {screen === "settings" && <SettingsScreen />}
        {screen === "palette" && (<><HomeC /><PaletteOverlayC /></>)}
      </div>
    </div>
  );
}

function HomeC() {
  return (
    <div className="scroll" style={{ flex: 1, minHeight: 0, padding: 20, background: "var(--bg-app)" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 12, gridAutoRows: "minmax(0, auto)" }}>
        {/* System pulse — wide */}
        <Board title="System Pulse" right={<span className="chip ok" style={{ height: 17 }}><span className="dot" style={{ background: "var(--ok)", width: 5, height: 5 }} /> live · 1s</span>} style={{ gridColumn: "span 8" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, padding: 12 }}>
            <PulseCell label="CPU" value="32" unit="%" series={window.MINI_SERIES.cpu} accent />
            <PulseCell label="Memory" value="9.4" unit="GB" series={window.MINI_SERIES.mem} />
            <PulseCell label="Network" value="1.2" unit="MB/s" series={window.MINI_SERIES.net} />
            <PulseCell label="Disk" value="3.1" unit="MB/s" series={window.MINI_SERIES.disk} />
          </div>
        </Board>

        {/* Pinned tools */}
        <Board title="Pinned" right={<span className="muted" style={{ fontSize: 11 }}>4</span>} style={{ gridColumn: "span 4" }}>
          <div style={{ padding: 8, display: "flex", flexDirection: "column", gap: 2 }}>
            {window.FLAT_TOOLS.filter(t => t.pinned).map(t => {
              const Ico = IC[t.icon] || IC.Folder;
              return (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 5, cursor: "default" }}>
                  <div style={{ width: 24, height: 24, borderRadius: 4, background: "var(--bg-hover)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", color: t.hot ? "var(--accent)" : "var(--fg)" }}><Ico size={12} /></div>
                  <span style={{ fontSize: 12.5, fontWeight: 500 }}>{t.name}</span>
                  <div style={{ flex: 1 }} />
                  {t.live && <span className="dot" style={{ background: "var(--ok)" }} />}
                  <span className="kbd">⏎</span>
                </div>
              );
            })}
          </div>
        </Board>

        {/* Top processes */}
        <Board title="Top Processes" right={<button className="btn btn-ghost btn-sm">Open explorer →</button>} style={{ gridColumn: "span 7" }}>
          <table className="tbl" style={{ fontSize: 11.5 }}>
            <tbody>
              {window.PROCESSES.slice(0, 6).sort((a, b) => b.cpu - a.cpu).map(p => (
                <tr key={p.pid}>
                  <td className="mono" style={{ width: 56, color: "var(--fg-subtle)" }}>{p.pid}</td>
                  <td style={{ fontWeight: 500 }}>{p.name}</td>
                  <td style={{ width: 130 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span className="mono" style={{ width: 30, textAlign: "right" }}>{p.cpu.toFixed(1)}</span>
                      <Bar value={p.cpu} max={25} width={56} color={p.cpu > 15 ? "var(--accent)" : "var(--fg-muted)"} />
                    </div>
                  </td>
                  <td className="mono muted" style={{ width: 70, textAlign: "right" }}>{p.mem}MB</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Board>

        {/* Listening ports */}
        <Board title="Listening Ports" right={<span className="muted mono" style={{ fontSize: 11 }}>:7</span>} style={{ gridColumn: "span 5" }}>
          <div style={{ padding: "6px 4px" }}>
            {window.PORTS.filter(p => p.state === "LISTENING").slice(0, 6).map((p, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", fontSize: 12 }}>
                <span className="chip" style={{ height: 16, fontSize: 9.5, minWidth: 30, justifyContent: "center" }}>{p.proto}</span>
                <span className="mono" style={{ fontWeight: 500, minWidth: 130 }}>{p.local.split(":")[1]}</span>
                <span className="muted" style={{ fontSize: 11, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.proc}</span>
                <span className="muted mono" style={{ fontSize: 10.5 }}>{p.note}</span>
              </div>
            ))}
          </div>
        </Board>

        {/* All tools — compact rail */}
        <Board title="All Tools" right={<span className="muted" style={{ fontSize: 11 }}>{window.FLAT_TOOLS.length}</span>} style={{ gridColumn: "span 12" }}>
          <div style={{ padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 6 }}>
            {window.FLAT_TOOLS.map(t => {
              const Ico = IC[t.icon] || IC.Folder;
              return (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 9px", borderRadius: 5, border: "1px solid transparent", background: "var(--bg-surface)", cursor: "default" }}>
                  <Ico size={13} className={t.hot ? "accent-fg" : "muted"} />
                  <span style={{ fontSize: 12, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</span>
                </div>
              );
            })}
          </div>
        </Board>
      </div>
    </div>
  );
}

function Board({ title, right, children, style }) {
  return (
    <div className="panel" style={{ display: "flex", flexDirection: "column", overflow: "hidden", ...style }}>
      <div style={{ display: "flex", alignItems: "center", height: 32, padding: "0 12px", borderBottom: "1px solid var(--border)" }}>
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--fg-muted)" }}>{title}</span>
        <div style={{ flex: 1 }} />
        {right}
      </div>
      <div>{children}</div>
    </div>
  );
}

function PulseCell({ label, value, unit, series, accent }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 5, background: "var(--bg-surface)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{label}</span>
        <span className="mono" style={{ fontSize: 10.5, color: "var(--fg-subtle)" }}>{unit}</span>
      </div>
      <span className="mono" style={{ fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em" }}>{value}</span>
      <div style={{ color: accent ? "var(--accent)" : "var(--fg-muted)", marginTop: -2 }}>
        <Sparkline data={series} width={150} height={22} />
      </div>
    </div>
  );
}

function PaletteOverlayC() {
  // Compact result list directly under the persistent palette
  return (
    <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 720, maxWidth: "calc(100vw - 32px)", zIndex: 50 }}>
      <div style={{ marginTop: 4, background: "var(--bg-raised)", border: "1px solid var(--border-strong)", borderRadius: 8, boxShadow: "var(--shadow-md), 0 18px 40px rgba(0,0,0,0.20)", overflow: "hidden" }}>
        <div className="scroll" style={{ maxHeight: 360, padding: 6 }}>
          <div style={{ padding: "6px 10px", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-subtle)" }}>Tools · 1 match</div>
          <PaletteRow item={window.COMMAND_PALETTE_ITEMS.find(i => i.id === "ports")} active highlight="port" />
          <div style={{ padding: "10px 10px 6px", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-subtle)" }}>Listening on a port</div>
          {window.PORTS.filter(p => p.state === "LISTENING").slice(0, 4).map((p, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 5, fontSize: 12.5 }}>
              <span className="chip" style={{ height: 17, fontSize: 10, minWidth: 32, justifyContent: "center" }}>{p.proto}</span>
              <span className="mono" style={{ fontWeight: 500, minWidth: 130 }}>{p.local}</span>
              <span style={{ flex: 1, color: "var(--fg-muted)" }}>{p.proc} · {p.note}</span>
              <span className="kbd">→</span>
            </div>
          ))}
          <div style={{ padding: "10px 10px 6px", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-subtle)" }}>Actions</div>
          {window.COMMAND_PALETTE_ITEMS.filter(i => i.kind === "action").slice(0, 2).map(it => <PaletteRow key={it.id} item={it} />)}
        </div>
        <div style={{ padding: "8px 14px", borderTop: "1px solid var(--border)", display: "flex", gap: 14, fontSize: 11, color: "var(--fg-muted)", background: "var(--bg-surface)" }}>
          <span><span className="kbd">↑</span><span className="kbd">↓</span> navigate</span>
          <span><span className="kbd">↵</span> open</span>
          <span><span className="kbd">Tab</span> filter</span>
          <div style={{ flex: 1 }} />
          <span>7 results</span>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { VariantC, HomeC, Board, PulseCell, PaletteOverlayC });
