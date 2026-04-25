import { useEffect, useMemo, useState } from "react";
import {
	Network,
	Search as SearchIcon,
	RefreshCw,
	Square as StopIcon,
	ExternalLink,
} from "lucide-react";
import { Button, Chip, Input, Label } from "../../components/ui";
import { cn } from "../../lib/cn";

/**
 * PortViewer — 端口查看器
 *
 * 设计要点:
 * - 顶部工具栏: 面包屑 + 实时指示 + 搜索框 + 过滤分段 (全部/监听/已建立/TCP/UDP) + 刷新
 * - 主体: 左侧端口表 (Proto/Local/Remote/State/PID/Process/Note), 右侧详情面板
 * - 端口表支持:
 *   - 行点击 → 选中并切换右侧详情
 *   - 状态使用语义 chip 标记 (LISTENING=ok / ESTABLISHED=accent / 其他=default)
 *   - 协议使用中性 chip 标记
 *   - 过滤维度: 状态 (LISTENING / ESTABLISHED) + 协议 (TCP / UDP)
 *
 * 数据来源:
 * - 当前为静态 mock + 1.5s tick 用于实时指示动画 (端口列表本身相对稳定)
 * - 后续接入 Wails Go 服务做真实端口枚举 (gopsutil net.Connections 等)
 */

type StateFilter = "all" | "listening" | "established";
type ProtoFilter = "all" | "tcp" | "udp";

interface PortRow {
	proto: "TCP" | "UDP";
	local: string;
	remote: string;
	state: "LISTENING" | "ESTABLISHED" | "—";
	pid: number;
	proc: string;
	note: string;
}

/**
 * Mock 端口数据 — 覆盖常见的开发场景
 *
 * 包含:
 * - HTTP / HTTPS / SSH 等通用监听
 * - dev server (3000, 5173) / DB (postgres, redis)
 * - 已建立的对外连接 (github, slack 等)
 * - UDP 服务 (mDNS, NetBIOS)
 */
const PORTS: PortRow[] = [
	{
		proto: "TCP",
		local: "0.0.0.0:80",
		remote: "—",
		state: "LISTENING",
		pid: 4522,
		proc: "docker-desktop",
		note: "HTTP",
	},
	{
		proto: "TCP",
		local: "0.0.0.0:443",
		remote: "—",
		state: "LISTENING",
		pid: 4522,
		proc: "docker-desktop",
		note: "HTTPS",
	},
	{
		proto: "TCP",
		local: "127.0.0.1:3000",
		remote: "—",
		state: "LISTENING",
		pid: 5110,
		proc: "node.exe",
		note: "dev server",
	},
	{
		proto: "TCP",
		local: "127.0.0.1:5173",
		remote: "—",
		state: "LISTENING",
		pid: 5110,
		proc: "node.exe",
		note: "vite hmr",
	},
	{
		proto: "TCP",
		local: "0.0.0.0:5432",
		remote: "—",
		state: "LISTENING",
		pid: 5640,
		proc: "postgres.exe",
		note: "postgres",
	},
	{
		proto: "TCP",
		local: "127.0.0.1:6379",
		remote: "—",
		state: "LISTENING",
		pid: 6001,
		proc: "redis-server",
		note: "redis",
	},
	{
		proto: "TCP",
		local: "0.0.0.0:7860",
		remote: "—",
		state: "LISTENING",
		pid: 7220,
		proc: "python.exe",
		note: "gradio",
	},
	{
		proto: "TCP",
		local: "192.168.1.24:50412",
		remote: "140.82.113.26:443",
		state: "ESTABLISHED",
		pid: 3012,
		proc: "chrome.exe",
		note: "github.com",
	},
	{
		proto: "TCP",
		local: "192.168.1.24:50418",
		remote: "151.101.1.69:443",
		state: "ESTABLISHED",
		pid: 3012,
		proc: "chrome.exe",
		note: "cdn",
	},
	{
		proto: "TCP",
		local: "192.168.1.24:50420",
		remote: "13.107.42.12:443",
		state: "ESTABLISHED",
		pid: 9340,
		proc: "Slack.exe",
		note: "slack.com",
	},
	{
		proto: "TCP",
		local: "127.0.0.1:50501",
		remote: "127.0.0.1:3000",
		state: "ESTABLISHED",
		pid: 2408,
		proc: "Code.exe",
		note: "本地 → dev",
	},
	{
		proto: "UDP",
		local: "0.0.0.0:5353",
		remote: "*:*",
		state: "—",
		pid: 1280,
		proc: "explorer.exe",
		note: "mDNS",
	},
	{
		proto: "UDP",
		local: "0.0.0.0:137",
		remote: "*:*",
		state: "—",
		pid: 412,
		proc: "System",
		note: "NetBIOS",
	},
	{
		proto: "TCP",
		local: "0.0.0.0:22",
		remote: "—",
		state: "LISTENING",
		pid: 8412,
		proc: "wsl.exe",
		note: "sshd",
	},
];

