import { forwardRef, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { cn } from "../../lib/cn";
import { findMenuItem } from "../../data/menu";
import type { Tab, ToolId } from "../../types";

/**
 * TabBar — 顶部多 tab 标签栏
 *
 * 设计要点:
 * - 横向排列, 每个 tab 高度 34px, 与 toolbar 风格统一
 * - 激活态: 白色 (light) / 抬升 (dark) 背景 + 顶部 2px accent 指示条
 * - 非激活态: surface 背景, hover 时浅色高亮
 * - 关闭按钮 (closable=true 时显示): 平时仅在 hover 整个 tab 时出现, 鼠标悬停按钮自身时变红
 * - 中键点击 tab → 关闭 (常见浏览器约定)
 * - tab 列表过长时支持横向滚动 (隐藏滚动条, 通过 wheel 转换为横向滚动)
 * - 激活 tab 自动滚入可视区
 *
 * 交互回调:
 * - onSelect(id): 切换激活
 * - onClose(id): 关闭某个 tab
 */
export interface TabBarProps {
	tabs: Tab[];
	activeId: ToolId;
	onSelect: (id: ToolId) => void;
	onClose: (id: ToolId) => void;
	className?: string;
	/** 右侧附加内容 (例如新建 tab 按钮 / 搜索框) */
	rightSlot?: React.ReactNode;
}

export const TabBar = ({
	tabs,
	activeId,
	onSelect,
	onClose,
	className,
	rightSlot,
}: TabBarProps) => {
	const scrollerRef = useRef<HTMLDivElement | null>(null);
	const activeRef = useRef<HTMLButtonElement | null>(null);

	// 激活 tab 自动滚入可视区
	// 注意: 依赖 activeId 是必要的 — 仅当激活项变化时才需要滚动同步
	// (biome 误报为多余依赖, 这里通过 ref 间接读取节点, 但触发时机正是 activeId 改变)
	// biome-ignore lint/correctness/useExhaustiveDependencies: 触发条件依赖 activeId 变化
	useEffect(() => {
		const el = activeRef.current;
		if (!el) return;
		el.scrollIntoView({ block: "nearest", inline: "nearest" });
	}, [activeId]);

	// 鼠标滚轮 → 横向滚动 (常见 IDE / 浏览器 tab bar 约定)
	const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
		const scroller = scrollerRef.current;
		if (!scroller) return;
		// 仅当垂直滚动比横向更显著时才转换
		if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
			scroller.scrollLeft += e.deltaY;
		}
	};

	return (
		<div
			className={cn(
				"flex h-[34px] min-h-[34px] w-full items-stretch",
				"bg-bg-surface border-b border-border",
				"select-none",
				className,
			)}
			role="tablist"
		>
			{/* ─── tab 滚动容器 ─── */}
			<div
				ref={scrollerRef}
				onWheel={handleWheel}
				className={cn(
					"scrollbar-none flex flex-1 items-stretch overflow-x-auto",
					"min-w-0",
				)}
			>
				{tabs.map((tab) => (
					<TabItem
						key={tab.id}
						ref={tab.id === activeId ? activeRef : undefined}
						tab={tab}
						active={tab.id === activeId}
						onSelect={onSelect}
						onClose={onClose}
					/>
				))}
			</div>

			{/* ─── 右侧附加区 ─── */}
			{rightSlot && (
				<div className="flex shrink-0 items-center gap-1 border-l border-border px-2">
					{rightSlot}
				</div>
			)}
		</div>
	);
};

TabBar.displayName = "TabBar";

/* ═══════════════════════════════════════════════════════════════
   单个 Tab 项
   ═══════════════════════════════════════════════════════════════ */

interface TabItemProps {
	tab: Tab;
	active: boolean;
	onSelect: (id: ToolId) => void;
	onClose: (id: ToolId) => void;
}

const TabItem = forwardRef<HTMLButtonElement, TabItemProps>(
	({ tab, active, onSelect, onClose }, ref) => {
		const { t } = useTranslation();
		const item = findMenuItem(tab.id);
		const Icon = item?.icon;
		const translatedTitle = t(`tools.${tab.id}.name`, tab.title);

		// 中键点击关闭 (mousedown 阶段拦截, 避免触发系统中键滚动)
		const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
			if (e.button === 1 && tab.closable) {
				e.preventDefault();
				onClose(tab.id);
			}
		};

		const handleClose = (e: React.MouseEvent<HTMLElement>) => {
			e.stopPropagation();
			onClose(tab.id);
		};

		return (
			<button
				ref={ref}
				type="button"
				role="tab"
				aria-selected={active}
				tabIndex={active ? 0 : -1}
				onClick={() => onSelect(tab.id)}
				onMouseDown={handleMouseDown}
				className={cn(
					"group relative flex shrink-0 items-center gap-2",
					"h-full px-3",
					"text-[12px] tracking-tightish",
					"border-r border-border-soft",
					"transition-colors duration-100",
					active
						? cn("bg-bg-app text-fg")
						: cn("bg-bg-surface text-fg-muted hover:bg-bg-hover hover:text-fg"),
					/* 最大宽度限制 + 截断 */
					"max-w-[200px] min-w-[120px]",
				)}
				title={item ? t(`tools.${tab.id}.desc`, item.desc) : tab.title}
			>
				{/* 激活态顶部 accent 指示条 */}
				{active && (
					<span
						className="absolute inset-x-0 top-0 h-[2px] bg-accent"
						aria-hidden="true"
					/>
				)}

				{/* 图标 */}
				{Icon && (
					<Icon
						size={13}
						strokeWidth={1.5}
						className={cn(
							"shrink-0",
							active ? "text-accent" : "text-fg-subtle",
						)}
						aria-hidden="true"
					/>
				)}

				{/* 标题 */}
				<span
					className={cn(
						"min-w-0 flex-1 truncate text-left",
						active ? "font-medium" : "font-normal",
					)}
				>
					{translatedTitle}
				</span>

				{/* live 指示点 — 纯装饰元素, 语义已由 tab title / tooltip 承载 */}
				{item?.live && (
					<span
						className="inline-block size-1.5 shrink-0 rounded-full bg-ok"
						aria-hidden="true"
						title={t("tabbar.liveData")}
					/>
				)}

				{/* 关闭按钮 (仅 closable) — 使用 div[role=button] 避免 button 嵌套 button 的 DOM 违规 */}
				{tab.closable ? (
					<div
						role="button"
						tabIndex={-1}
						aria-label={t("tabbar.closeTab", { title: translatedTitle })}
						onClick={handleClose}
						onKeyDown={(e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								e.stopPropagation();
								onClose(tab.id);
							}
						}}
						className={cn(
							"inline-flex size-4 shrink-0 items-center justify-center",
							"rounded-xs text-fg-faint border-0 bg-transparent p-0",
							"transition-all duration-100 cursor-pointer",
							/* 默认隐藏, hover tab 或激活时显示 */
							active ? "opacity-100" : "opacity-0 group-hover:opacity-100",
							"hover:bg-bg-active hover:text-fg",
						)}
					>
						<X size={11} strokeWidth={2} />
					</div>
				) : (
					/* 占位, 保持视觉宽度对齐 */
					<span className="size-4 shrink-0" aria-hidden="true" />
				)}
			</button>
		);
	},
);

TabItem.displayName = "TabItem";
