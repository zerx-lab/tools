import { Search, Plus, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, Chip, Label, Stat } from "../../components/ui";
import { getHomeTools } from "../../data/toolRegistry";
import type { MenuItem, ToolId } from "../../types";
import { useTabsStore } from "../../stores/tabsStore";
import { cn } from "../../lib/cn";

/**
 * HomePage — 应用启动器 / 落地页
 *
 * 设计要点:
 * - 欢迎区: 主标题 + 副文案 + 主操作按钮 (打开命令面板 / 新建)
 * - KPI 卡片: CPU / 内存 / 网络 等性能概览 (mock sparkline 数据)
 * - 工具网格: 列出可用工具 (排除 home), 点击跳转到对应 tab
 * - 整体居中, 最大宽度 1100, 内容区垂直 24 间距
 *
 * 交互:
 * - 点击工具卡片 → 通过 tabsStore.openTab 打开 tab
 * - "打开启动器" 按钮目前为占位 (后续可接入 Ctrl+K 命令面板)
 */
export const HomePage = () => {
	const { t } = useTranslation();
	const openTab = useTabsStore((s) => s.openTab);

	/*
	 * 工具网格内容: 直接消费 toolRegistry 提供的 getHomeTools()
	 * - getHomeTools 已经过滤 hidden / showInHome === false 的项 (例如 home 自身)
	 * - 新增工具只需在 toolRegistry.ts 中 register, 此处无需任何改动
	 */
	const tools = getHomeTools();

	return (
		<div
			className={cn(
				"scrollbar-thin flex-1 min-h-0 overflow-y-auto",
				"bg-bg-app",
			)}
		>
			<div
				className={cn(
					"mx-auto flex max-w-[1100px] flex-col gap-6",
					"px-6 py-6",
				)}
			>
				{/* ═══ 欢迎区 + KPI ═══ */}
				<section
					className={cn(
						"grid gap-3",
						"grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr]",
					)}
				>
					{/* 欢迎卡片 */}
					<div
						className={cn(
							"flex flex-col gap-2.5",
							"rounded-md border border-border bg-bg-raised",
							"px-5 py-5",
						)}
					>
						<Label>{t("home.welcome")}</Label>
						<h1
							className={cn(
								"text-[22px] font-medium tracking-crisp text-fg",
								"leading-tight",
							)}
						>
							{t("home.toolsCount", { count: tools.length })}
						</h1>
						<p
							className={cn(
								"max-w-[420px] text-[12.5px] leading-[1.6]",
								"text-fg-muted",
							)}
						>
							{t("home.descriptionShort", {
								search: "Ctrl+K",
								settings: "Ctrl+,",
							})}
						</p>
						<div className="mt-1 flex flex-wrap gap-1.5">
							<Button
								variant="primary"
								size="sm"
								leftIcon={<Search size={12} strokeWidth={1.5} />}
							>
								{t("home.openLauncher")}
							</Button>
							<Button
								variant="default"
								size="sm"
								leftIcon={<Plus size={12} strokeWidth={1.5} />}
							>
								{t("home.newDraft")}
							</Button>
						</div>
					</div>

					{/* CPU 指标 */}
					<Stat
						label={t("home.cpu")}
						value="32"
						unit="%"
						series={[
							12, 18, 22, 19, 28, 34, 41, 38, 32, 28, 24, 30, 38, 44, 52, 48,
							41, 36, 33, 30, 36, 42, 38, 34,
						]}
						seriesClassName="text-accent"
						statusClassName="bg-ok"
					/>

					{/* 内存 指标 */}
					<Stat
						label={t("home.memory")}
						value="9.4"
						unit={t("home.memoryUnit", { total: "16" })}
						series={[
							48, 49, 49, 50, 51, 51, 52, 52, 53, 53, 54, 54, 55, 55, 56, 56,
							57, 57, 58, 58, 59, 59, 60, 60,
						]}
						seriesClassName="text-fg-muted"
						statusClassName="bg-warn"
					/>
				</section>

				{/* ═══ 工具网格 ═══ */}
				<section className="flex flex-col gap-3">
					<SectionHead title={t("home.toolsSectionTitle")} count={tools.length} />
					<div
						className={cn(
							"grid gap-2",
							"grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
						)}
					>
						{tools.map((tool) => (
							<ToolCard
								key={tool.id}
								tool={tool}
								onOpen={(id) => openTab(id)}
							/>
						))}
					</div>
				</section>

				{/* ═══ 提示卡 ═══ */}
				<section
					className={cn(
						"flex flex-col gap-2 rounded-md",
						"border border-dashed border-border",
						"bg-bg-surface px-4 py-3",
					)}
				>
					<Label>{t("home.tip")}</Label>
					<p className="text-[12px] leading-[1.6] text-fg-muted">
						{t("home.tipContent")}
					</p>
				</section>
			</div>
		</div>
	);
};