/**
 * 选中端口的唯一 key (proto + local 组合)
 *
 * 用途: 由于不同协议可能监听相同地址 (TCP/UDP 均为 0.0.0.0:80 这种边缘场景),
 * 使用 proto+local 作为联合 key 更稳定
 */
const portKey = (p: PortRow): string => `${p.proto}::${p.local}`;

export const PortViewer = () => {
	const [query, setQuery] = useState("");
	const [stateFilter, setStateFilter] = useState<StateFilter>("all");
	const [protoFilter, setProtoFilter] = useState<ProtoFilter>("all");
	const [selectedKey, setSelectedKey] = useState<string>(() => {
		// 默认选中第 3 项 (127.0.0.1:3000 — 常见 dev server), PORTS 为静态常量必然非空
		const initial = PORTS[2] ?? PORTS[0];
		return initial ? portKey(initial) : "";
	});

	// 实时指示 tick (仅驱动顶栏的脉冲动画, 不修改数据)
	const [, setTick] = useState(0);
	useEffect(() => {
		const timer = window.setInterval(() => setTick((t) => t + 1), 1500);
		return () => window.clearInterval(timer);
	}, []);

	// 过滤后的端口列表
	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return PORTS.filter((p) => {
			// 状态过滤
			if (stateFilter === "listening" && p.state !== "LISTENING") return false;
			if (stateFilter === "established" && p.state !== "ESTABLISHED")
				return false;
			// 协议过滤
			if (protoFilter === "tcp" && p.proto !== "TCP") return false;
			if (protoFilter === "udp" && p.proto !== "UDP") return false;
			// 关键字过滤
			if (!q) return true;
			return (
				p.local.toLowerCase().includes(q) ||
				p.remote.toLowerCase().includes(q) ||
				String(p.pid).includes(q) ||
				p.proc.toLowerCase().includes(q) ||
				p.note.toLowerCase().includes(q)
			);
		});
	}, [query, stateFilter, protoFilter]);

	const selected = useMemo(
		() => PORTS.find((p) => portKey(p) === selectedKey) ?? filtered[0] ?? null,
		[selectedKey, filtered],
	);

	// 统计指标
	const stats = useMemo(() => {
		const listening = PORTS.filter((p) => p.state === "LISTENING").length;
		const established = PORTS.filter((p) => p.state === "ESTABLISHED").length;
		const tcp = PORTS.filter((p) => p.proto === "TCP").length;
		const udp = PORTS.filter((p) => p.proto === "UDP").length;
		return { listening, established, tcp, udp, total: PORTS.length };
	}, []);

	return (
		<div className="flex flex-1 flex-col min-h-0 bg-bg-app">
			{/* ─── 工具栏 ─── */}
			<div
				className={cn(
					"flex h-[38px] min-h-[38px] items-center gap-2 px-3",
					"border-b border-border bg-bg-surface",
				)}
			>
				<Breadcrumb items={["系统", "端口查看器"]} />
				<span className="inline-flex items-center gap-1.5">
					<span className="inline-block size-1.5 animate-pulse rounded-full bg-ok" />
					<span className="text-[11px] text-fg-muted">实时 · 1.5s</span>
				</span>
				<div className="flex-1" />

				{/* 搜索框 */}
				<div className="relative">
					<SearchIcon
						size={12}
						strokeWidth={1.5}
						className="absolute left-2 top-1/2 -translate-y-1/2 text-fg-subtle"
					/>
					<Input
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder="端口 · PID · 进程…"
						className="w-[220px] pl-7"
					/>
				</div>

				<span className="h-3.5 w-px bg-border" aria-hidden="true" />

				{/* 状态过滤 */}
				<Segmented
					options={[
						{ label: "全部", value: "all" },
						{ label: "监听", value: "listening" },
						{ label: "已建立", value: "established" },
					]}
					value={stateFilter}
					onChange={(v) => setStateFilter(v as StateFilter)}
				/>

				{/* 协议过滤 */}
				<Segmented
					options={[
						{ label: "TCP+UDP", value: "all" },
						{ label: "TCP", value: "tcp" },
						{ label: "UDP", value: "udp" },
					]}
					value={protoFilter}
					onChange={(v) => setProtoFilter(v as ProtoFilter)}
				/>

				<Button variant="default" size="icon-sm" title="刷新" aria-label="刷新">
					<RefreshCw size={11} strokeWidth={1.5} />
				</Button>
			</div>

			{/* ─── 概览条 ─── */}
			<div
				className={cn(
					"flex items-center gap-3 px-3 py-2",
					"border-b border-border-soft bg-bg-surface/40",
					"font-mono text-[11px] text-fg-muted tabular-nums",
				)}
			>
				<StatPill label="总计" value={stats.total} />
				<StatPill label="监听" value={stats.listening} accent="ok" />
				<StatPill label="已建立" value={stats.established} accent="accent" />
				<span className="text-fg-faint">│</span>
				<StatPill label="TCP" value={stats.tcp} />
				<StatPill label="UDP" value={stats.udp} />
				<span className="flex-1" />
				<span className="text-fg-subtle">
					显示 {filtered.length} / {PORTS.length}
				</span>
			</div>

			{/* ─── 主体: 左表格 + 右详情 ─── */}
			<div
				className={cn(
					"grid flex-1 min-h-0",
					"grid-cols-1 lg:grid-cols-[1fr_320px]",
				)}
			>
				{/* 端口表 */}
				<div className="flex min-h-0 flex-col overflow-hidden">
					<div className="scrollbar-thin flex-1 overflow-auto">
						<table className="w-full border-collapse text-[12px]">
							<thead className="sticky top-0 z-10">
								<tr className="bg-bg-surface">
									<Th className="w-[56px]">协议</Th>
									<Th>本地地址</Th>
									<Th>远端</Th>
									<Th className="w-[110px]">状态</Th>
									<Th className="w-[64px]">PID</Th>
									<Th>进程</Th>
									<Th>备注</Th>
								</tr>
							</thead>
							<tbody>
								{filtered.length === 0 && (
									<tr>
										<td
											colSpan={7}
											className="py-10 text-center text-[12px] text-fg-subtle"
										>
											未找到匹配的端口
										</td>
									</tr>
								)}
								{filtered.map((p) => {
									const k = portKey(p);
									const active = k === selectedKey;
									return (
										<tr
											key={k}
											onClick={() => setSelectedKey(k)}
											className={cn(
												"cursor-default border-b border-border-soft",
												"transition-colors duration-100",
												active ? "bg-accent-soft" : "hover:bg-bg-hover",
											)}
										>
											<Td>
												<Chip variant="default" size="sm">
													{p.proto}
												</Chip>
											</Td>
											<Td className="font-mono font-medium">{p.local}</Td>
											<Td className="font-mono text-fg-muted">{p.remote}</Td>
											<Td>
												<StateChip state={p.state} />
											</Td>
											<Td className="font-mono">{p.pid}</Td>
											<Td className="truncate">{p.proc}</Td>
											<Td className="text-fg-muted">{p.note}</Td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</div>

				{/* 详情面板 */}
				<aside
					className={cn(
						"flex min-h-0 flex-col overflow-hidden",
						"border-l border-border bg-bg-surface",
					)}
				>
					<div
						className={cn(
							"flex h-[30px] items-center gap-2 px-3",
							"border-b border-border",
							"text-[11px] font-semibold uppercase tracking-[0.04em] text-fg-muted",
						)}
					>
						<Network size={11} strokeWidth={1.5} />
						<span>详情</span>
					</div>

					{selected ? (
						<div className="scrollbar-thin flex-1 overflow-auto p-3.5 text-[12px]">
							<div className="font-mono text-[14px] font-medium text-fg break-all">
								{selected.local}
							</div>
							<div className="mt-0.5 text-fg-muted">
								{selected.proc} · PID {selected.pid}
							</div>

							<div className="mt-3 flex flex-col">
								<KV k="协议" v={selected.proto} />
								<KV k="状态" v={<StateChip state={selected.state} />} />
								<KV k="进程" v={selected.proc} />
								<KV
									k="远端"
									v={
										selected.remote === "—" || selected.remote === "*:*" ? (
											<span className="text-fg-faint">{selected.remote}</span>
										) : (
											<span className="font-mono text-[11px]">
												{selected.remote}
											</span>
										)
									}
								/>
								<KV k="备注" v={selected.note} />
								<KV k="启动时间" v="14 分钟前" />
							</div>

							{/* 已建立连接列表 (示例) */}
							{selected.state === "LISTENING" && (
								<div className="mt-4">
									<Label className="mb-1.5">已建立连接</Label>
									<div
										className={cn(
											"rounded-sm border border-border bg-bg-raised",
											"px-2.5 py-2",
											"font-mono text-[11px] text-fg-muted",
											"flex flex-col gap-0.5",
										)}
									>
										<div>127.0.0.1:50501 ← Code.exe</div>
										<div>127.0.0.1:50523 ← chrome.exe</div>
										<div>127.0.0.1:50547 ← curl.exe</div>
									</div>
								</div>
							)}

							{/* 操作按钮 */}
							<div className="mt-5 flex gap-1.5">
								<Button
									variant="default"
									size="sm"
									leftIcon={<ExternalLink size={11} strokeWidth={1.5} />}
									className="flex-1"
									title="跳转到对应进程"
								>
									查看进程
								</Button>
								<Button
									variant="danger"
									size="sm"
									leftIcon={<StopIcon size={11} strokeWidth={1.5} />}
									className="flex-1"
								>
									结束 PID
								</Button>
							</div>
						</div>
					) : (
						<div className="flex flex-1 items-center justify-center text-[12px] text-fg-subtle">
							选择左侧端口查看详情
						</div>
					)}
				</aside>
			</div>
		</div>
	);
};

PortViewer.displayName = "PortViewer";

/* ═══════════════════════════════════════════════════════════════
   面包屑
   ═══════════════════════════════════════════════════════════════ */

interface BreadcrumbProps {
	items: string[];
}

const Breadcrumb = ({ items }: BreadcrumbProps) => {
	return (
		<div className="flex items-center gap-1.5 text-[12px]">
			<Network size={13} strokeWidth={1.5} className="text-fg-subtle" />
			{items.map((it, i) => (
				<span key={it} className="flex items-center gap-1.5">
					{i > 0 && <span className="text-fg-faint">/</span>}
					<span
						className={cn(
							i === items.length - 1 ? "font-medium text-fg" : "text-fg-muted",
						)}
					>
						{it}
					</span>
				</span>
			))}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   分段控制器
   ═══════════════════════════════════════════════════════════════ */

interface SegmentedProps {
	options: { label: string; value: string }[];
	value: string;
	onChange: (value: string) => void;
}

const Segmented = ({ options, value, onChange }: SegmentedProps) => {
	return (
		<div
			className={cn(
				"inline-flex items-center gap-0",
				"rounded-sm border border-border bg-bg-hover",
				"p-0.5",
			)}
		>
			{options.map((opt) => {
				const active = opt.value === value;
				return (
					<button
						key={opt.value}
						type="button"
						onClick={() => onChange(opt.value)}
						className={cn(
							"px-2.5 py-0.5 text-[11px] font-medium rounded-xs",
							"transition-colors duration-100",
							active
								? "bg-bg-raised text-fg shadow-sm"
								: "text-fg-muted hover:text-fg",
						)}
					>
						{opt.label}
					</button>
				);
			})}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   表格 cell helpers
   ═══════════════════════════════════════════════════════════════ */

const Th = ({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) => (
	<th
		className={cn(
			"sticky top-0 px-2.5 py-2 text-left",
			"text-[10.5px] font-medium uppercase tracking-[0.06em]",
			"text-fg-subtle bg-bg-surface",
			"border-b border-border",
			className,
		)}
	>
		{children}
	</th>
);

const Td = ({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) => (
	<td className={cn("px-2.5 py-1.5 align-middle", className)}>{children}</td>
);

/* ═══════════════════════════════════════════════════════════════
   状态 chip — 根据 state 自动选取语义色
   ═══════════════════════════════════════════════════════════════ */

const StateChip = ({ state }: { state: PortRow["state"] }) => {
	if (state === "LISTENING") {
		return (
			<Chip variant="ok" size="sm">
				LISTENING
			</Chip>
		);
	}
	if (state === "ESTABLISHED") {
		return (
			<Chip variant="accent" size="sm">
				ESTABLISHED
			</Chip>
		);
	}
	return (
		<Chip variant="default" size="sm">
			{state}
		</Chip>
	);
};

/* ═══════════════════════════════════════════════════════════════
   StatPill — 概览条小指标
   ═══════════════════════════════════════════════════════════════ */

interface StatPillProps {
	label: string;
	value: number;
	accent?: "ok" | "accent" | "warn" | "err";
}

const StatPill = ({ label, value, accent }: StatPillProps) => {
	const valueColor =
		accent === "ok"
			? "text-ok"
			: accent === "accent"
				? "text-accent"
				: accent === "warn"
					? "text-warn"
					: accent === "err"
						? "text-err"
						: "text-fg";
	return (
		<span className="inline-flex items-center gap-1">
			<span className="text-fg-subtle">{label}</span>
			<span className={cn("font-medium", valueColor)}>{value}</span>
		</span>
	);
};

/* ═══════════════════════════════════════════════════════════════
   KV 行 — 详情面板的 key/value 展示
   ═══════════════════════════════════════════════════════════════ */

interface KVProps {
	k: string;
	v: React.ReactNode;
}

const KV = ({ k, v }: KVProps) => (
	<div
		className={cn(
			"grid grid-cols-[80px_1fr] gap-2 py-1.5",
			"border-b border-border-soft last:border-b-0",
		)}
	>
		<span className="text-[11px] text-fg-subtle">{k}</span>
		<span className="text-[12px] text-fg break-words">{v}</span>
	</div>
);
