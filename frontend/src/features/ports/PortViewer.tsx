import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Network,
	Search as SearchIcon,
	RefreshCw,
	Square as StopIcon,
	ExternalLink,
} from "lucide-react";
import { Button, Chip, Input, Label, confirmDialog } from "../../components/ui";
import { cn } from "../../lib/cn";
import {
	useConnections,
	getPortNote,
	killProcess,
	type ConnectionInfo,
} from "../../lib/useSystemService";

/**
 * PortViewer — 端口查看器
 *
 * 数据来源: Wails3 Go 后端 SystemService.GetConnections()
 *   通过 useConnections hook 每 2s 轮询一次.
 *   分别调用 gopsutil net.Connections("tcp") + net.Connections("udp"),
 *   跨平台 (Windows / Linux / macOS) 均可工作.
 *
 * 设计要点:
 * - 顶部工具栏: 面包屑 + 实时指示 + 搜索框 + 过滤分段 + 刷新
 * - 概览条: 总计 / 监听 / 已建立 / TCP / UDP 统计
 * - 主体: 左侧端口表 (Proto/Local/Remote/State/PID/Process/Note), 右侧详情面板
 * - 状态过滤: LISTENING / ESTABLISHED / 全部
 * - 协议过滤: TCP / UDP / 全部
 * - 关键字搜索: 端口号 / 进程名 / IP / 备注
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

type StateFilter = "all" | "listening" | "established";
type ProtoFilter = "all" | "tcp" | "udp";

/** 内部 PortRow — 从 ConnectionInfo 派生, 新增 note 字段 */
interface PortRow {
	proto: string;
	local: string;
	remote: string;
	state: string;
	pid: number;
	proc: string;
	note: string;
}

/** 将 ConnectionInfo 转换为 PortRow */
function toPortRow(c: ConnectionInfo): PortRow {
	return {
		proto: c.proto,
		local: c.local,
		remote: c.remote,
		state: c.state,
		pid: c.pid,
		proc: c.proc,
		note: getPortNote(c.local),
	};
}

/** 选中端口唯一 key */
const portKey = (p: PortRow): string => `${p.proto}::${p.local}::${p.pid}`;

/* ═══════════════════════════════════════════════════════════════
   主组件
   ═══════════════════════════════════════════════════════════════ */

