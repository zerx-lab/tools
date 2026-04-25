// Small shared UI primitives used across all three variants

// 仅保留实际使用的 hook (useMemo)
const { useMemo } = React;
const I = window.Icons;

// ─── Window chrome (Windows 11 style) ───────────────────────────
function WinBar({ title = "ztools", sub, right }) {
	return (
		<div className="winbar">
			<div className="winbar-drag">
				<span className="winbar-logo">z</span>
				<span className="winbar-title">{title}</span>
				{sub && (
					<>
						<span className="winbar-sep">/</span>
						<span>{sub}</span>
					</>
				)}
				<div style={{ flex: 1 }} />
				{right}
			</div>
			<div className="winbar-ctrl">
				<button type="button" aria-label="minimize">
					<svg
						width="10"
						height="10"
						viewBox="0 0 10 10"
						role="img"
						aria-label="minimize"
					>
						<title>minimize</title>
						<path d="M2 5h6" stroke="currentColor" strokeWidth="1" />
					</svg>
				</button>
				<button type="button" aria-label="maximize">
					<svg
						width="10"
						height="10"
						viewBox="0 0 10 10"
						role="img"
						aria-label="maximize"
					>
						<title>maximize</title>
						<rect
							x="2"
							y="2"
							width="6"
							height="6"
							fill="none"
							stroke="currentColor"
							strokeWidth="1"
						/>
					</svg>
				</button>
				<button type="button" className="close" aria-label="close">
					<svg
						width="10"
						height="10"
						viewBox="0 0 10 10"
						role="img"
						aria-label="close"
					>
						<title>close</title>
						<path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1" />
					</svg>
				</button>
			</div>
		</div>
	);
}

