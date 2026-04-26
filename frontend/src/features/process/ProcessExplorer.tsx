import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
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
	confirmDialog,
} from "../../components/ui";
import { cn } from "../../lib/cn";
import {
	useProcesses,
	inferKind,
	formatCreateTime,
	killProcess,
	type ProcessInfo,
	type ProcessKind,
} from "../../lib/useSystemService";

/**
 * ProcessExplorer — 进程查看器
 *
 * 数据来源: Wails3 Go 后端 SystemService.GetProcesses()
 *   通过 useProcesses hook 每 2s 轮询一次.
 *   首次采样 CPU% 为 0 (gopsutil 需要两次采样才能计算 delta),
 *   第二次起 CPU% 反映实际近期占用.
 *
 * 设计要点:
 * - 顶部工具栏: 面包屑 + 实时指示 + 搜索框 + 视图切换 (树/平铺) + 刷新
 * - KPI 区: CPU / 内存 四个指标卡 + 滚动 sparkline (24 个采样点)
 * - 主体: 左侧进程表 (PID/Name/User/CPU/Mem/Status), 右侧详情面板
 * - 进程表支持:
 *   - 行点击 → 选中并切换右侧详情
 *   - tree 视图下子进程缩进 + └─ 前缀
 *   - service / gui 等类别使用 chip 标记
 *   - CPU / 内存 列显示数值 + 横向占用条
 */

/* ═══════════════════════════════════════════════════════════════
   内部 ProcessRow 类型 (UI 层使用, 从 ProcessInfo 派生)
   ═══════════════════════════════════════════════════════════════ */

interface ProcessRow {
	pid: number;
	name: string;
	user: string;
	cpu: number;
	mem: number;
	status: "running" | "sleeping" | string;
	kind: ProcessKind;
	cmd: string;
	parent?: number;
	threads: number;
	createMs: number;
}

/** 将 ProcessInfo[] 转换为 ProcessRow[], 推断 kind */
function toRows(infos: ProcessInfo[], view: "tree" | "flat"): ProcessRow[] {
	const pidSet = new Set(infos.map((p) => p.pid));
	return infos.map((p): ProcessRow => {
		const kind = inferKind(p, pidSet);
		return {
			pid: p.pid,
			name: p.name || `[${p.pid}]`,
			user: p.user,
			cpu: p.cpu,
			mem: p.mem,
			status: p.status || "running",
			// flat 视图下子进程视为顶层
			kind: view === "flat" && kind === "child" ? "proc" : kind,
			cmd: p.cmd,
			parent: p.ppid > 1 ? p.ppid : undefined,
			threads: p.threads,
			createMs: p.createMs,
		};
	});
}

/* ═══════════════════════════════════════════════════════════════
   主组件
   ═══════════════════════════════════════════════════════════════ */

