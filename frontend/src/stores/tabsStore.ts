import { create } from "zustand";
import type { Tab, ToolId } from "../types";
import { findMenuItem } from "../data/menu";

/**
 * Tab 状态管理 (Zustand)
 *
 * 设计要点:
 * - tab 与 ToolId 一一对应 (单实例): 重复打开同一工具时仅切换激活态
 * - "home" tab 不可关闭, 始终位于最左侧
 * - 关闭当前激活 tab 后, 自动切换到相邻 tab (优先右侧, 否则左侧)
 * - 侧边栏点击 → openTab(toolId), 顶部 tab 关闭 → closeTab(toolId)
 */

interface TabsState {
	/** 当前打开的所有 tab (有序) */
	tabs: Tab[];
	/** 当前激活 tab 的 toolId */
	activeId: ToolId;

	/**
	 * 打开一个 tab
	 * - 若已存在则仅切换激活
	 * - 若不存在则追加到末尾并激活
	 */
	openTab: (id: ToolId) => void;

	/**
	 * 关闭一个 tab (不可关闭项会被忽略)
	 * - 若关闭的是激活 tab, 自动选择相邻 tab
	 */
	closeTab: (id: ToolId) => void;

	/**
	 * 切换激活 tab (不会改变 tab 列表)
	 */
	setActive: (id: ToolId) => void;

	/**
	 * 关闭除指定 tab 外所有可关闭 tab (右键菜单等场景预留)
	 */
	closeOthers: (id: ToolId) => void;

	/**
	 * 关闭所有可关闭 tab (右键菜单等场景预留)
	 */
	closeAll: () => void;
}

/**
 * 构造一个 Tab 实例
 * - 标题取自 menu 配置
 * - 仅 home 不可关闭
 */
const createTab = (id: ToolId): Tab => {
	const item = findMenuItem(id);
	return {
		id,
		title: item?.name ?? String(id),
		closable: id !== "home",
	};
};

/**
 * 计算关闭 tab 后应该激活的 tab id
 * 优先右侧邻居, 否则左侧, 最后回退到 home
 */
const pickNextActive = (
	tabs: Tab[],
	closingId: ToolId,
	currentActive: ToolId,
): ToolId => {
	if (currentActive !== closingId) return currentActive;
	const idx = tabs.findIndex((t) => t.id === closingId);
	if (idx === -1) return "home";
	// 优先取右侧邻居, 否则左侧, 全部不存在则回退到 home
	// 使用可选链避免对 undefined 索引访问后再做条件判断
	return tabs[idx + 1]?.id ?? tabs[idx - 1]?.id ?? "home";
};

export const useTabsStore = create<TabsState>((set, get) => ({
	tabs: [createTab("home")],
	activeId: "home",

	openTab: (id) => {
		const { tabs } = get();
		const exists = tabs.some((t) => t.id === id);
		if (exists) {
			set({ activeId: id });
			return;
		}
		set({
			tabs: [...tabs, createTab(id)],
			activeId: id,
		});
	},

	closeTab: (id) => {
		const { tabs, activeId } = get();
		const target = tabs.find((t) => t.id === id);
		if (!target?.closable) return;

		const nextTabs = tabs.filter((t) => t.id !== id);
		const nextActive = pickNextActive(tabs, id, activeId);

		set({
			tabs: nextTabs,
			activeId: nextActive,
		});
	},

	setActive: (id) => {
		const { tabs } = get();
		if (!tabs.some((t) => t.id === id)) return;
		set({ activeId: id });
	},

	closeOthers: (id) => {
		const { tabs } = get();
		const nextTabs = tabs.filter((t) => t.id === id || !t.closable);
		set({
			tabs: nextTabs,
			activeId: id,
		});
	},

	closeAll: () => {
		const { tabs } = get();
		const nextTabs = tabs.filter((t) => !t.closable);
		set({
			tabs: nextTabs,
			activeId: "home",
		});
	},
}));
