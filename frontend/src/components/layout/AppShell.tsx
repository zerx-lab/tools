import { Suspense, useMemo } from "react";
import { TitleBar } from "./TitleBar";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";
import { StatusBar } from "./StatusBar";
import { useTabsStore } from "../../stores/tabsStore";
import {
	findMenuItem,
	findToolComponent,
} from "../../data/toolRegistry";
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
 *      - Main column (flex-1, 纵向: TabBar + Content + StatusBar)
 *          - TabBar  (h: 34px, 顶部多 tab)
 *          - Content (flex-1, 渲染当前激活 tab 对应的页面)
 *          - StatusBar (h: 22px, 底部状态栏)
 *
 * 路由变更说明 (重要):
 * - 历史版本中, 工具 id → 页面组件的映射写在本文件 PAGE_MAP 常量里,
 *   每新增一个工具都要修改这里
 * - 现在改为通过 toolRegistry.findToolComponent(id) 动态查找,
 *   新工具只需在 toolRegistry.ts 中 register, AppShell 完全无需改动
 * - 找不到组件时渲染 UnknownTool 兜底, 防御性 UI
 *
 * Content 区使用 keep-mount 策略:
 * - 所有已打开 tab 对应的页面会同时挂载 (display 切换可见性),
 *   切换 tab 不会触发卸载 → 重新渲染, 保留页面内部状态 (滚动位置/输入内容等)
 * - 这是 IDE 风格 tab 体验的核心约定
 *
 * 性能取舍:
 * - 工具组件全部 lazy() 懒加载, 首次激活时才会下载对应 chunk
 * - keep-mount 意味着内存占用与已打开 tab 数线性相关, 但用户主动 close
 *   即可释放, 符合 IDE 用户预期
 */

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
			<TitleBar title="ZTools" subtitle={activeItem?.name} />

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
								const Page = findToolComponent(tab.id);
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
			<span>未知工具, 请检查 toolRegistry 注册</span>
		</div>
	);
};
