import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronsLeft, ChevronsRight, Settings } from "lucide-react";
import { cn } from "../../lib/cn";
import { getMenuByGroup } from "../../data/menu";
import type { MenuItem, ToolId } from "../../types";
import { Kbd } from "../ui";
import { ResizeHandle } from "./ResizeHandle";
import {
	AUTO_COLLAPSE_THRESHOLD,
	COLLAPSED_WIDTH,
	useSidebarStore,
} from "../../stores/sidebarStore";
import { useTabsStore } from "../../stores/tabsStore";

/**
 * Sidebar — 侧边栏导航 (支持实时拖拽改宽 + 拖到窄实时折叠 + 折叠态拖回展开)
 *
 * 交互模型 (参考 shadcn/ui sidebar):
 *
 * ─── 静态态 (非拖拽中) ───
 *   - 折叠 (collapsed=true)  : 宽度 = COLLAPSED_WIDTH (48px), 内容仅图标
 *   - 展开 (collapsed=false) : 宽度 = store.width, 内容图标 + 文字 + 分组标签
 *
 * ─── 拖拽中 ───
 *   - sidebar 宽度严格跟手 (renderWidth = store.width, 不切到 COLLAPSED_WIDTH)
 *     这样视觉上没有 jumpy 跳变, 鼠标拖到哪 sidebar 就到哪
 *   - 当 width < AUTO_COLLAPSE_THRESHOLD 时, 内容立即切换为图标 only
 *     (visuallyCollapsed 派生状态, 不修改 store.collapsed)
 *     这给用户一个明确的"再拖一点就折叠"的视觉反馈
 *   - 当 width >= AUTO_COLLAPSE_THRESHOLD 时, 内容立即恢复为完整态
 *   - ResizeHandle 始终渲染 (折叠态也保留), 用户可以从折叠态拖出来直接展开
 *
 * ─── 拖拽结束 (commitWidth 决策) ───
 *   - if final width < AUTO_COLLAPSE_THRESHOLD:
 *       store: collapsed = true, width 恢复为 beforeDragWidth (避免下次展开过窄)
 *       视觉: renderWidth 从 final → COLLAPSED_WIDTH 平滑过渡 (transition-[width])
 *   - else:
 *       store: collapsed = false, width = final
 *       视觉: 保持当前宽度, 无过渡
 *
 * 性能:
 * - visuallyCollapsed 是 useMemo 派生, 仅在 (isResizing | width | collapsed) 变化时重算
 * - SidebarItem / SidebarGroup 接收 collapsed prop (即 visuallyCollapsed),
 *   父级 width 高频变化时仍会触发子组件 reconcile, 但 props 浅相等时 React 会跳过 DOM 操作
 * - 拖拽过程中 zustand 的 set 不持久化 (避免高频 localStorage 写入)
 */
export interface SidebarProps {
	/** 当前激活的工具 id */
	activeId: ToolId;
	/** 菜单项点击回调 */
	onSelect: (id: ToolId) => void;
	className?: string;
}