export const PortViewer = () => {
	const { t } = useTranslation();
	const [query, setQuery] = useState("");
	const [stateFilter, setStateFilter] = useState<StateFilter>("all");
	const [protoFilter, setProtoFilter] = useState<ProtoFilter>("all");
	const [selectedKey, setSelectedKey] = useState<string>("");
	const [killing, setKilling] = useState(false);

	const { connections: rawConns, loading, error, refresh } = useConnections(2000);

	// ── 转换为 PortRow ───────────────────────────────────────────────
	const ports = useMemo(() => rawConns.map(toPortRow), [rawConns]);

	// ── 过滤 ────────────────────────────────────────────────────────
	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return ports.filter((p) => {
			if (stateFilter === "listening" && p.state !== "LISTENING") return false;
			if (stateFilter === "established" && p.state !== "ESTABLISHED") return false;
			if (protoFilter === "tcp" && p.proto !== "TCP") return false;
			if (protoFilter === "udp" && p.proto !== "UDP") return false;
			if (!q) return true;
			return (
				p.local.toLowerCase().includes(q) ||
				p.remote.toLowerCase().includes(q) ||
				String(p.pid).includes(q) ||
				p.proc.toLowerCase().includes(q) ||
				p.note.toLowerCase().includes(q)
			);
		});
	}, [ports, query, stateFilter, protoFilter]);

	// ── 选中行 ───────────────────────────────────────────────────────
	const selected = useMemo(() => {
		if (selectedKey) {
			const found = filtered.find((p) => portKey(p) === selectedKey);
			if (found) return found;
		}
		return filtered[0] ?? null;
	}, [filtered, selectedKey]);

	// ── 统计 ─────────────────────────────────────────────────────────
	const stats = useMemo(() => {
		const listening = ports.filter((p) => p.state === "LISTENING").length;
		const established = ports.filter((p) => p.state === "ESTABLISHED").length;
		const tcp = ports.filter((p) => p.proto === "TCP").length;
		const udp = ports.filter((p) => p.proto === "UDP").length;
		return { listening, established, tcp, udp, total: ports.length };
	}, [ports]);

	// ── 结束进程 ─────────────────────────────────────────────────────
	const handleKill = useCallback(async () => {
		if (!selected || !selected.pid) return;
		const ok = await confirmDialog({
			title: t('portViewer.confirmKillTitle'),
			message: t('portViewer.confirmKill', {
				proc: selected.proc || t('common.unknown'),
				pid: selected.pid,
			}),
			variant: "danger",
			confirmText: t('portViewer.killProcess'),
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
				<Breadcrumb items={[t('groups.system'), t('tools.ports.name')]} />
				<span className="inline-flex items-center gap-1.5">
					{loading ? (
						<span className="inline-block size-1.5 rounded-full bg-warn" />
					) : (
						<span className="inline-block size-1.5 animate-pulse rounded-full bg-ok" />
					)}
					<span className="text-[11px] text-fg-muted">
						{loading ? t('common.loading') : t('portViewer.refreshInterval')}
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
						placeholder={t('portViewer.searchPlaceholder')}
						className="w-[220px] pl-7"
					/>
				</div>

				<span className="h-3.5 w-px bg-border" aria-hidden="true" />

				{/* 状态过滤 */}
				<Segmented
					options={[
						{ label: t('portViewer.stateAll', '全部'), value: "all" },
						{ label: t('portViewer.states.listen'), value: "listening" },
						{ label: t('portViewer.states.established'), value: "established" },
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

				<Button
					variant="default"
					size="icon-sm"
					title={t('common.refresh')}
					aria-label={t('common.refresh')}
					onClick={refresh}
				>
					<RefreshCw
						size={11}
						strokeWidth={1.5}
						className={loading ? "animate-spin" : ""}
					/>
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
					<span className="font-medium">获取连接失败:</span>
					<span className="truncate">{error}</span>
				</div>
			)}

			{/* ─── 概览条 ─── */}
			<div
				className={cn(
					"flex items-center gap-3 px-3 py-2",
					"border-b border-border-soft bg-bg-surface/40",
					"font-mono text-[11px] text-fg-muted tabular-nums",
				)}
			>
				<StatPill label={t('portViewer.statsTotal', '总计')} value={stats.total} />
				<StatPill label={t('portViewer.states.listen')} value={stats.listening} accent="ok" />
				<StatPill label={t('portViewer.states.established')} value={stats.established} accent="accent" />
				<span className="text-fg-faint">│</span>
				<StatPill label="TCP" value={stats.tcp} />
				<StatPill label="UDP" value={stats.udp} />
				<span className="flex-1" />
				<span className="text-fg-subtle">
					{t('portViewer.showing', '显示')} {filtered.length} / {ports.length}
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
									<Th className="w-[56px]">{t('portViewer.columns.protocol')}</Th>
									<Th>{t('portViewer.columns.address')}</Th>
									<Th>{t('portViewer.columns.address', '远端')}</Th>
									<Th className="w-[130px]">{t('portViewer.columns.state')}</Th>
									<Th className="w-[64px]">{t('portViewer.columns.pid')}</Th>
									<Th>{t('portViewer.columns.process')}</Th>
									<Th>{t('portViewer.columns.port', '备注')}</Th>
								</tr>
							</thead>
							<tbody>
								{/* 加载骨架 */}
								{loading && ports.length === 0 && (
									<>
										{Array.from({ length: 8 }).map((_, i) => (
											<tr key={i} className="border-b border-border-soft">
												{Array.from({ length: 7 }).map((_, j) => (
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
											colSpan={7}
											className="py-10 text-center text-[12px] text-fg-subtle"
										>
											{query || stateFilter !== "all" || protoFilter !== "all"
												? t('common.notFound', '未找到匹配的端口')
												: t('common.noData')}
										</td>
									</tr>
								)}

								{/* 端口行 */}
								{filtered.map((p) => {
									const k = portKey(p);
									const active = k === (selectedKey || (selected ? portKey(selected) : ""));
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
											<Td className="font-mono">{p.pid || "—"}</Td>
											<Td className="truncate max-w-[120px]">{p.proc || "—"}</Td>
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
								{selected.proc || t('common.unknown')}
								{selected.pid ? ` · PID ${selected.pid}` : ""}
							</div>

							<div className="mt-3 flex flex-col">
								<KV k={t('portViewer.columns.protocol')} v={selected.proto} />
								<KV k={t('portViewer.columns.state')} v={<StateChip state={selected.state} />} />
								<KV k={t('portViewer.columns.process')} v={selected.proc || <span className="text-fg-faint">—</span>} />
								<KV
									k={t('portViewer.columns.pid')}
									v={
										selected.pid ? (
											<span className="font-mono">{selected.pid}</span>
										) : (
											<span className="text-fg-faint">—</span>
										)
									}
								/>
								<KV
									k={t('portViewer.columns.address', '远端')}
									v={
										selected.remote === "—" || !selected.remote ? (
											<span className="text-fg-faint">—</span>
										) : (
											<span className="font-mono text-[11px]">
												{selected.remote}
											</span>
										)
									}
								/>
								{selected.note && (
									<KV k="备注" v={selected.note} />
								)}
								<KV
									k="本地地址"
									v={
										<span className="font-mono text-[11px] break-all">
											{selected.local}
										</span>
									}
								/>
							</div>

							{/* LISTENING 状态附加说明 */}
							{selected.state === "LISTENING" && (
								<div className="mt-4">
									<Label className="mb-1.5">{t('portViewer.listenNote', '说明')}</Label>
									<div
										className={cn(
											"rounded-sm border border-border bg-bg-raised",
											"px-2.5 py-2",
											"text-[11px] text-fg-muted",
										)}
									>
										此端口正在监听传入连接。
										{selected.note
											? ` 通常用于 ${selected.note} 协议。`
											: ""}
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
									title={t('portViewer.viewProcess', '查看对应进程')}
									disabled={!selected.pid}
								>
									{t('portViewer.viewProcess', '查看进程')}
								</Button>
								<Button
									variant="danger"
									size="sm"
									leftIcon={<StopIcon size={11} strokeWidth={1.5} />}
									className="flex-1"
									onClick={handleKill}
									disabled={killing || !selected.pid}
								>
									{killing ? t('portViewer.killing', '终止中…') : t('portViewer.killPid', '结束 PID')}
								</Button>
							</div>
						</div>
					) : (
						<div className="flex flex-1 items-center justify-center text-[12px] text-fg-subtle">
							{loading ? t('common.loading') : t('portViewer.selectHint', '选择左侧端口查看详情')}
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
   StateChip — 根据 state 自动选取语义色
   ═══════════════════════════════════════════════════════════════ */

const StateChip = ({ state }: { state: string }) => {
	const { t } = useTranslation();
	if (state === "LISTENING") {
		return (
			<Chip variant="ok" size="sm">
				{t('portViewer.states.listen')}
			</Chip>
		);
	}
	if (state === "ESTABLISHED") {
		return (
			<Chip variant="accent" size="sm">
				{t('portViewer.states.established')}
			</Chip>
		);
	}
	if (state === "TIME_WAIT") {
		return (
			<Chip variant="warn" size="sm">
				{t('portViewer.states.timeWait')}
			</Chip>
		);
	}
	if (state === "CLOSE_WAIT") {
		return (
			<Chip variant="warn" size="sm">
				{t('portViewer.states.closeWait')}
			</Chip>
		);
	}
	return (
		<Chip variant="default" size="sm">
			{state || "—"}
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
			<span className={cn("font-medium tabular-nums", valueColor)}>{value}</span>
		</span>
	);
};

/* ═══════════════════════════════════════════════════════════════
   KV 行 — 详情面板 key/value 展示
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