export const ProcessExplorer = () => {
	const { t } = useTranslation();
	const [view, setView] = useState<"tree" | "flat">("tree");
	const [query, setQuery] = useState("");
	const [selectedPid, setSelectedPid] = useState<number | null>(null);
	const [killing, setKilling] = useState(false);

	const { processes: rawProcesses, loading, error, refresh } = useProcesses(2000);

	// ── 滚动历史 (24 个采样点, 驱动 KPI sparkline) ──────────────────
	const cpuHistory = useRef<number[]>(new Array(24).fill(0));
	const memHistory = useRef<number[]>(new Array(24).fill(0));

	// 每次进程数据更新时追加一个采样点
	useEffect(() => {
		if (!rawProcesses.length) return;
		const totalCpu = Math.min(
			100,
			rawProcesses.reduce((s, p) => s + p.cpu, 0),
		);
		const totalMem = rawProcesses.reduce((s, p) => s + p.mem, 0);
		cpuHistory.current = [...cpuHistory.current.slice(-23), totalCpu];
		memHistory.current = [...memHistory.current.slice(-23), totalMem / 1024]; // GB
	}, [rawProcesses]);

	// ── 构建 ProcessRow[] ────────────────────────────────────────────
	const processes = useMemo(() => toRows(rawProcesses, view), [rawProcesses, view]);

	// ── 过滤 ─────────────────────────────────────────────────────────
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

	// ── 选中进程 ─────────────────────────────────────────────────────
	const selected = useMemo(() => {
		if (selectedPid !== null) {
			const found = processes.find((p) => p.pid === selectedPid);
			if (found) return found;
		}
		// 默认选第一个
		return filtered[0] ?? null;
	}, [processes, filtered, selectedPid]);

	// ── KPI 聚合 ──────────────────────────────────────────────────────
	const totals = useMemo(() => {
		const cpu = processes.reduce((s, p) => s + p.cpu, 0);
		const mem = processes.reduce((s, p) => s + p.mem, 0);
		return {
			cpu: Math.min(9999, Math.round(cpu * 10) / 10),
			memGb: (mem / 1024).toFixed(1),
		};
	}, [processes]);

	// ── 动态 Bar 上限 (适配实际数据量级) ─────────────────────────────
	const maxCpu = useMemo(
		() => Math.max(25, Math.ceil(Math.max(...processes.map((p) => p.cpu), 1) / 10) * 10),
		[processes],
	);
	const maxMem = useMemo(
		() => Math.max(512, Math.ceil(Math.max(...processes.map((p) => p.mem), 1) / 512) * 512),
		[processes],
	);

	// ── 结束进程 ─────────────────────────────────────────────────────
	const handleKill = useCallback(async () => {
		if (!selected) return;
		const ok = await confirmDialog({
			title: t('processExplorer.confirmKillTitle'),
			message: t('processExplorer.confirmKill', {
				name: selected.name,
				pid: selected.pid,
			}),
			variant: "danger",
			confirmText: t('processExplorer.killProcess'),
			cancelText: t('common.cancel'),
		});
		if (!ok) return;
		setKilling(true);
		await killProcess(selected.pid);
		setKilling(false);
		refresh();
	}, [selected, refresh, t]);

	return (
		<div className="flex flex-1 flex-col min-h-0 bg-bg-app">
			{/* ─── 工具栏 ─── */}
			<div
				className={cn(
					"flex h-[38px] min-h-[38px] items-center gap-2 px-3",
					"border-b border-border bg-bg-surface",
				)}
			>
				<Breadcrumb items={[t('groups.system'), t('tools.process.name')]} />
				<span className="inline-flex items-center gap-1.5">
					{loading ? (
						<span className="inline-block size-1.5 rounded-full bg-warn" />
					) : (
						<span className="inline-block size-1.5 animate-pulse rounded-full bg-ok" />
					)}
					<span className="text-[11px] text-fg-muted">
						{loading ? t('common.loading') : t('processExplorer.refreshInterval')}
					</span>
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
						placeholder={t('processExplorer.searchPlaceholder')}
						className="w-[220px] pl-7"
					/>
				</div>

				<span className="h-3.5 w-px bg-border" aria-hidden="true" />

				{/* 视图切换 */}
				<Segmented
					options={[
						{ label: t('processExplorer.viewTree', '树状'), value: "tree" },
						{ label: t('processExplorer.viewFlat', '平铺'), value: "flat" },
					]}
					value={view}
					onChange={(v) => setView(v as "tree" | "flat")}
				/>

				<Button variant="default" size="icon-sm" title={t('common.search', '过滤')} aria-label={t('common.search', '过滤')}>
					<FilterIcon size={11} strokeWidth={1.5} />
				</Button>
				<Button
					variant="default"
					size="icon-sm"
					title={t('common.refresh')}
					aria-label={t('common.refresh')}
					onClick={refresh}
				>
					<RefreshCw size={11} strokeWidth={1.5} className={loading ? "animate-spin" : ""} />
				</Button>
			</div>

			{/* ─── 错误条 ─── */}
			{error && (
				<div
					className={cn(
						"flex items-center gap-2 px-3 py-1.5",
						"bg-danger/10 border-b border-danger/30",
						"text-[11px] text-danger",
					)}
				>
					<span className="font-medium">获取进程失败:</span>
					<span className="truncate">{error}</span>
				</div>
			)}

			{/* ─── KPI 区 ─── */}
			<div className={cn("grid grid-cols-2 lg:grid-cols-4 gap-2", "px-3 pt-3")}>
				<Stat
					label="CPU"
					value={String(totals.cpu)}
					unit="%"
					series={cpuHistory.current}
					seriesClassName="text-accent"
					statusClassName="bg-ok"
				/>
				<Stat
					label={t('processExplorer.columns.memory')}
					value={totals.memGb}
					unit="GB"
					series={memHistory.current}
					seriesClassName="text-fg-muted"
					statusClassName="bg-warn"
				/>
				<Stat
					label={t('processExplorer.procCount', '进程数')}
					value={String(processes.length)}
					unit={t('processExplorer.procUnit', '个')}
					series={[]}
					seriesClassName="text-fg-subtle"
				/>
				<Stat
					label={t('processExplorer.threadCount', '线程数')}
					value={String(processes.reduce((s, p) => s + (p.threads || 0), 0))}
					unit={t('processExplorer.threadUnit', '条')}
					series={[]}
					seriesClassName="text-fg-subtle"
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
									<Th className="w-[64px]">{t('processExplorer.columns.pid')}</Th>
									<Th>{t('processExplorer.columns.name')}</Th>
									<Th className="w-[80px]">{t('processExplorer.columns.user')}</Th>
									<Th className="w-[140px]">{t('processExplorer.columns.cpu')}</Th>
									<Th className="w-[140px]">{t('processExplorer.columns.memory')}</Th>
									<Th className="w-[80px]">{t('processExplorer.columns.status')}</Th>
								</tr>
							</thead>
							<tbody>
								{/* 加载骨架 */}
								{loading && processes.length === 0 && (
									<>
										{Array.from({ length: 8 }).map((_, i) => (
											<tr key={i} className="border-b border-border-soft">
												{Array.from({ length: 6 }).map((_, j) => (
													<td key={j} className="px-2.5 py-1.5">
														<div className="h-3 rounded bg-bg-hover animate-pulse" />
													</td>
												))}
											</tr>
										))}
									</>
								)}

								{/* 空状态 */}
								{!loading && filtered.length === 0 && (
									<tr>
										<td
											colSpan={6}
											className="py-8 text-center text-[12px] text-fg-subtle"
										>
											{query ? t('common.notFound', '未找到匹配的进程') : t('common.noData')}
										</td>
									</tr>
								)}

								{/* 进程行 */}
								{filtered.map((p) => {
									const active = p.pid === selected?.pid;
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
													{p.kind === "system" && (
														<Chip variant="default" size="sm">
															system
														</Chip>
													)}
												</div>
											</Td>
											<Td className="font-mono text-[11px] text-fg-muted">
												{p.user || "—"}
											</Td>
											<Td>
												<div className="flex items-center gap-2">
													<span className="font-mono text-fg min-w-[40px] text-right">
														{p.cpu.toFixed(1)}
													</span>
													<Bar
														value={p.cpu}
														max={maxCpu}
														width={60}
														color={
															p.cpu > maxCpu * 0.6
																? "var(--accent)"
																: "var(--fg)"
														}
													/>
												</div>
											</Td>
											<Td>
												<div className="flex items-center gap-2">
													<span className="font-mono text-fg min-w-[52px] text-right">
														{p.mem.toFixed(0)} MB
													</span>
													<Bar
														value={p.mem}
														max={maxMem}
														width={60}
														color="var(--fg-muted)"
													/>
												</div>
											</Td>
											<Td>
												{p.status === "running" ? (
													<span className="inline-flex items-center gap-1 text-[11px] text-ok">
														<span className="inline-block size-1.5 rounded-full bg-ok" />
														{t('processExplorer.statusRunning', '运行')}
													</span>
												) : p.status === "zombie" ? (
													<span className="inline-flex items-center gap-1 text-[11px] text-danger">
														<span className="inline-block size-1.5 rounded-full bg-danger" />
														{t('processExplorer.statusZombie', '僵尸')}
													</span>
												) : (
													<span className="inline-flex items-center gap-1 text-[11px] text-fg-subtle">
														<span className="inline-block size-1.5 rounded-full bg-fg-faint" />
														{t('processExplorer.statusSleeping', '休眠')}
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
						<span>{filtered.length} {t('processExplorer.rowUnit', '条')}</span>
						<span className="text-fg-faint">│</span>
						<span>{t('processExplorer.totalProc', '共')} {processes.length} {t('processExplorer.procUnit', '进程')}</span>
						<span className="flex-1" />
						<span className="text-fg-subtle">{t('processExplorer.clickHint', '点击行选中, 右侧查看详情')}</span>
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
								PID {selected.pid}
								{selected.user ? ` · ${selected.user}` : ""}
							</div>

							<div className="mt-3 flex flex-col">
								<KV
									k={t('processExplorer.detailCmd', '命令')}
									v={
										selected.cmd ? (
											<span className="font-mono text-[11px] break-all">
												{selected.cmd}
											</span>
										) : (
											<span className="text-fg-faint">—</span>
										)
									}
								/>
								<KV k={t('processExplorer.columns.user')} v={selected.user || <span className="text-fg-faint">—</span>} />
								<KV
									k={t('processExplorer.columns.status')}
									v={
										<Chip
											variant={selected.status === "running" ? "ok" : "default"}
											size="sm"
											dot
										>
											{selected.status === "running"
												? "running"
												: selected.status === "zombie"
													? "zombie"
													: "sleeping"}
										</Chip>
									}
								/>
								<KV
									k={t('processExplorer.detailParent', '父进程')}
									v={
										selected.parent ? (
											<button
												type="button"
												className="font-mono text-accent hover:underline cursor-pointer"
												onClick={() =>
													setSelectedPid(selected.parent!)
												}
											>
												{selected.parent}
											</button>
										) : (
											<span className="text-fg-faint">—</span>
										)
									}
								/>
								<KV k={t('processExplorer.detailCreated', '启动时间')} v={formatCreateTime(selected.createMs)} />
								<KV
									k={t('processExplorer.detailThreads', '线程')}
									v={
										selected.threads > 0 ? (
											<span className="font-mono">{selected.threads}</span>
										) : (
											<span className="text-fg-faint">—</span>
										)
									}
								/>
							</div>

							{/* CPU/Mem 趋势 (系统总量历史, 非单进程) */}
							<div className="mt-4">
								<Label className="mb-1.5">{t('processExplorer.cpuTrend', '系统 CPU 趋势')}</Label>
								<div className="text-accent">
									<Sparkline
										data={cpuHistory.current}
										width={280}
										height={36}
									/>
								</div>
							</div>

							<div className="mt-4">
								<Label className="mb-1.5">{t('processExplorer.memTrend', '系统内存趋势 (GB)')}</Label>
								<div className="text-fg-muted">
									<Sparkline
										data={memHistory.current}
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
									disabled
									title={t('processExplorer.suspendBtn', '暂不支持')}
								>
									{t('processExplorer.suspendBtn', '挂起')}
								</Button>
								<Button
									variant="danger"
									size="sm"
									leftIcon={<StopIcon size={11} strokeWidth={1.5} />}
									className="flex-1"
									onClick={handleKill}
									disabled={killing}
								>
									{killing ? t('processExplorer.killing', '终止中…') : t('processExplorer.killProcess')}
								</Button>
							</div>
						</div>
					) : (
						<div className="flex flex-1 items-center justify-center text-[12px] text-fg-subtle">
							{loading ? t('common.loading') : t('processExplorer.selectHint', '选择左侧进程查看详情')}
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
   表格 cell helper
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