export const Sidebar = ({ activeId, onSelect, className }: SidebarProps) => {
	const { t } = useTranslation();
	// ─── store 订阅 ───
	const width = useSidebarStore((s) => s.width);
	const collapsed = useSidebarStore((s) => s.collapsed);
	const setWidth = useSidebarStore((s) => s.setWidth);
	const commitWidth = useSidebarStore((s) => s.commitWidth);
	const toggleCollapsed = useSidebarStore((s) => s.toggleCollapsed);
	const resetWidth = useSidebarStore((s) => s.resetWidth);

	// 缓存分组聚合结果 (静态常量, 不会运行时变化)
	const grouped = useMemo(() => getMenuByGroup(), []);

	// ─── 拖拽态 ───

	/**
	 * 拖拽起点宽度快照
	 *
	 * 由 onResizeStart 写入: 折叠态用 COLLAPSED_WIDTH, 展开态用 width
	 * 后续 onResize 收到的 deltaX 会基于这个快照计算新宽度,
	 * 避免在拖拽循环中读取已变化的 width 导致累积漂移
	 */
	const startWidthRef = useRef<number>(width);

	/**
	 * 拖拽中标记 — 用于:
	 * 1. 关闭 sidebar 宽度 transition (拖拽中宽度立即跟手, 不要 150ms 滞后)
	 * 2. 让 visuallyCollapsed 切换为"实时计算"模式 (基于当前 width 与阈值比较)
	 *
	 * 折叠/展开切换 (非拖拽) 时仍走过渡动画, 视觉平滑
	 */
	const [isResizing, setIsResizing] = useState(false);

	// ─── 派生状态 ───

	/**
	 * 视觉折叠态 — 决定内容如何渲染 (图标 only vs 完整)
	 *
	 * 注意: 这与 store.collapsed 的差异是关键设计点:
	 * - store.collapsed 表示用户的"持久化偏好" (松手后的最终状态)
	 * - visuallyCollapsed 表示"当前一帧应该呈现的视觉" (拖拽中实时跟随 width)
	 *
	 * 拖拽中: 取决于当前 width 是否低于阈值, 给用户即时反馈
	 * 静态时: 直接跟随 store.collapsed
	 */
	const visuallyCollapsed = useMemo(() => {
		if (isResizing) return width < AUTO_COLLAPSE_THRESHOLD;
		return collapsed;
	}, [isResizing, width, collapsed]);

	/**
	 * 实际渲染的容器宽度
	 *
	 * - 拖拽中: 严格 = width (跟手, 不切到 COLLAPSED_WIDTH 避免 jumpy)
	 * - 静态折叠: = COLLAPSED_WIDTH (固定 48)
	 * - 静态展开: = width
	 *
	 * 拖拽结束触发 collapsed=true 时, renderWidth 会从 dragWidth 跳变到
	 * COLLAPSED_WIDTH, 这个跳变由 width 过渡 (transition-[width] 150ms) 平滑掉
	 */
	const renderWidth = useMemo(() => {
		if (isResizing) return width;
		return collapsed ? COLLAPSED_WIDTH : width;
	}, [isResizing, width, collapsed]);

	// ─── 拖拽事件 ───

	const handleResizeStart = () => {
		// 起点取当前显示宽度: 折叠态 = COLLAPSED_WIDTH, 展开态 = width
		// 这样无论从哪种状态开始拖, deltaX 计算的新宽度都符合用户的鼠标位置预期
		startWidthRef.current = collapsed ? COLLAPSED_WIDTH : width;
		setIsResizing(true);
	};

	const handleResize = (deltaX: number) => {
		// 拖拽中实时更新 width (不持久化), 仅安全 clamp, 不做 UX 限制
		// 视觉上 sidebar 立即跟手; visuallyCollapsed 自动派生, 内容立即切换图标 only
		setWidth(startWidthRef.current + deltaX);
	};

	const handleResizeEnd = () => {
		setIsResizing(false);
		// 拖拽结束: store 决定折叠或持久化新宽度
		// - finalWidth < AUTO_COLLAPSE_THRESHOLD → 自动折叠, width 恢复 beforeDrag
		// - 否则 → 持久化 finalWidth
		const finalWidth = useSidebarStore.getState().width;
		commitWidth(finalWidth, startWidthRef.current);
	};

	return (
		<aside
			className={cn(
				"relative flex flex-col min-w-0 shrink-0",
				"bg-bg-surface",
				/*
				 * 右边线策略:
				 * - 静态折叠态 (非拖拽 + collapsed=true): sidebar 渲染自己的 border-r
				 *   (折叠态 ResizeHandle 仍然渲染并提供边线, 但折叠态视觉宽度恒定 48px,
				 *    保留 border-r 作为视觉兜底, 即便未来 ResizeHandle 隐藏也不会丢边线)
				 * - 其他情况: 由 ResizeHandle 渲染 1px 边线 (统一替代 border-r),
				 *   避免双线视觉割裂
				 */
				!isResizing && collapsed && "border-r border-border",
				/*
				 * 仅在折叠/展开切换时启用宽度过渡
				 * - 拖拽中: 关闭过渡, 立即跟手
				 * - 拖拽结束触发 collapsed: width 从 dragWidth 平滑过渡到 COLLAPSED_WIDTH
				 * - 点击折叠按钮: 保留过渡
				 */
				!isResizing && "transition-[width] duration-150 ease-out",
				className,
			)}
			style={{ width: renderWidth }}
			data-collapsed={collapsed ? "true" : "false"}
			data-visually-collapsed={visuallyCollapsed ? "true" : "false"}
			data-resizing={isResizing ? "true" : "false"}
			aria-label={t("sidebar.aria")}
		>
			{/* ─── 菜单区 (滚动) ─── */}
			<nav className="scrollbar-thin flex-1 overflow-y-auto py-1">
				{grouped.map(({ group, items }) => (
						<SidebarGroup
							key={group.id}
							groupId={group.id}
							label={group.label}
							items={items}
							activeId={activeId}
							onSelect={onSelect}
							collapsed={visuallyCollapsed}
						/>
					))}
			</nav>

			{/* ─── 底部 (设置 / 折叠按钮) ─── */}
			<SidebarFooter
				collapsed={visuallyCollapsed}
				onToggleCollapsed={toggleCollapsed}
			/>

			{/*
			 * ─── 右边缘拖拽手柄 ───
			 *
			 * 始终渲染 (折叠态也保留), 这样:
			 * - 折叠态用户也能从右边缘拖出来直接展开 (起点 = COLLAPSED_WIDTH)
			 * - 与 shadcn/ui sidebar 双向交互模型一致
			 */}
			<ResizeHandle
				onResizeStart={handleResizeStart}
				onResize={handleResize}
				onResizeEnd={handleResizeEnd}
				onReset={resetWidth}
			/>
		</aside>
	);
};

