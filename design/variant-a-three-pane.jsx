// Variant A — Three-pane Zed/IDE layout
// Sidebar (categories) · middle (tool list / detail) · right (inspector)

const IA = window.Icons;

function VariantA({ screen = "home" }) {
	return (
		<div className="screen" data-variant="a">
			<WinBar
				title="ztools"
				sub={screenLabelA(screen)}
				right={
					<>
						<span className="chip" style={{ height: 18 }}>
							<span className="dot" style={{ background: "var(--ok)" }} />{" "}
							Connected
						</span>
					</>
				}
			/>
			<div
				style={{
					flex: 1,
					display: "grid",
					gridTemplateColumns: "212px 1fr",
					minHeight: 0,
				}}
			>
				<SidebarA screen={screen} />
				<MainA screen={screen} />
			</div>
			<StatusBarA screen={screen} />
		</div>
	);
}

function screenLabelA(screen) {
	const map = {
		home: "Home",
		json: "Data / JSON Formatter",
		ports: "System / Port Viewer",
		proc: "System / Process Explorer",
		docker: "DevOps / Docker Converter",
		settings: "Settings",
		palette: "Home",
	};
	return map[screen] || "Home";
}

function SidebarA({ screen }) {
	const cats = window.TOOL_CATEGORIES;
	const activeId = screen === "home" || screen === "palette" ? null : screen;
	return (
		<div className="sidebar">
			<div style={{ padding: "10px 10px 8px" }}>
				<SearchField wide kbd={["Ctrl", "K"]} placeholder="Find tool…" />
			</div>
			<div className="sidebar-section">Pinned</div>
			{window.FLAT_TOOLS.filter((t) => t.pinned).map((t) => (
				<div
					key={t.id}
					className={`nav-item${activeId === t.id ? " active" : ""}`}
				>
					<span className="ico">
						{IA[t.icon] ? React.createElement(IA[t.icon]) : <IA.Folder />}
					</span>
					<span>{t.name}</span>
					{t.live && (
						<span
							className="dot"
							style={{ background: "var(--ok)", marginLeft: "auto" }}
						/>
					)}
				</div>
			))}
			<div className="scroll" style={{ flex: 1, paddingBottom: 8 }}>
				{cats.map((cat) => (
					<div key={cat.id}>
						<div className="sidebar-section">{cat.label}</div>
						{cat.tools.map((t) => (
							<div
								key={t.id}
								className={`nav-item${activeId === t.id ? " active" : ""}`}
							>
								<span className="ico">
									{IA[t.icon] ? React.createElement(IA[t.icon]) : <IA.Folder />}
								</span>
								<span>{t.name}</span>
							</div>
						))}
					</div>
				))}
			</div>
			<div
				style={{
					padding: "8px 10px",
					borderTop: "1px solid var(--border)",
					display: "flex",
					alignItems: "center",
					gap: 6,
					fontSize: 11,
					color: "var(--fg-muted)",
				}}
			>
				<IA.Settings size={13} />
				<span>Settings</span>
				<div style={{ flex: 1 }} />
				<span className="kbd">Ctrl</span>
				<span className="kbd">,</span>
			</div>
		</div>
	);
}

function MainA({ screen }) {
	if (screen === "home") return <HomeA />;
	if (screen === "json") return <JsonScreen />;
	if (screen === "ports") return <PortsScreen />;
	if (screen === "proc") return <ProcScreen />;
	if (screen === "docker") return <DockerScreen />;
	if (screen === "settings") return <SettingsScreen />;
	if (screen === "palette")
		return (
			<>
				<HomeA />
				<PaletteOverlay />
			</>
		);
	return <HomeA />;
}

function StatusBarA({ screen }) {
	return (
		<div className="statusbar">
			<span>
				<span className="dot" style={{ background: "var(--ok)" }} /> Ready
			</span>
			<span className="sep">│</span>
			<span>UTF-8</span>
			<span className="sep">│</span>
			<span>CRLF</span>
			<span className="sep">│</span>
			<span>
				{screen === "proc"
					? "172 procs"
					: screen === "ports"
						? "14 ports"
						: "24 tools"}
			</span>
			<div style={{ flex: 1 }} />
			<span>cpu 32%</span>
			<span>mem 58%</span>
			<span>net ↓ 1.2 MB/s</span>
			<span className="sep">│</span>
			<span>v0.3.1</span>
		</div>
	);
}

