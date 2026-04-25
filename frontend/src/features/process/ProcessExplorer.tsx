import { useEffect, useMemo, useState } from "react";
import {
	Cpu,
	Search as SearchIcon,
	RefreshCw,
	Square as StopIcon,
	Pause,
	Filter as FilterIcon,
} from "lucide-react";
import {
	Bar,
	Button,
	Chip,
	Input,
	Label,
	Sparkline,
	Stat,
} from "../../components/ui";
import { cn } from "../../lib/cn";

/**
 * ProcessExplorer — 进程查看器
 *
 * 设计要点:
 * - 顶部工具栏: 面包屑 + 实时指示 + 搜索框 + 视图切换 (树/平铺) + 刷新
 * - KPI 区: CPU / 内存 / 网络 / 磁盘 四个指标卡, 同步 mock 抖动
 * - 主体: 左侧进程表 (PID/Name/User/CPU/Mem/Status), 右侧详情面板
 * - 进程表支持:
 *   - 行点击 → 选中并切换右侧详情
 *   - tree 视图下子进程缩进 + └─ 前缀
 *   - service / gui 等类别使用 chip 标记
 *   - CPU / 内存 列显示数值 + 横向占用条
 *
 * 数据来源:
 * - 当前为静态 mock + 1.5s 抖动模拟实时变化
 * - 后续接入 Wails Go 服务做真实进程枚举 (gopsutil 等)
 */