Sidebar.displayName = "Sidebar";

/* ═══════════════════════════════════════════════════════════════
   Sidebar 分组
   ═══════════════════════════════════════════════════════════════ */

interface SidebarGroupProps {
	groupId: string;
	label: string;
	items: MenuItem[];
	activeId: ToolId;
	onSelect: (id: ToolId) => void;
	collapsed: boolean;
}

const SidebarGroup = ({
	groupId,
	label,
	items,
	activeId,
	onSelect,
	collapsed,
}: SidebarGroupProps) => {
	const { t } = useTranslation();
	return (
		<div className="mb-1">
			{/*
			 * 分组标签 — 折叠态下用一条细分割线代替文字
			 * (避免折叠态出现被截断的文字残影)
			 */}
			{collapsed ? (
				<div className="mx-2 my-2 h-px bg-border-soft" aria-hidden="true" />
			) : (
				<div
					className={cn(
						"px-3 pt-3 pb-1.5",
						"text-[10px] font-semibold uppercase tracking-[0.08em]",
						"text-fg-subtle select-none",
						/* 文字内容超出时不换行, 防止拖拽到中间宽度时分组标题换行抖动 */
						"whitespace-nowrap overflow-hidden",
					)}
				>
						{t(`groups.${groupId}`, label)}
					</div>
			)}

			<ul className="flex flex-col gap-px">
				{items.map((item) => (
					<SidebarItem
						key={item.id}
						item={item}
						active={activeId === item.id}
						onSelect={onSelect}
						collapsed={collapsed}
					/>
				))}
			</ul>
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   Sidebar 项
   ═══════════════════════════════════════════════════════════════ */

interface SidebarItemProps {
	item: MenuItem;
	active: boolean;
	onSelect: (id: ToolId) => void;
	collapsed: boolean;
}

const SidebarItem = ({
	item,
	active,
	onSelect,
	collapsed,
}: SidebarItemProps) => {
	const { t } = useTranslation();
	const Icon = item.icon;

	return (
		<li>
			<button
				type="button"
				onClick={() => onSelect(item.id)}
				className={cn(
					"group relative flex w-full items-center",
					"my-0 px-2 py-1.5",
					"rounded-sm text-left",
					"text-[12.5px] font-medium tracking-tightish",
					"transition-colors duration-100",
					/* 折叠态居中图标; 展开态左对齐 + 项目间距 */
					collapsed ? "mx-1.5 justify-center gap-0" : "mx-1.5 gap-2",
					/* 宽度补偿 mx-1.5 占用的 12px */
					"max-w-[calc(100%-12px)]",
					/* 内容防换行 — 拖拽至中间宽度时, 防止文字回流 */
					"overflow-hidden whitespace-nowrap",
					active
						? "bg-accent-soft text-accent"
						: "text-fg-muted hover:bg-bg-hover hover:text-fg",
				)}
				aria-current={active ? "page" : undefined}
				/* 折叠态的 tooltip 显示菜单名称, 展开态显示描述 */
				title={
					collapsed
						? t(`tools.${item.id}.name`, item.name)
						: t(`tools.${item.id}.desc`, item.desc)
				}
			>
				{/* 激活态左侧 accent 竖线 */}
				{active && (
					<span
						className={cn(
							"absolute top-1/2 -translate-y-1/2",
							"h-3.5 w-[2px] rounded-r bg-accent",
							"left-0",
						)}
						aria-hidden="true"
					/>
				)}

				<Icon
					size={14}
					strokeWidth={1.5}
					className="shrink-0"
					aria-hidden="true"
				/>

				{/* 展开态: 名称 + live 指示点 */}
				{!collapsed && (
					<>
						<span className="min-w-0 flex-1 truncate">{t(`tools.${item.id}.name`, item.name)}</span>
						{item.live && (
							<span
								className="inline-block size-1.5 shrink-0 rounded-full bg-ok"
								aria-hidden="true"
								title={t("sidebar.liveIndicator")}
							/>
						)}
					</>
				)}

				{/* 折叠态: 用图标右上角的小红点表示 live, 无文字 */}
				{collapsed && item.live && (
						<span
							className={cn(
								"absolute top-1 right-1",
								"inline-block size-1.5 rounded-full bg-ok",
								/* 描边一圈背景色, 让小点在 hover 态下也清晰可辨 */
								"ring-1 ring-bg-surface",
							)}
							aria-hidden="true"
							title={t("sidebar.liveIndicator")}
						/>
					)}
			</button>
		</li>
	);
};

/* ═══════════════════════════════════════════════════════════════
   Sidebar 底部 — 设置入口 + 折叠/展开按钮
   ═══════════════════════════════════════════════════════════════ */

interface SidebarFooterProps {
	collapsed: boolean;
	onToggleCollapsed: () => void;
}

const SidebarFooter = ({
	collapsed,
	onToggleCollapsed,
}: SidebarFooterProps) => {
	const { t } = useTranslation();
	const openTab = useTabsStore((s) => s.openTab);

	const handleOpenSettings = () => {
		openTab("settings");
	};

	if (collapsed) {
		/* 折叠态: 设置图标 + 展开按钮 */
		return (
			<div
				className={cn(
					"flex flex-col items-center gap-1",
					"px-2 py-2",
					"border-t border-border",
				)}
			>
				<button
						type="button"
						onClick={handleOpenSettings}
						className={cn(
							"inline-flex h-6 w-6 items-center justify-center",
							"rounded-xs text-fg-faint",
							"hover:bg-bg-hover hover:text-fg",
							"transition-colors duration-100",
						)}
						aria-label={t("sidebar.settings")}
						title={t("sidebar.settingsShortcut")}
					>
						<Settings size={12} strokeWidth={1.5} />
					</button>
					<button
						type="button"
						onClick={onToggleCollapsed}
						className={cn(
							"inline-flex h-6 w-6 items-center justify-center",
							"rounded-xs text-fg-faint",
							"hover:bg-bg-hover hover:text-fg",
							"transition-colors duration-100",
						)}
						aria-label={t("sidebar.expand")}
						title={t("sidebar.expand")}
					>
						<ChevronsRight size={12} strokeWidth={1.5} />
					</button>
			</div>
		);
	}

	/*
	 * 展开态: 设置入口 + Kbd 提示 + 折叠按钮
	 *
	 * 防换行处理:
	 * - 折叠/展开切换时, sidebar 宽度有 150ms 过渡, 中间帧宽度不足以容纳全部内容
	 * - flex-nowrap 强制单行布局; overflow-hidden 让超出部分被裁剪而不是换行
	 * - 各子项加 shrink-0, 防止 flex 父容器压缩时 button 内文字被压换行
	 * - 设置按钮的文字使用 truncate 兜底
	 */
	return (
		<div
			className={cn(
				"flex items-center flex-nowrap gap-1.5 px-3 py-2",
				"overflow-hidden",
				"border-t border-border",
				"text-[11px] text-fg-muted",
			)}
		>
			<button
					type="button"
					onClick={handleOpenSettings}
					className={cn(
						"inline-flex items-center gap-1.5 shrink-0",
						"whitespace-nowrap",
						"hover:text-fg transition-colors duration-100",
					)}
					title={t("sidebar.settingsShortcut")}
				>
					<Settings size={13} strokeWidth={1.5} className="shrink-0" />
					<span className="truncate">{t("sidebar.settings")}</span>
				</button>
			<div className="flex-1 min-w-0" />
			<Kbd className="shrink-0">Ctrl</Kbd>
			<Kbd className="shrink-0">,</Kbd>
			<button
				type="button"
				onClick={onToggleCollapsed}
				className={cn(
					"ml-1 inline-flex h-5 w-5 shrink-0 items-center justify-center",
					"rounded-xs text-fg-faint",
					"hover:bg-bg-hover hover:text-fg",
					"transition-colors duration-100",
				)}
				aria-label={t("sidebar.collapse")}
				title={t("sidebar.collapse")}
			>
				<ChevronsLeft size={12} strokeWidth={1.5} />
			</button>
		</div>
	);
};