// ═════════════════════════════════════════════════════════════════
// HOME — launcher with featured tool, recent, categories
// ═════════════════════════════════════════════════════════════════
function HomeA() {
	return (
		<div
			className="scroll"
			style={{
				flex: 1,
				minHeight: 0,
				padding: 24,
				background: "var(--bg-app)",
			}}
		>
			<div
				style={{
					maxWidth: 1100,
					margin: "0 auto",
					display: "flex",
					flexDirection: "column",
					gap: 24,
				}}
			>
				{/* Hero strip */}
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "1.4fr 1fr 1fr",
						gap: 12,
					}}
				>
					<div
						className="panel"
						style={{
							padding: 20,
							display: "flex",
							flexDirection: "column",
							gap: 10,
						}}
					>
						<Label>Welcome back</Label>
						<div
							style={{
								fontSize: 22,
								fontWeight: 500,
								letterSpacing: "-0.02em",
							}}
						>
							24 tools · one keystroke away
						</div>
						<div
							style={{
								color: "var(--fg-muted)",
								fontSize: 12.5,
								lineHeight: 1.6,
								maxWidth: 420,
							}}
						>
							Native GPUI on Windows. Ctrl+K to search anything, Ctrl+, for
							settings. Pin frequently used tools to keep them at the top of
							your sidebar.
						</div>
						<div style={{ display: "flex", gap: 6, marginTop: 4 }}>
							<button type="button" className="btn btn-primary">
								<IA.Search size={12} /> Open launcher
							</button>
							<button type="button" className="btn">
								<IA.Plus size={12} /> New scratch
							</button>
						</div>
					</div>
					<Stat
						label="CPU"
						value="32"
						unit="%"
						series={window.MINI_SERIES.cpu}
						status="var(--ok)"
					/>
					<Stat
						label="Memory"
						value="9.4"
						unit="GB / 16"
						series={window.MINI_SERIES.mem}
						status="var(--warn)"
					/>
				</div>

				{/* Recent + live */}
				<div>
					<SectionHead
						title="Recent"
						right={
							<button type="button" className="btn btn-ghost btn-sm">
								Clear
							</button>
						}
					/>
					<div
						style={{
							display: "grid",
							gridTemplateColumns: "repeat(5, 1fr)",
							gap: 8,
						}}
					>
						{window.RECENT_TOOLS.map((id) => {
							const t = window.FLAT_TOOLS.find((x) => x.id === id);
							if (!t) return null;
							return <ToolCard key={t.id} tool={t} compact />;
						})}
					</div>
				</div>

				{/* Categories */}
				{window.TOOL_CATEGORIES.map((cat) => (
					<div key={cat.id}>
						<SectionHead title={cat.label} count={cat.tools.length} />
						<div
							style={{
								display: "grid",
								gridTemplateColumns: "repeat(auto-fill, minmax(248px, 1fr))",
								gap: 8,
							}}
						>
							{cat.tools.map((t) => (
								<ToolCard key={t.id} tool={t} />
							))}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

function SectionHead({ title, count, right }) {
	return (
		<div
			style={{
				display: "flex",
				alignItems: "center",
				marginBottom: 10,
				gap: 8,
			}}
		>
			<Label>{title}</Label>
			{count !== undefined && (
				<span
					style={{
						fontSize: 11,
						color: "var(--fg-faint)",
						fontFamily: "var(--font-mono)",
					}}
				>
					{String(count).padStart(2, "0")}
				</span>
			)}
			<div
				style={{
					flex: 1,
					height: 1,
					background: "var(--border-soft)",
					marginLeft: 4,
				}}
			/>
			{right}
		</div>
	);
}

function ToolCard({ tool, compact }) {
	return (
		<div
			className="panel focusable"
			style={{
				padding: compact ? 10 : 12,
				display: "flex",
				flexDirection: "column",
				gap: compact ? 6 : 8,
				cursor: "default",
			}}
		>
			<div style={{ display: "flex", alignItems: "center", gap: 8 }}>
				<div
					style={{
						width: 26,
						height: 26,
						borderRadius: 5,
						background: "var(--bg-hover)",
						border: "1px solid var(--border)",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						color: tool.hot ? "var(--accent)" : "var(--fg-muted)",
					}}
				>
					{IA[tool.icon] ? (
						React.createElement(IA[tool.icon], { size: 14 })
					) : (
						<IA.Folder size={14} />
					)}
				</div>
				<div style={{ minWidth: 0, flex: 1 }}>
					<div
						style={{
							fontSize: 12.5,
							fontWeight: 500,
							letterSpacing: "-0.005em",
						}}
					>
						{tool.name}
					</div>
					{!compact && (
						<div
							style={{
								fontSize: 11,
								color: "var(--fg-muted)",
								marginTop: 1,
								overflow: "hidden",
								textOverflow: "ellipsis",
								whiteSpace: "nowrap",
							}}
						>
							{tool.desc}
						</div>
					)}
				</div>
				{tool.live && (
					<span className="dot" style={{ background: "var(--ok)" }} />
				)}
				{tool.pinned && <IA.Pin size={11} className="muted" />}
			</div>
		</div>
	);
}

// ═════════════════════════════════════════════════════════════════
// JSON Screen
// ═════════════════════════════════════════════════════════════════
function JsonScreen() {
	return (
		<div
			style={{
				flex: 1,
				display: "flex",
				flexDirection: "column",
				minHeight: 0,
				background: "var(--bg-app)",
			}}
		>
			<div className="toolbar">
				<Breadcrumb items={["Data", "JSON Formatter"]} />
				<div style={{ flex: 1 }} />
				<Segmented
					options={[
						{ label: "Format", value: "f" },
						{ label: "Minify", value: "m" },
						{ label: "Tree", value: "t" },
						{ label: "Path", value: "p" },
					]}
					value="f"
				/>
				<span className="sep-v" />
				<button type="button" className="btn btn-sm">
					<IA.Refresh size={11} /> Auto
				</button>
				<button type="button" className="btn btn-sm">
					<IA.Copy size={11} /> Copy
				</button>
				<button type="button" className="btn btn-primary btn-sm">
					<IA.Play size={11} /> Run
				</button>
			</div>
			<div
				style={{
					flex: 1,
					display: "grid",
					gridTemplateColumns: "1fr 1fr 280px",
					minHeight: 0,
				}}
			>
				<div
					style={{
						padding: 10,
						borderRight: "1px solid var(--border)",
						display: "flex",
						flexDirection: "column",
						minHeight: 0,
					}}
				>
					<CodeBlock
						code={window.SAMPLE_JSON_INPUT}
						filename="input.json"
						lang="JSON"
						right={
							<span className="muted mono" style={{ fontSize: 10.5 }}>
								198 B · 1 line
							</span>
						}
					/>
				</div>
				<div
					style={{
						padding: 10,
						borderRight: "1px solid var(--border)",
						display: "flex",
						flexDirection: "column",
						minHeight: 0,
					}}
				>
					<CodeBlock
						code={window.SAMPLE_JSON_OUTPUT}
						filename="output.json"
						lang="formatted"
						right={
							<>
								<span className="chip ok">
									<IA.Check size={9} /> valid
								</span>
								<span
									className="muted mono"
									style={{ fontSize: 10.5, marginLeft: 6 }}
								>
									432 B · 21 lines
								</span>
							</>
						}
					/>
				</div>
				<div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
					<div className="panel-head">
						<IA.Folder size={11} />
						<span>Tree</span>
					</div>
					<div
						className="scroll"
						style={{
							flex: 1,
							padding: "6px 0",
							fontFamily: "var(--font-mono)",
							fontSize: 11.5,
						}}
					>
						{window.JSON_TREE.map((n, i) => (
							<div
								key={i}
								style={{
									display: "flex",
									alignItems: "center",
									gap: 4,
									padding: "2px 10px 2px " + (10 + n.depth * 12) + "px",
									color: "var(--fg)",
								}}
							>
								<span style={{ width: 10, color: "var(--fg-faint)" }}>
									{n.t === "object" || n.t === "array" ? (
										n.open ? (
											<IA.ChevronD size={10} />
										) : (
											<IA.Chevron size={10} />
										)
									) : (
										""
									)}
								</span>
								<span style={{ color: "var(--accent)" }}>{n.k}</span>
								<span className="faint">:</span>
								<span style={{ color: typeColor(n.t) }}>{n.v}</span>
							</div>
						))}
						<div
							style={{
								padding: "10px",
								borderTop: "1px solid var(--border-soft)",
								marginTop: 6,
								color: "var(--fg-muted)",
								fontSize: 10.5,
							}}
						>
							<div style={{ display: "flex", justifyContent: "space-between" }}>
								<span>nodes</span>
								<span>32</span>
							</div>
							<div style={{ display: "flex", justifyContent: "space-between" }}>
								<span>depth</span>
								<span>4</span>
							</div>
							<div style={{ display: "flex", justifyContent: "space-between" }}>
								<span>size</span>
								<span>432 B</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
function typeColor(t) {
	return t === "string"
		? "var(--ok)"
		: t === "number"
			? "var(--warn)"
			: t === "bool"
				? "var(--accent)"
				: t === "object" || t === "array"
					? "var(--fg)"
					: "var(--fg-muted)";
}

// ═════════════════════════════════════════════════════════════════
// Ports Screen
// ═════════════════════════════════════════════════════════════════
function PortsScreen() {
	return (
		<div
			style={{
				flex: 1,
				display: "flex",
				flexDirection: "column",
				minHeight: 0,
				background: "var(--bg-app)",
			}}
		>
			<div className="toolbar">
				<Breadcrumb items={["System", "Port Viewer"]} />
				<span className="dot" style={{ background: "var(--ok)" }} />
				<span style={{ fontSize: 11, color: "var(--fg-muted)" }}>
					live · 2s
				</span>
				<div style={{ flex: 1 }} />
				<SearchField wide={false} placeholder="port, pid, proc…" kbd={["/"]} />
				<span className="sep-v" />
				<Segmented
					options={[
						{ label: "All", value: "a" },
						{ label: "Listening", value: "l" },
						{ label: "Established", value: "e" },
						{ label: "TCP", value: "t" },
						{ label: "UDP", value: "u" },
					]}
					value="a"
				/>
				<button type="button" className="btn btn-sm">
					<IA.Refresh size={11} />
				</button>
			</div>
			<div
				style={{
					flex: 1,
					display: "grid",
					gridTemplateColumns: "1fr 320px",
					minHeight: 0,
				}}
			>
				<div className="scroll" style={{ minHeight: 0 }}>
					<table className="tbl">
						<thead>
							<tr>
								<th style={{ width: 50 }}>Proto</th>
								<th>Local Address</th>
								<th>Remote</th>
								<th style={{ width: 110 }}>State</th>
								<th style={{ width: 70 }}>PID</th>
								<th>Process</th>
								<th>Note</th>
								<th style={{ width: 50 }}></th>
							</tr>
						</thead>
						<tbody>
							{window.PORTS.map((p, i) => (
								<tr key={i} className={i === 2 ? "active" : ""}>
									<td>
										<span className="chip" style={{ height: 17, fontSize: 10 }}>
											{p.proto}
										</span>
									</td>
									<td className="mono" style={{ fontWeight: 500 }}>
										{p.local}
									</td>
									<td className="mono muted">{p.remote}</td>
									<td>{stateChip(p.state)}</td>
									<td className="mono">{p.pid}</td>
									<td>{p.proc}</td>
									<td className="muted">{p.note}</td>
									<td>
										<button
											type="button"
											className="btn btn-ghost btn-sm btn-icon"
										>
											<IA.More size={11} />
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<div
					style={{
						borderLeft: "1px solid var(--border)",
						display: "flex",
						flexDirection: "column",
						minHeight: 0,
						background: "var(--bg-surface)",
					}}
				>
					<div className="panel-head">Inspector</div>
					<div
						className="scroll"
						style={{ flex: 1, padding: 14, fontSize: 12 }}
					>
						<div
							className="mono"
							style={{ fontSize: 14, fontWeight: 500, marginBottom: 2 }}
						>
							127.0.0.1:3000
						</div>
						<div style={{ color: "var(--fg-muted)", marginBottom: 14 }}>
							node.exe · PID 5110
						</div>
						<KV k="Protocol" v="TCP" />
						<KV
							k="State"
							v={
								<span className="chip ok" style={{ height: 17 }}>
									LISTENING
								</span>
							}
						/>
						<KV k="Process" v="node.exe" />
						<KV
							k="Command"
							v={
								<span className="mono" style={{ fontSize: 11 }}>
									node server.js --port 3000
								</span>
							}
						/>
						<KV k="User" v="li" />
						<KV k="Started" v="14 min ago" />
						<KV k="Connections" v="3" />
						<div style={{ height: 12 }} />
						<Label style={{ marginBottom: 6 }}>Connections</Label>
						<div
							style={{
								background: "var(--bg-raised)",
								border: "1px solid var(--border)",
								borderRadius: 5,
								padding: 8,
								fontFamily: "var(--font-mono)",
								fontSize: 11,
								color: "var(--fg-muted)",
							}}
						>
							<div>127.0.0.1:50501 ← Zed.exe</div>
							<div>127.0.0.1:50523 ← chrome.exe</div>
							<div>127.0.0.1:50547 ← curl.exe</div>
						</div>
						<div style={{ display: "flex", gap: 6, marginTop: 14 }}>
							<button type="button" className="btn btn-sm" style={{ flex: 1 }}>
								<IA.Folder size={11} /> Open process
							</button>
							<button
								type="button"
								className="btn btn-sm"
								style={{
									flex: 1,
									color: "var(--err)",
									borderColor:
										"color-mix(in oklch, var(--err) 40%, var(--border))",
								}}
							>
								<IA.Stop size={11} /> Kill PID
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
function stateChip(s) {
	if (s === "LISTENING")
		return (
			<span className="chip ok" style={{ height: 17, fontSize: 10 }}>
				LISTENING
			</span>
		);
	if (s === "ESTABLISHED")
		return (
			<span className="chip accent" style={{ height: 17, fontSize: 10 }}>
				ESTABLISHED
			</span>
		);
	return (
		<span className="chip" style={{ height: 17, fontSize: 10 }}>
			{s}
		</span>
	);
}
function KV({ k, v }) {
	return (
		<div
			style={{
				display: "grid",
				gridTemplateColumns: "100px 1fr",
				gap: 8,
				padding: "5px 0",
				borderBottom: "1px solid var(--border-soft)",
			}}
		>
			<span style={{ color: "var(--fg-subtle)", fontSize: 11 }}>{k}</span>
			<span style={{ color: "var(--fg)", fontSize: 12 }}>{v}</span>
		</div>
	);
}

// ═════════════════════════════════════════════════════════════════
// Process Screen
// ═════════════════════════════════════════════════════════════════
function ProcScreen() {
	return (
		<div
			style={{
				flex: 1,
				display: "flex",
				flexDirection: "column",
				minHeight: 0,
				background: "var(--bg-app)",
			}}
		>
			<div className="toolbar">
				<Breadcrumb items={["System", "Process Explorer"]} />
				<span className="dot" style={{ background: "var(--ok)" }} />
				<span style={{ fontSize: 11, color: "var(--fg-muted)" }}>
					live · 1s
				</span>
				<div style={{ flex: 1 }} />
				<SearchField placeholder="name or pid…" kbd={["/"]} />
				<span className="sep-v" />
				<Segmented
					options={[
						{ label: "Tree", value: "tree" },
						{ label: "Flat", value: "flat" },
					]}
					value="tree"
				/>
			</div>

			{/* KPI strip */}
			<div
				style={{
					padding: "10px 12px 0",
					display: "grid",
					gridTemplateColumns: "repeat(4, 1fr)",
					gap: 8,
				}}
			>
				<Stat label="CPU" value="32" unit="%" series={window.MINI_SERIES.cpu} />
				<Stat
					label="Memory"
					value="9.4"
					unit="GB"
					series={window.MINI_SERIES.mem}
				/>
				<Stat
					label="Network"
					value="1.2"
					unit="MB/s"
					series={window.MINI_SERIES.net}
				/>
				<Stat
					label="Disk"
					value="3.1"
					unit="MB/s"
					series={window.MINI_SERIES.disk}
				/>
			</div>

			<div
				style={{
					flex: 1,
					display: "grid",
					gridTemplateColumns: "1fr 320px",
					minHeight: 0,
					padding: "12px 12px 0",
				}}
			>
				<div
					style={{
						background: "var(--bg-raised)",
						border: "1px solid var(--border)",
						borderRadius: 6,
						marginRight: 12,
						overflow: "hidden",
						display: "flex",
						flexDirection: "column",
						minHeight: 0,
					}}
				>
					<div className="scroll" style={{ flex: 1, minHeight: 0 }}>
						<table className="tbl">
							<thead>
								<tr>
									<th style={{ width: 64 }}>PID</th>
									<th>Name</th>
									<th style={{ width: 90 }}>User</th>
									<th style={{ width: 130 }}>CPU</th>
									<th style={{ width: 130 }}>Memory</th>
									<th style={{ width: 80 }}>Status</th>
								</tr>
							</thead>
							<tbody>
								{window.PROCESSES.map((p) => (
									<tr key={p.pid} className={p.pid === 7220 ? "active" : ""}>
										<td className="mono">{p.pid}</td>
										<td>
											<div
												style={{
													display: "flex",
													alignItems: "center",
													gap: 6,
												}}
											>
												{p.kind === "child" && (
													<span
														className="faint mono"
														style={{ marginLeft: 12 }}
													>
														└─
													</span>
												)}
												<span
													style={{ fontWeight: p.kind === "child" ? 400 : 500 }}
												>
													{p.name}
												</span>
												{p.kind === "service" && (
													<span
														className="chip"
														style={{ height: 16, fontSize: 9.5 }}
													>
														service
													</span>
												)}
												{p.kind === "gui" && (
													<span
														className="chip"
														style={{ height: 16, fontSize: 9.5 }}
													>
														gui
													</span>
												)}
											</div>
										</td>
										<td className="muted mono" style={{ fontSize: 11 }}>
											{p.user}
										</td>
										<td>
											<div
												style={{
													display: "flex",
													alignItems: "center",
													gap: 8,
												}}
											>
												<span
													className="mono"
													style={{ minWidth: 36, textAlign: "right" }}
												>
													{p.cpu.toFixed(1)}
												</span>
												<Bar
													value={p.cpu}
													max={25}
													width={60}
													color={p.cpu > 15 ? "var(--accent)" : "var(--fg)"}
												/>
											</div>
										</td>
										<td>
											<div
												style={{
													display: "flex",
													alignItems: "center",
													gap: 8,
												}}
											>
												<span
													className="mono"
													style={{ minWidth: 50, textAlign: "right" }}
												>
													{p.mem} MB
												</span>
												<Bar
													value={p.mem}
													max={1500}
													width={60}
													color="var(--fg-muted)"
												/>
											</div>
										</td>
										<td>
											{p.status === "running" ? (
												<span style={{ color: "var(--ok)", fontSize: 11 }}>
													● running
												</span>
											) : (
												<span
													style={{ color: "var(--fg-subtle)", fontSize: 11 }}
												>
													○ sleeping
												</span>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
				<div
					style={{
						background: "var(--bg-raised)",
						border: "1px solid var(--border)",
						borderRadius: 6,
						marginBottom: 12,
						display: "flex",
						flexDirection: "column",
						minHeight: 0,
					}}
				>
					<div className="panel-head">PID 7220 · python.exe</div>
					<div
						className="scroll"
						style={{ flex: 1, padding: 14, fontSize: 12 }}
					>
						<KV
							k="Command"
							v={
								<span className="mono" style={{ fontSize: 11 }}>
									python train.py --epochs 30
								</span>
							}
						/>
						<KV k="User" v="li" />
						<KV
							k="Working dir"
							v={
								<span className="mono" style={{ fontSize: 11 }}>
									C:\dev\ml
								</span>
							}
						/>
						<KV k="Started" v="14:32 (2h ago)" />
						<KV k="Threads" v="24" />
						<KV k="Handles" v="1,204" />
						<div style={{ height: 12 }} />
						<Label style={{ marginBottom: 6 }}>CPU</Label>
						<div style={{ color: "var(--accent)" }}>
							<Sparkline
								data={window.MINI_SERIES.cpu}
								width={280}
								height={36}
							/>
						</div>
						<Label style={{ marginBottom: 6, marginTop: 12 }}>Memory</Label>
						<div style={{ color: "var(--fg-muted)" }}>
							<Sparkline
								data={window.MINI_SERIES.mem.map((v) => v * 12)}
								width={280}
								height={36}
							/>
						</div>
						<div style={{ display: "flex", gap: 6, marginTop: 16 }}>
							<button type="button" className="btn btn-sm" style={{ flex: 1 }}>
								Suspend
							</button>
							<button
								type="button"
								className="btn btn-sm"
								style={{
									flex: 1,
									color: "var(--err)",
									borderColor:
										"color-mix(in oklch, var(--err) 40%, var(--border))",
								}}
							>
								<IA.Stop size={11} /> Kill tree
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

// ═════════════════════════════════════════════════════════════════
// Docker Screen
// ═════════════════════════════════════════════════════════════════
function DockerScreen() {
	return (
		<div
			style={{
				flex: 1,
				display: "flex",
				flexDirection: "column",
				minHeight: 0,
				background: "var(--bg-app)",
			}}
		>
			<div className="toolbar">
				<Breadcrumb items={["DevOps", "Docker Converter"]} />
				<div style={{ flex: 1 }} />
				<Segmented
					options={[
						{ label: "run → compose", value: "rc" },
						{ label: "compose → run", value: "cr" },
						{ label: "→ k8s", value: "k" },
					]}
					value="rc"
				/>
				<span className="sep-v" />
				<button type="button" className="btn btn-sm">
					<IA.Copy size={11} /> Copy
				</button>
				<button type="button" className="btn btn-primary btn-sm">
					<IA.Arrow size={11} /> Convert
				</button>
			</div>
			<div
				style={{
					flex: 1,
					display: "grid",
					gridTemplateColumns: "1fr 1fr",
					minHeight: 0,
					padding: 12,
					gap: 12,
				}}
			>
				<div
					style={{
						display: "flex",
						flexDirection: "column",
						minHeight: 0,
						gap: 8,
					}}
				>
					<Label>Source · docker run</Label>
					<CodeBlock
						code={window.DOCKER_RUN_INPUT}
						filename="run.sh"
						lang="bash"
						right={
							<span className="muted mono" style={{ fontSize: 10.5 }}>
								11 lines
							</span>
						}
					/>
					<div
						style={{
							background: "var(--bg-surface)",
							border: "1px solid var(--border)",
							borderRadius: 6,
							padding: 10,
							fontSize: 11.5,
						}}
					>
						<Label style={{ marginBottom: 6 }}>Detected flags</Label>
						<div
							style={{
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: 4,
								fontFamily: "var(--font-mono)",
								fontSize: 11,
							}}
						>
							<span>
								<span className="accent-fg">-d</span>{" "}
								<span className="muted">detach</span>
							</span>
							<span>
								<span className="accent-fg">--name</span>{" "}
								<span className="muted">postgres-dev</span>
							</span>
							<span>
								<span className="accent-fg">-p</span>{" "}
								<span className="muted">5432:5432</span>
							</span>
							<span>
								<span className="accent-fg">-e</span>{" "}
								<span className="muted">3 vars</span>
							</span>
							<span>
								<span className="accent-fg">-v</span>{" "}
								<span className="muted">2 mounts</span>
							</span>
							<span>
								<span className="accent-fg">--restart</span>{" "}
								<span className="muted">unless-stopped</span>
							</span>
							<span>
								<span className="accent-fg">--network</span>{" "}
								<span className="muted">ztools-net</span>
							</span>
							<span>
								<span className="accent-fg">image</span>{" "}
								<span className="muted">postgres:16-alpine</span>
							</span>
						</div>
					</div>
				</div>
				<div
					style={{
						display: "flex",
						flexDirection: "column",
						minHeight: 0,
						gap: 8,
					}}
				>
					<div style={{ display: "flex", alignItems: "center", gap: 8 }}>
						<Label>Output · docker-compose.yml</Label>
						<span className="chip ok" style={{ height: 17 }}>
							<IA.Check size={9} /> validated
						</span>
					</div>
					<CodeBlock
						code={window.DOCKER_COMPOSE_OUTPUT}
						filename="docker-compose.yml"
						lang="yaml"
						right={
							<span className="muted mono" style={{ fontSize: 10.5 }}>
								18 lines · 412 B
							</span>
						}
					/>
				</div>
			</div>
		</div>
	);
}

// ═════════════════════════════════════════════════════════════════
// Settings Screen
// ═════════════════════════════════════════════════════════════════
function SettingsScreen() {
	return (
		<div
			style={{
				flex: 1,
				display: "grid",
				gridTemplateColumns: "200px 1fr",
				minHeight: 0,
			}}
		>
			<div
				className="sidebar"
				style={{ borderRight: "1px solid var(--border)" }}
			>
				<div className="sidebar-section">Settings</div>
				{["Appearance", "Keybindings", "Tools", "Updates", "About"].map(
					(s, i) => (
						<div key={s} className={`nav-item${i === 0 ? " active" : ""}`}>
							{s}
						</div>
					),
				)}
			</div>
			<div
				className="scroll"
				style={{ padding: 28, background: "var(--bg-app)" }}
			>
				<div style={{ maxWidth: 720 }}>
					<div
						style={{
							fontSize: 18,
							fontWeight: 500,
							letterSpacing: "-0.02em",
							marginBottom: 4,
						}}
					>
						Appearance
					</div>
					<div
						style={{
							color: "var(--fg-muted)",
							marginBottom: 24,
							fontSize: 12.5,
						}}
					>
						Theme, accent color, density.
					</div>

					<SettingRow
						label="Theme"
						desc="Switch between light and dark mode. Auto follows system."
					>
						<div style={{ display: "flex", gap: 8 }}>
							{[
								{ id: "light", label: "Light", I: IA.Sun },
								{ id: "dark", label: "Dark", I: IA.Moon },
								{ id: "auto", label: "Auto", I: IA.Settings },
							].map((opt) => (
								<div
									key={opt.id}
									style={{
										border:
											"1px solid " +
											(opt.id === "dark" ? "var(--accent)" : "var(--border)"),
										background:
											opt.id === "dark"
												? "var(--accent-soft)"
												: "var(--bg-raised)",
										color: opt.id === "dark" ? "var(--accent)" : "var(--fg)",
										borderRadius: 5,
										padding: "10px 14px",
										display: "flex",
										alignItems: "center",
										gap: 8,
										fontSize: 12,
										fontWeight: 500,
										minWidth: 92,
									}}
								>
									<opt.I size={13} /> {opt.label}
								</div>
							))}
						</div>
					</SettingRow>

					<SettingRow
						label="Accent color"
						desc="Single functional color used across the app."
					>
						<div style={{ display: "flex", gap: 8 }}>
							{[
								{ id: "indigo", c: "oklch(0.62 0.19 265)", label: "Indigo" },
								{ id: "emerald", c: "oklch(0.66 0.15 155)", label: "Emerald" },
								{ id: "amber", c: "oklch(0.74 0.16 75)", label: "Amber" },
								{ id: "rose", c: "oklch(0.66 0.19 18)", label: "Rose" },
								{ id: "mono", c: "var(--fg)", label: "Mono" },
							].map((a) => (
								<div
									key={a.id}
									style={{
										display: "flex",
										flexDirection: "column",
										alignItems: "center",
										gap: 4,
									}}
								>
									<div
										style={{
											width: 28,
											height: 28,
											borderRadius: "50%",
											background: a.c,
											border:
												"2px solid " +
												(a.id === "indigo" ? "var(--fg)" : "var(--border)"),
											boxShadow:
												a.id === "indigo" ? "0 0 0 2px var(--bg-app)" : "none",
										}}
									/>
									<span style={{ fontSize: 10.5, color: "var(--fg-muted)" }}>
										{a.label}
									</span>
								</div>
							))}
						</div>
					</SettingRow>

					<SettingRow
						label="Density"
						desc="Information density. Compact suits IDE workflows."
					>
						<Segmented
							options={[
								{ label: "Compact", value: "c" },
								{ label: "Comfortable", value: "co" },
								{ label: "Spacious", value: "s" },
							]}
							value="c"
						/>
					</SettingRow>

					<SettingRow
						label="Layout"
						desc="Default surface — affects what Ctrl+K returns to."
					>
						<Segmented
							options={[
								{ label: "Three-pane", value: "3" },
								{ label: "Grid", value: "g" },
								{ label: "Tabs", value: "t" },
							]}
							value="3"
						/>
					</SettingRow>

					<SettingRow
						label="UI font"
						desc="System font keeps pace with OS rendering."
					>
						<select
							className="input"
							defaultValue="Inter"
							style={{ width: 220 }}
						>
							<option>Inter</option>
							<option>Segoe UI</option>
							<option>System default</option>
						</select>
					</SettingRow>

					<SettingRow label="Mono font" desc="Used in code blocks and tables.">
						<select
							className="input mono"
							defaultValue="JetBrains Mono"
							style={{ width: 220 }}
						>
							<option>JetBrains Mono</option>
							<option>Cascadia Code</option>
							<option>Consolas</option>
						</select>
					</SettingRow>
				</div>
			</div>
		</div>
	);
}
function SettingRow({ label, desc, children }) {
	return (
		<div
			style={{
				display: "grid",
				gridTemplateColumns: "240px 1fr",
				gap: 32,
				padding: "18px 0",
				borderBottom: "1px solid var(--border-soft)",
			}}
		>
			<div>
				<div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)" }}>
					{label}
				</div>
				<div style={{ fontSize: 11.5, color: "var(--fg-muted)", marginTop: 2 }}>
					{desc}
				</div>
			</div>
			<div>{children}</div>
		</div>
	);
}

// ═════════════════════════════════════════════════════════════════
// Command Palette overlay
// ═════════════════════════════════════════════════════════════════
function PaletteOverlay() {
	return (
		<div
			style={{
				position: "absolute",
				inset: 0,
				background: "rgba(0,0,0,0.32)",
				backdropFilter: "blur(2px)",
				display: "flex",
				alignItems: "flex-start",
				justifyContent: "center",
				paddingTop: 110,
				zIndex: 100,
			}}
		>
			<div
				style={{
					width: 580,
					background: "var(--bg-raised)",
					border: "1px solid var(--border-strong)",
					borderRadius: 10,
					boxShadow: "var(--shadow-md), 0 30px 60px rgba(0,0,0,0.25)",
					overflow: "hidden",
					display: "flex",
					flexDirection: "column",
				}}
			>
				<div
					style={{
						display: "flex",
						alignItems: "center",
						gap: 10,
						padding: "14px 16px",
						borderBottom: "1px solid var(--border)",
					}}
				>
					<IA.Search size={15} className="muted" />
					<input
						defaultValue="port"
						placeholder="Search tools, actions, processes…"
						style={{
							flex: 1,
							border: 0,
							background: "transparent",
							outline: "none",
							color: "var(--fg)",
							font: "inherit",
							fontSize: 14,
						}}
					/>
					<span className="kbd">Esc</span>
				</div>
				<div className="scroll" style={{ maxHeight: 380, padding: 6 }}>
					<div
						style={{
							padding: "6px 10px",
							fontSize: 10,
							fontWeight: 600,
							letterSpacing: "0.08em",
							textTransform: "uppercase",
							color: "var(--fg-subtle)",
						}}
					>
						Tools
					</div>
					{window.COMMAND_PALETTE_ITEMS.filter((i) => i.kind === "tool").map(
						(it, i) => (
							<PaletteRow
								key={it.id}
								item={it}
								active={i === 1}
								highlight="port"
							/>
						),
					)}
					<div
						style={{
							padding: "10px 10px 6px",
							fontSize: 10,
							fontWeight: 600,
							letterSpacing: "0.08em",
							textTransform: "uppercase",
							color: "var(--fg-subtle)",
						}}
					>
						Actions
					</div>
					{window.COMMAND_PALETTE_ITEMS.filter((i) => i.kind === "action").map(
						(it) => (
							<PaletteRow key={it.id} item={it} />
						),
					)}
				</div>
				<div
					style={{
						padding: "8px 14px",
						borderTop: "1px solid var(--border)",
						display: "flex",
						gap: 14,
						fontSize: 11,
						color: "var(--fg-muted)",
						background: "var(--bg-surface)",
					}}
				>
					<span>
						<span className="kbd">↑</span>
						<span className="kbd">↓</span> navigate
					</span>
					<span>
						<span className="kbd">↵</span> open
					</span>
					<span>
						<span className="kbd">⌘</span>
						<span className="kbd">↵</span> in new tab
					</span>
					<div style={{ flex: 1 }} />
					<span>{window.COMMAND_PALETTE_ITEMS.length} results</span>
				</div>
			</div>
		</div>
	);
}
function PaletteRow({ item, active, highlight }) {
	const t = window.FLAT_TOOLS.find((x) => x.id === item.id);
	const Ico = t && IA[t.icon] ? IA[t.icon] : IA.Plus;
	const renderLabel = () => {
		if (!highlight) return item.label;
		const idx = item.label.toLowerCase().indexOf(highlight.toLowerCase());
		if (idx < 0) return item.label;
		return (
			<>
				{item.label.slice(0, idx)}
				<span
					style={{
						background: "var(--accent-soft)",
						color: "var(--accent)",
						borderRadius: 2,
						padding: "0 1px",
					}}
				>
					{item.label.slice(idx, idx + highlight.length)}
				</span>
				{item.label.slice(idx + highlight.length)}
			</>
		);
	};
	return (
		<div
			style={{
				display: "flex",
				alignItems: "center",
				gap: 10,
				padding: "8px 10px",
				borderRadius: 5,
				background: active ? "var(--accent-soft)" : "transparent",
				color: active ? "var(--accent)" : "var(--fg)",
				cursor: "default",
			}}
		>
			<Ico
				size={14}
				style={{ color: active ? "var(--accent)" : "var(--fg-muted)" }}
			/>
			<div style={{ minWidth: 0, flex: 1 }}>
				<div style={{ fontSize: 13, fontWeight: 500 }}>{renderLabel()}</div>
				<div style={{ fontSize: 11, color: "var(--fg-muted)" }}>{item.sub}</div>
			</div>
			<div style={{ display: "flex", gap: 3 }}>
				{item.shortcut.map((k, i) => (
					<span key={i} className="kbd">
						{k}
					</span>
				))}
			</div>
		</div>
	);
}

Object.assign(window, {
	VariantA,
	ToolCard,
	JsonScreen,
	PortsScreen,
	ProcScreen,
	DockerScreen,
	SettingsScreen,
	PaletteOverlay,
	SectionHead,
	KV,
	SettingRow,
	PaletteRow,
	stateChip,
	typeColor,
});