HomePage.displayName = "HomePage";

/* ═══════════════════════════════════════════════════════════════
   章节标题
   ═══════════════════════════════════════════════════════════════ */

interface SectionHeadProps {
	title: string;
	count?: number;
	right?: React.ReactNode;
}

const SectionHead = ({ title, count, right }: SectionHeadProps) => {
	return (
		<div className="flex items-center gap-2">
			<Label>{title}</Label>
			{count !== undefined && (
				<span className="font-mono text-[11px] text-fg-faint">
					{String(count).padStart(2, "0")}
				</span>
			)}
			<span className="ml-1 h-px flex-1 bg-border-soft" />
			{right}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   工具卡片
   ═══════════════════════════════════════════════════════════════ */

interface ToolCardProps {
	tool: MenuItem;
	onOpen: (id: ToolId) => void;
}

const ToolCard = ({ tool, onOpen }: ToolCardProps) => {
	const { t } = useTranslation();
	const Icon = tool.icon;
	return (
		<button
			type="button"
			onClick={() => onOpen(tool.id)}
			className={cn(
				"group relative flex flex-col gap-2",
				"rounded-md border border-border bg-bg-raised",
				"px-3 py-3 text-left",
				"transition-colors duration-150",
				"hover:border-border-strong hover:bg-bg-hover",
				"focus-visible:outline focus-visible:outline-2",
				"focus-visible:outline-accent-line focus-visible:-outline-offset-1",
			)}
			title={tool.desc}
		>
			<div className="flex items-center gap-2">
				{/* 图标容器 */}
				<div
					className={cn(
						"flex size-7 shrink-0 items-center justify-center",
						"rounded-sm border border-border bg-bg-hover",
						"text-fg-muted",
						"group-hover:border-accent-line group-hover:text-accent",
						"transition-colors duration-150",
					)}
				>
					<Icon size={14} strokeWidth={1.5} aria-hidden="true" />
				</div>

				<div className="flex min-w-0 flex-1 flex-col">
					<span
						className={cn(
							"truncate text-[12.5px] font-medium tracking-tightish",
							"text-fg",
						)}
					>
						{t(`tools.${tool.id}.name`, tool.name)}
					</span>
					<span className={cn("truncate text-[11px] text-fg-muted", "mt-0.5")}>
						{t(`tools.${tool.id}.desc`, tool.desc)}
					</span>
				</div>

				{/* 右侧指示 */}
				<div className="flex shrink-0 items-center gap-1.5">
					{tool.live && (
						<Chip variant="ok" size="sm" dot>
							{t("home.liveChip")}
						</Chip>
					)}
					<ArrowUpRight
						size={13}
						strokeWidth={1.5}
						className={cn(
							"text-fg-faint",
							"opacity-0 transition-opacity duration-150",
							"group-hover:opacity-100",
						)}
						aria-hidden="true"
					/>
				</div>
			</div>
		</button>
	);
};

ToolCard.displayName = "ToolCard";