// ─── Sparkline (pure SVG, no libs) ──────────────────────────────
function Sparkline({
	data,
	width = 84,
	height = 22,
	stroke = "currentColor",
	fill = true,
}) {
	const max = Math.max(...data, 1);
	const min = Math.min(...data, 0);
	const span = Math.max(max - min, 1);
	const step = width / (data.length - 1);
	const pts = data.map((v, i) => [
		i * step,
		height - ((v - min) / span) * (height - 2) - 1,
	]);
	const d = pts
		.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`))
		.join(" ");
	const area = `${d} L${width},${height} L0,${height} Z`;
	return (
		<svg
			width={width}
			height={height}
			style={{ display: "block", overflow: "visible" }}
			role="img"
			aria-label="sparkline"
		>
			<title>sparkline</title>
			{fill && <path d={area} fill="currentColor" opacity="0.10" />}
			<path
				d={d}
				fill="none"
				stroke={stroke}
				strokeWidth="1.25"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

// ─── Bar meter ──────────────────────────────────────────────────
function Bar({
	value,
	max = 100,
	width = 60,
	height = 4,
	color = "var(--fg)",
}) {
	const pct = Math.min(100, (value / max) * 100);
	return (
		<div
			style={{
				width,
				height,
				background: "var(--border-soft)",
				borderRadius: 999,
				overflow: "hidden",
			}}
		>
			<div
				style={{
					width: `${pct}%`,
					height: "100%",
					background: color,
					borderRadius: 999,
				}}
			/>
		</div>
	);
}

// ─── Section label ──────────────────────────────────────────────
function Label({ children, style }) {
	return (
		<div
			style={{
				fontSize: 10,
				fontWeight: 600,
				letterSpacing: "0.08em",
				textTransform: "uppercase",
				color: "var(--fg-subtle)",
				...style,
			}}
		>
			{children}
		</div>
	);
}

// ─── Search field ───────────────────────────────────────────────
function SearchField({
	value = "",
	placeholder = "Search tools, processes, ports…",
	kbd = ["Ctrl", "K"],
	wide = false,
	onChange,
}) {
	return (
		<div
			style={{
				display: "flex",
				alignItems: "center",
				gap: 8,
				height: 30,
				padding: "0 10px",
				background: "var(--bg-input)",
				border: "1px solid var(--border-strong)",
				borderRadius: 6,
				flex: wide ? 1 : "0 0 auto",
				minWidth: wide ? 0 : 280,
				maxWidth: wide ? 520 : undefined,
			}}
		>
			<span style={{ color: "var(--fg-subtle)" }}>
				<I.Search size={13} />
			</span>
			<input
				defaultValue={value}
				placeholder={placeholder}
				onChange={(e) => onChange?.(e.target.value)}
				style={{
					flex: 1,
					border: 0,
					background: "transparent",
					outline: "none",
					color: "var(--fg)",
					font: "inherit",
					fontSize: 12,
					minWidth: 0,
				}}
			/>
			<div style={{ display: "flex", gap: 3 }}>
				{kbd.map((k, i) => (
					<span key={i} className="kbd">
						{k}
					</span>
				))}
			</div>
		</div>
	);
}

// ─── Breadcrumb ─────────────────────────────────────────────────
function Breadcrumb({ items = [] }) {
	return (
		<div
			style={{
				display: "flex",
				alignItems: "center",
				gap: 6,
				fontSize: 12,
				color: "var(--fg-muted)",
			}}
		>
			{items.map((it, i) => (
				<React.Fragment key={i}>
					{i > 0 && <span style={{ color: "var(--fg-faint)" }}>/</span>}
					<span
						style={{
							color: i === items.length - 1 ? "var(--fg)" : "var(--fg-muted)",
							fontWeight: i === items.length - 1 ? 500 : 400,
						}}
					>
						{it}
					</span>
				</React.Fragment>
			))}
		</div>
	);
}

// ─── JSON syntax highlighter (regex-based, good enough) ─────────
function JsonView({ text }) {
	const html = useMemo(() => {
		// 重命名以避免遮蔽全局 escape
		const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
		const t = escapeHtml(text);
		return t
			.replace(
				/("([^"\\]|\\.)*")(\s*:)/g,
				'<span style="color:var(--accent)">$1</span>$3',
			)
			.replace(/: ("([^"\\]|\\.)*")/g, ': <span class="j-str">$1</span>')
			.replace(/\b(true|false|null)\b/g, '<span class="j-kw">$1</span>')
			.replace(/: (-?\d+\.?\d*)/g, ': <span class="j-num">$1</span>');
	}, [text]);
	return (
		<pre
			className="mono"
			style={{
				margin: 0,
				fontSize: 12.5,
				lineHeight: 1.6,
				color: "var(--fg)",
				whiteSpace: "pre",
			}}
		>
			<style>{`
        .j-str { color: var(--ok); }
        .j-kw  { color: var(--accent); font-weight: 500; }
        .j-num { color: var(--warn); }
      `}</style>
			<span dangerouslySetInnerHTML={{ __html: html }} />
		</pre>
	);
}

// ─── Segmented control ──────────────────────────────────────────
function Segmented({ options, value, onChange }) {
	return (
		<div
			style={{
				display: "inline-flex",
				background: "var(--bg-hover)",
				border: "1px solid var(--border)",
				borderRadius: 5,
				padding: 2,
				gap: 0,
			}}
		>
			{options.map((opt) => (
				<button
					type="button"
					key={opt.value}
					onClick={() => onChange?.(opt.value)}
					style={{
						border: 0,
						background:
							value === opt.value ? "var(--bg-raised)" : "transparent",
						color: value === opt.value ? "var(--fg)" : "var(--fg-muted)",
						font: "inherit",
						fontSize: 11,
						fontWeight: 500,
						padding: "3px 10px",
						borderRadius: 3,
						cursor: "default",
						boxShadow:
							value === opt.value ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
					}}
				>
					{opt.label}
				</button>
			))}
		</div>
	);
}

// ─── Line-number gutter wrapper ─────────────────────────────────
function CodeBlock({
	code,
	filename,
	lang,
	right,
	height = "100%",
	showLines = true,
}) {
	const lines = code.split("\n");
	return (
		<div
			style={{
				display: "flex",
				flexDirection: "column",
				height,
				background: "var(--bg-code)",
				borderRadius: 6,
				border: "1px solid var(--border)",
				overflow: "hidden",
			}}
		>
			{filename && (
				<div
					style={{
						display: "flex",
						alignItems: "center",
						padding: "0 10px",
						height: 28,
						borderBottom: "1px solid var(--border)",
						fontSize: 11,
						color: "var(--fg-muted)",
						background: "var(--bg-surface)",
					}}
				>
					<span className="mono" style={{ color: "var(--fg-muted)" }}>
						{filename}
					</span>
					{lang && (
						<span className="chip" style={{ marginLeft: 8 }}>
							{lang}
						</span>
					)}
					<div style={{ flex: 1 }} />
					{right}
				</div>
			)}
			<div
				className="scroll"
				style={{ flex: 1, overflow: "auto", padding: "8px 0" }}
			>
				<div
					style={{
						display: "flex",
						fontFamily: "var(--font-mono)",
						fontSize: 12.5,
						lineHeight: "18px",
					}}
				>
					{showLines && (
						<div
							style={{
								padding: "0 10px",
								color: "var(--fg-faint)",
								textAlign: "right",
								userSelect: "none",
								minWidth: 40,
							}}
						>
							{lines.map((_, i) => (
								<div key={i}>{i + 1}</div>
							))}
						</div>
					)}
					<pre
						style={{
							margin: 0,
							padding: "0 12px 0 0",
							flex: 1,
							whiteSpace: "pre",
							color: "var(--fg)",
						}}
					>
						{code}
					</pre>
				</div>
			</div>
		</div>
	);
}

// ─── Stat tile ──────────────────────────────────────────────────
function Stat({ label, value, unit, series, color = "var(--fg)", status }) {
	return (
		<div
			style={{
				padding: "12px 14px",
				border: "1px solid var(--border)",
				borderRadius: 6,
				background: "var(--bg-raised)",
				display: "flex",
				flexDirection: "column",
				gap: 6,
			}}
		>
			<div style={{ display: "flex", alignItems: "center", gap: 6 }}>
				<span
					style={{
						fontSize: 11,
						color: "var(--fg-muted)",
						fontWeight: 500,
						letterSpacing: "0.01em",
					}}
				>
					{label}
				</span>
				{status && (
					<span
						className="dot"
						style={{ width: 5, height: 5, background: status }}
					/>
				)}
			</div>
			<div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
				<span
					className="mono"
					style={{
						fontSize: 22,
						fontWeight: 500,
						letterSpacing: "-0.02em",
						color: "var(--fg)",
					}}
				>
					{value}
				</span>
				{unit && (
					<span
						className="mono"
						style={{ fontSize: 11, color: "var(--fg-subtle)" }}
					>
						{unit}
					</span>
				)}
			</div>
			{series && (
				<div style={{ color }}>
					<Sparkline data={series} width={140} height={20} />
				</div>
			)}
		</div>
	);
}

Object.assign(window, {
	WinBar,
	Sparkline,
	Bar,
	Label,
	SearchField,
	Breadcrumb,
	JsonView,
	Segmented,
	CodeBlock,
	Stat,
});
