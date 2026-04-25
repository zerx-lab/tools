import { Suspense, lazy, useMemo } from "react";
import { TitleBar } from "./TitleBar";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";
import { StatusBar } from "./StatusBar";
import { useTabsStore } from "../../stores/tabsStore";
import { findMenuItem } from "../../data/menu";
import type { ToolId } from "../../types";
import { cn } from "../../lib/cn";

/**
 * AppShell — 应用主壳层
 *
 * 设计要点:
 * - 整体使用纵向 Flex 布局, 自上而下:
 *   1. TitleBar      (h: 36px, 自定义 titlebar, 可拖拽窗口)
 *   2. Body          (flex-1, 横向布局: Sidebar + 主区)
 *      - Sidebar     (212px, 工具菜单, 始终可见)
 *      - Main column (flex-1, 纵向: TabBar + Content)
 *          - TabBar  (h: 34px, 顶部多 tab)
 *          - Content (flex-1, 渲染当前激活 tab 对应的页面)
 *   3. StatusBar     (h: 22px, 底部状态栏)
 *
 * - 通过 zustand 管理 tab 状态:
 *   - 侧边栏点击 → openTab(toolId)
 *   - tab 关闭   → closeTab(toolId)
 *   - tab 切换   → setActive(toolId)
 *
 * - 业务页面使用 React.lazy 按需加载, 减少首屏 bundle
 *   (即使页面较小, 保持懒加载模式便于后续扩展)
 *
 * - Content 区使用 keep-mount 策略:
 *   所有已打开 tab 对应的页面会同时挂载 (display 切换可见性),
 *   切换 tab 不会触发卸载 → 重新渲染, 保留页面内部状态 (滚动位置/输入内容等)
 *   这是 IDE 风格 tab 体验的核心约定
 */

/* ═══════════════════════════════════════════════════════════════
   懒加载业务页面
   ═══════════════════════════════════════════════════════════════ */

const HomePage = lazy(() =>
	import("../../features/home/HomePage").then((m) => ({ default: m.HomePage })),
);

const JsonFormatter = lazy(() =>
	import("../../features/json/JsonFormatter").then((m) => ({
		default: m.JsonFormatter,
	})),
);

const ProcessExplorer = lazy(() =>
	import("../../features/process/ProcessExplorer").then((m) => ({
		default: m.ProcessExplorer,
	})),
);

const PortViewer = lazy(() =>
	import("../../features/ports/PortViewer").then((m) => ({
		default: m.PortViewer,
	})),
);

/* ═══════════════════════════════════════════════════════════════
   工具 → 页面映射
   ═══════════════════════════════════════════════════════════════ */

const PAGE_MAP: Record<ToolId, React.ComponentType> = {
	home: HomePage,
	json: JsonFormatter,
	process: ProcessExplorer,
	ports: PortViewer,
};

/* ═══════════════════════════════════════════════════════════════
   AppShell
   ═══════════════════════════════════════════════════════════════ */

export const AppShell = () => {
	const tabs = useTabsStore((s) => s.tabs);
	const activeId = useTabsStore((s) => s.activeId);
	const openTab = useTabsStore((s) => s.openTab);
	const closeTab = useTabsStore((s) => s.closeTab);
	const setActive = useTabsStore((s) => s.setActive);

	// 当前激活工具的元信息 (用于 titlebar 子标题)
	const activeItem = useMemo(() => findMenuItem(activeId), [activeId]);

	return (
		<div
			className={cn(
				"flex h-screen w-screen flex-col overflow-hidden",
				"bg-bg-app text-fg",
			)}
		>
			{/* ─── 1. 自定义 TitleBar ─── */}
			<TitleBar title="ztool" subtitle={activeItem?.name} />

			{/*
			 * ─── 2. Body: Sidebar 全高 + 主区 (TabBar + Content + StatusBar) ───
			 *
			 * 布局调整说明:
			 * - Sidebar 直接作为 Body 横向 flex 的子项, 自然占满 Body 全高
			 *   (从 TitleBar 下方一直延伸到窗口底部), 不再被 StatusBar 截断
			 * - StatusBar 从最外层 (全宽) 移入主内容列, 仅占据右侧主区宽度
			 *   视觉上 Sidebar 与 StatusBar 形成 L 形分割, 更接近 IDE / Linear 风格
			 */}
			<div className="flex flex-1 min-h-0 min-w-0">
				{/* 侧边栏 — 占满 Body 全高 */}
				<Sidebar activeId={activeId} onSelect={openTab} />

				{/* 主区: TabBar + Content + StatusBar (纵向) */}
				<main className="flex flex-1 min-h-0 min-w-0 flex-col">
					{/* 顶部 Tab 栏 */}
					<TabBar
						tabs={tabs}
						activeId={activeId}
						onSelect={setActive}
						onClose={closeTab}
					/>

					{/* Content 区 — keep-mount, 通过 hidden 切换可见性 */}
					<div className="relative flex flex-1 min-h-0 min-w-0">
						<Suspense fallback={<ContentFallback />}>
							{tabs.map((tab) => {
								const Page = PAGE_MAP[tab.id];
								const visible = tab.id === activeId;
								return (
									<div
										key={tab.id}
										className={cn(
											"absolute inset-0 flex min-h-0 min-w-0 flex-col",
											visible ? "visible" : "invisible pointer-events-none",
										)}
										aria-hidden={!visible}
										role="tabpanel"
									>
										{Page ? <Page /> : <UnknownTool id={tab.id} />}
									</div>
								);
							})}
						</Suspense>
					</div>

					{/* 底部状态栏 — 仅在主内容列内, 不跨越 Sidebar */}
					<StatusBar activeId={activeId} />
				</main>
			</div>
		</div>
	);
};

AppShell.displayName = "AppShell";

/* ═══════════════════════════════════════════════════════════════
   Suspense fallback — 加载占位
   ═══════════════════════════════════════════════════════════════ */

const ContentFallback = () => {
	return (
		<div
			className={cn(
				"flex flex-1 items-center justify-center",
				"bg-bg-app text-fg-subtle",
				"text-[12px]",
			)}
		>
			<div className="flex items-center gap-2">
				<span
					className={cn(
						"inline-block size-2 animate-pulse rounded-full bg-accent",
					)}
					aria-hidden="true"
				/>
				<span>加载中…</span>
			</div>
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   未知工具 fallback — 防御性 UI
   ═══════════════════════════════════════════════════════════════ */

const UnknownTool = ({ id }: { id: ToolId }) => {
	return (
		<div
			className={cn(
				"flex flex-1 flex-col items-center justify-center gap-2",
				"bg-bg-app text-fg-muted",
				"text-[12px]",
			)}
		>
			<span className="font-mono text-fg-subtle">[{id}]</span>
			<span>未知工具, 请检查路由配置</span>
		</div>
	);
};