export const ProcessExplorer = () => {
	const [view, setView] = useState<"tree" | "flat">("tree");
	const [query, setQuery] = useState("");
	const [selectedPid, setSelectedPid] = useState<number>(7220);
	const [tick, setTick] = useState(0);

	// 1.5s 抖动 — 模拟实时采样
	useEffect(() => {
		const timer = window.setInterval(() => setTick((t) => t + 1), 1500);
		return () => window.clearInterval(timer);
	}, []);

	// 计算 (经过抖动 + 过滤) 的进程列表
	const processes = useMemo(() => buildProcesses(tick, view), [tick, view]);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return processes;
		return processes.filter(
			(p) =>
				p.name.toLowerCase().includes(q) ||
				String(p.pid).includes(q) ||
				p.user.toLowerCase().includes(q) ||
				p.cmd.toLowerCase().includes(q),
		);
	}, [processes, query]);

	const selected = useMemo(
		() => processes.find((p) => p.pid === selectedPid) ?? processes[0],
		[processes, selectedPid],
	);

	// KPI 数据 — 简单聚合
	const totals = useMemo(() => {
		const cpu = processes.reduce((s, p) => s + p.cpu, 0);
		const mem = processes.reduce((s, p) => s + p.mem, 0);
		return {
			cpu: Math.min(99, Math.round(cpu)),
			memGb: (mem / 1024).toFixed(1),
		};
	}, [processes]);

	return (
		<div className="flex flex-1 flex-col min-h-0 bg-bg-app">
			{/* ─── 工具栏 ─── */}
			<div
				className={cn(
					"flex h-[38px] min-h-[38px] items-center gap-2 px-3",
					"border-b border-border bg-bg-surface",
				)}
			>
				<Breadcrumb items={["系统", "进程查看器"]} />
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
						placeholder="名称 或 PID…"
						className="w-[220px] pl-7"
					/>
				</div>

				<span className="h-3.5 w-px bg-border" aria-hidden="true" />

				{/* 视图切换 */}
				<Segmented
					options={[
						{ label: "树状", value: "tree" },
						{ label: "平铺", value: "flat" },
					]}
					value={view}
					onChange={(v) => setView(v as "tree" | "flat")}
				/>

				<Button variant="default" size="icon-sm" title="过滤" aria-label="过滤">
					<FilterIcon size={11} strokeWidth={1.5} />
				</Button>
				<Button variant="default" size="icon-sm" title="刷新" aria-label="刷新">
					<RefreshCw size={11} strokeWidth={1.5} />
				</Button>
			</div>

			{/* ─── KPI 区 ─── */}
			<div className={cn("grid grid-cols-2 lg:grid-cols-4 gap-2", "px-3 pt-3")}>
				<Stat
					label="CPU"
					value={String(totals.cpu)}
					unit="%"
					series={MINI_SERIES.cpu}
					seriesClassName="text-accent"
					statusClassName="bg-ok"
				/>
				<Stat
					label="内存"
					value={totals.memGb}
					unit="GB"
					series={MINI_SERIES.mem}
					seriesClassName="text-fg-muted"
					statusClassName="bg-warn"
				/>
				<Stat
					label="网络"
					value="1.2"
					unit="MB/s"
					series={MINI_SERIES.net}
					seriesClassName="text-accent"
				/>
				<Stat
					label="磁盘"
					value="3.1"
					unit="MB/s"
					series={MINI_SERIES.disk}
					seriesClassName="text-fg-muted"
				/>
			</div>

			{/* ─── 主体: 左表格 + 右详情 ─── */}
			<div
				className={cn(
					"grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[1fr_320px] gap-3",
					"px-3 py-3",
				)}
			>
				{/* 进程表 */}
				<div
					className={cn(
						"flex min-h-0 flex-col overflow-hidden",
						"rounded-md border border-border bg-bg-raised",
					)}
				>
					<div className="scrollbar-thin flex-1 overflow-auto">
						<table className="w-full border-collapse text-[12px]">
							<thead className="sticky top-0 z-10">
								<tr className="bg-bg-surface">
									<Th className="w-[64px]">PID</Th>
									<Th>名称</Th>
									<Th className="w-[80px]">用户</Th>
									<Th className="w-[140px]">CPU</Th>
									<Th className="w-[140px]">内存</Th>
									<Th className="w-[80px]">状态</Th>
								</tr>
							</thead>
							<tbody>
								{filtered.length === 0 && (
									<tr>
										<td
											colSpan={6}
											className="py-8 text-center text-[12px] text-fg-subtle"
										>
											未找到匹配的进程
										</td>
									</tr>
								)}
								{filtered.map((p) => {
									const active = p.pid === selectedPid;
									return (
										<tr
											key={p.pid}
											onClick={() => setSelectedPid(p.pid)}
											className={cn(
												"cursor-default border-b border-border-soft",
												"transition-colors duration-100",
												active ? "bg-accent-soft" : "hover:bg-bg-hover",
											)}
										>
											<Td className="font-mono text-fg">{p.pid}</Td>
											<Td>
												<div className="flex items-center gap-1.5">
													{view === "tree" && p.kind === "child" && (
														<span className="ml-3 font-mono text-fg-faint">
															└─
														</span>
													)}
													<span
														className={cn(
															"truncate",
															p.kind === "child"
																? "font-normal"
																: "font-medium",
														)}
													>
														{p.name}
													</span>
													{p.kind === "service" && (
														<Chip variant="default" size="sm">
															service
														</Chip>
													)}
													{p.kind === "gui" && (
														<Chip variant="default" size="sm">
															gui
														</Chip>
													)}
												</div>
											</Td>
											<Td className="font-mono text-[11px] text-fg-muted">
												{p.user}
											</Td>
											<Td>
												<div className="flex items-center gap-2">
													<span className="font-mono text-fg min-w-[36px] text-right">
														{p.cpu.toFixed(1)}
													</span>
													<Bar
														value={p.cpu}
														max={25}
														width={60}
														color={p.cpu > 15 ? "var(--accent)" : "var(--fg)"}
													/>
												</div>
											</Td>
											<Td>
												<div className="flex items-center gap-2">
													<span className="font-mono text-fg min-w-[52px] text-right">
														{p.mem} MB
													</span>
													<Bar
														value={p.mem}
														max={1500}
														width={60}
														color="var(--fg-muted)"
													/>
												</div>
											</Td>
											<Td>
												{p.status === "running" ? (
													<span className="inline-flex items-center gap-1 text-[11px] text-ok">
														<span className="inline-block size-1.5 rounded-full bg-ok" />
														运行
													</span>
												) : (
													<span className="inline-flex items-center gap-1 text-[11px] text-fg-subtle">
														<span className="inline-block size-1.5 rounded-full bg-fg-faint" />
														休眠
													</span>
												)}
											</Td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
					{/* 表脚 — 统计 */}
					<div
						className={cn(
							"flex items-center gap-3 px-3 py-1.5",
							"border-t border-border bg-bg-surface",
							"font-mono text-[11px] text-fg-muted",
						)}
					>
						<span>{filtered.length} 条</span>
						<span className="text-fg-faint">│</span>
						<span>共 {processes.length} 进程</span>
						<span className="flex-1" />
						<span className="text-fg-subtle">点击行选中, 右侧查看详情</span>
					</div>
				</div>

				{/* 详情面板 */}
				<aside
					className={cn(
						"flex min-h-0 flex-col overflow-hidden",
						"rounded-md border border-border bg-bg-raised",
					)}
				>
					<div
						className={cn(
							"flex h-[30px] items-center gap-2 px-3",
							"border-b border-border bg-bg-surface",
							"text-[11px] font-semibold uppercase tracking-[0.04em] text-fg-muted",
						)}
					>
						<Cpu size={11} strokeWidth={1.5} />
						<span>详情</span>
					</div>

					{selected ? (
						<div className="scrollbar-thin flex-1 overflow-auto p-3.5 text-[12px]">
							<div className="font-mono text-[14px] font-medium text-fg">
								{selected.name}
							</div>
							<div className="mt-0.5 text-fg-muted">
								PID {selected.pid} · {selected.user}
							</div>

							<div className="mt-3 flex flex-col">
								<KV
									k="命令"
									v={
										<span className="font-mono text-[11px] break-all">
											{selected.cmd}
										</span>
									}
								/>
								<KV k="用户" v={selected.user} />
								<KV
									k="状态"
									v={
										<Chip
											variant={selected.status === "running" ? "ok" : "default"}
											size="sm"
											dot
										>
											{selected.status === "running" ? "running" : "sleeping"}
										</Chip>
									}
								/>
								<KV
									k="父进程"
									v={
										selected.parent ? (
											<span className="font-mono">{selected.parent}</span>
										) : (
											<span className="text-fg-faint">—</span>
										)
									}
								/>
								<KV k="启动时间" v="14:32 (2 小时前)" />
								<KV k="线程" v="24" />
								<KV k="句柄" v="1,204" />
							</div>

							<div className="mt-4">
								<Label className="mb-1.5">CPU</Label>
								<div className="text-accent">
									<Sparkline data={MINI_SERIES.cpu} width={280} height={36} />
								</div>
							</div>

							<div className="mt-4">
								<Label className="mb-1.5">内存</Label>
								<div className="text-fg-muted">
									<Sparkline
										data={MINI_SERIES.mem.map((v) => v * 12)}
										width={280}
										height={36}
									/>
								</div>
							</div>

							{/* 操作按钮 */}
							<div className="mt-5 flex gap-1.5">
								<Button
									variant="default"
									size="sm"
									leftIcon={<Pause size={11} strokeWidth={1.5} />}
									className="flex-1"
								>
									挂起
								</Button>
								<Button
									variant="danger"
									size="sm"
									leftIcon={<StopIcon size={11} strokeWidth={1.5} />}
									className="flex-1"
								>
									结束进程树
								</Button>
							</div>
						</div>
					) : (
						<div className="flex flex-1 items-center justify-center text-[12px] text-fg-subtle">
							选择左侧进程查看详情
						</div>
					)}
				</aside>
			</div>
		</div>
	);
};

ProcessExplorer.displayName = "ProcessExplorer";

/* ═══════════════════════════════════════════════════════════════
   面包屑
   ═══════════════════════════════════════════════════════════════ */

interface BreadcrumbProps {
	items: string[];
}

const Breadcrumb = ({ items }: BreadcrumbProps) => {
	return (
		<div className="flex items-center gap-1.5 text-[12px]">
			<Cpu size={13} strokeWidth={1.5} className="text-fg-subtle" />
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
   分段控制器 (与 JsonFormatter 内的实现一致, 此处复制保持组件独立)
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
   表格 cell helper — 统一 padding / 边框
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
   KV 行 — 详情面板的 key/value 展示
   ═══════════════════════════════════════════════════════════════ */

interface KVProps {
	k: string;
	v: React.ReactNode;
}

const KV = ({ k, v }: KVProps) => (
	<div
		className={cn(
			"grid grid-cols-[100px_1fr] gap-2 py-1.5",
			"border-b border-border-soft last:border-b-0",
		)}
	>
		<span className="text-[11px] text-fg-subtle">{k}</span>
		<span className="text-[12px] text-fg break-words">{v}</span>
	</div>
);

/* ═══════════════════════════════════════════════════════════════
   Mock 数据
   ═══════════════════════════════════════════════════════════════ */

interface ProcessRow {
	pid: number;
	name: string;
	user: string;
	cpu: number;
	mem: number;
	status: "running" | "sleeping";
	kind: "system" | "gui" | "child" | "service" | "proc";
	cmd: string;
	parent?: number;
}

/**
 * 基础 mock 进程列表
 *
 * 数值通过 tick 抖动模拟实时变化, 但保持相对稳定的排序与父子关系
 */
const BASE_PROCESSES: ProcessRow[] = [
	{
		pid: 412,
		name: "System",
		user: "SYSTEM",
		cpu: 0.8,
		mem: 240,
		status: "running",
		kind: "system",
		cmd: "ntoskrnl.exe",
	},
	{
		pid: 1280,
		name: "explorer.exe",
		user: "li",
		cpu: 1.2,
		mem: 186,
		status: "running",
		kind: "gui",
		cmd: "C:\\Windows\\explorer.exe",
	},
	{
		pid: 2408,
		name: "Code.exe",
		user: "li",
		cpu: 12.4,
		mem: 612,
		status: "running",
		kind: "gui",
		cmd: "C:\\Program Files\\Microsoft VS Code\\Code.exe",
	},
	{
		pid: 2410,
		name: "code-renderer",
		user: "li",
		cpu: 8.1,
		mem: 188,
		status: "running",
		kind: "child",
		cmd: "--type=renderer",
		parent: 2408,
	},
	{
		pid: 3012,
		name: "chrome.exe",
		user: "li",
		cpu: 4.7,
		mem: 1240,
		status: "running",
		kind: "gui",
		cmd: "--profile-directory=Default",
	},
	{
		pid: 3014,
		name: "chrome.exe",
		user: "li",
		cpu: 2.1,
		mem: 412,
		status: "running",
		kind: "child",
		cmd: "--type=renderer",
		parent: 3012,
	},
	{
		pid: 3016,
		name: "chrome.exe",
		user: "li",
		cpu: 0.9,
		mem: 210,
		status: "running",
		kind: "child",
		cmd: "--type=gpu-process",
		parent: 3012,
	},
	{
		pid: 4522,
		name: "docker-desktop",
		user: "li",
		cpu: 3.2,
		mem: 520,
		status: "running",
		kind: "service",
		cmd: "DockerDesktop.exe",
	},
	{
		pid: 5110,
		name: "node.exe",
		user: "li",
		cpu: 18.9,
		mem: 520,
		status: "running",
		kind: "proc",
		cmd: "node server.js --port 3000",
	},
	{
		pid: 5112,
		name: "npm.exe",
		user: "li",
		cpu: 0.2,
		mem: 88,
		status: "sleeping",
		kind: "child",
		cmd: "npm run dev",
		parent: 5110,
	},
	{
		pid: 5640,
		name: "postgres.exe",
		user: "postgres",
		cpu: 1.4,
		mem: 340,
		status: "running",
		kind: "service",
		cmd: "postgres -D C:\\data\\pg",
	},
	{
		pid: 6001,
		name: "redis-server.exe",
		user: "li",
		cpu: 0.4,
		mem: 42,
		status: "running",
		kind: "service",
		cmd: "--port 6379",
	},
	{
		pid: 7220,
		name: "python.exe",
		user: "li",
		cpu: 22.1,
		mem: 940,
		status: "running",
		kind: "proc",
		cmd: "python train.py --epochs 30",
	},
	{
		pid: 7224,
		name: "python.exe",
		user: "li",
		cpu: 0.5,
		mem: 120,
		status: "running",
		kind: "child",
		cmd: "dataloader worker",
		parent: 7220,
	},
	{
		pid: 9010,
		name: "OneDrive.exe",
		user: "li",
		cpu: 0.3,
		mem: 160,
		status: "running",
		kind: "service",
		cmd: "OneDrive.exe /background",
	},
	{
		pid: 9340,
		name: "Slack.exe",
		user: "li",
		cpu: 1.8,
		mem: 480,
		status: "running",
		kind: "gui",
		cmd: "Slack.exe",
	},
];

/**
 * 抖动后的进程列表
 *
 * @param tick  当前抖动 tick (用于生成确定性随机)
 * @param view  视图模式 (flat 模式下子进程视为顶层进程)
 */
const buildProcesses = (tick: number, view: "tree" | "flat"): ProcessRow[] => {
	const seed = (tick * 9301 + 49297) % 233280;
	let s = seed;
	const rand = () => {
		s = (s * 9301 + 49297) % 233280;
		return s / 233280;
	};
	return BASE_PROCESSES.map((p) => ({
		...p,
		cpu: Math.max(0, p.cpu + (rand() - 0.5) * 2.4),
		mem: Math.max(8, Math.round(p.mem + (rand() - 0.5) * 24)),
		kind: view === "flat" && p.kind === "child" ? "proc" : p.kind,
	}));
};

/**
 * 性能区 sparkline 静态数据
 */
const MINI_SERIES = {
	cpu: [
		12, 18, 22, 19, 28, 34, 41, 38, 32, 28, 24, 30, 38, 44, 52, 48, 41, 36, 33,
		30, 36, 42, 38, 34,
	],
	mem: [
		48, 49, 49, 50, 51, 51, 52, 52, 53, 53, 54, 54, 55, 55, 56, 56, 57, 57, 58,
		58, 59, 59, 60, 60,
	],
	net: [
		4, 8, 12, 18, 16, 14, 22, 28, 34, 31, 28, 24, 20, 18, 26, 32, 38, 42, 38,
		34, 30, 28, 26, 24,
	],
	disk: [
		2, 3, 2, 1, 4, 6, 5, 4, 3, 2, 3, 4, 5, 4, 3, 2, 2, 3, 4, 3, 2, 1, 2, 3,
	],
};
