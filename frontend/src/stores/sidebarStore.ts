import { create } from "zustand";

/**
 * Sidebar 状态管理 (Zustand)
 *
 * 设计要点:
 * - 同时管理两类用户偏好:
 *   1. width      — 侧边栏展开态宽度 (用户拖拽 ResizeHandle 后保存)
 *   2. collapsed  — 是否折叠 (折叠后侧边栏宽度固定为 COLLAPSED_WIDTH, 仅显示图标)
 * - 两个偏好都通过 localStorage 持久化, 跨会话保留
 *
 * 拖拽宽度策略 (重要变更):
 * - 移除了硬性的 MIN_WIDTH 限制, 仅保留一个非常宽松的安全下限 (避免 0 / 负值)
 * - 移除了硬性的 MAX_WIDTH 限制, 仅保留一个非常宽松的安全上限 (避免侵占整个窗口)
 * - 用户可以把侧边栏拖到任意窄, 视觉上立即收缩
 * - 拖拽结束时由组件层调用 commitWidth(finalWidth) 决策:
 *   - 若 finalWidth < AUTO_COLLAPSE_THRESHOLD → 自动折叠, 同时把 width 恢复为
 *     拖拽前的合理值 (避免下次展开时仍然是过窄的宽度)
 *   - 否则把 finalWidth 持久化为新的展开宽度
 *
 * 与 Sidebar 组件的协作:
 * - 拖拽过程中: setWidth(newWidth) 实时更新 (用于视觉反馈, 不持久化)
 * - 拖拽结束时: commitWidth(finalWidth) 决定折叠或保存
 * - 双击 ResizeHandle: resetWidth()
 * - 点击折叠按钮: toggleCollapsed()
 *
 * 性能注意:
 * - 拖拽过程中会高频调用 setWidth (mousemove, ~60fps)
 * - zustand 浅比较 + 单一订阅, Sidebar 重渲染开销可控
 * - 如果未来需要更极致的性能, 可改为 ref + transform 渲染, 仅在 mouseup 时同步到 store
 */

const STORAGE_KEY_WIDTH = "ztool.sidebar.width";
const STORAGE_KEY_COLLAPSED = "ztool.sidebar.collapsed";

/** 默认展开宽度 (与设计稿一致) */
export const DEFAULT_WIDTH = 212;

/** 折叠后宽度 (仅容纳图标 + padding) */
export const COLLAPSED_WIDTH = 48;

/**
 * 拖拽自动折叠阈值
 *
 * 当拖拽结束时, 若宽度低于此值, 自动切换到折叠态.
 * 取值约为 COLLAPSED_WIDTH 的 2.5 倍, 给用户一个明显的"将要折叠"视觉提示区间
 */
export const AUTO_COLLAPSE_THRESHOLD = 120;

/**
 * 安全宽度区间 — 仅作为最后一道防线, 防止极端值
 * 不再用作"用户体验"约束 (例如最小可读宽度), 那个角色由 AUTO_COLLAPSE_THRESHOLD 承担
 */
const SAFE_MIN = 32;
const SAFE_MAX = 720;

/**
 * 把任意数值钳制到安全区间
 */
const clampSafe = (w: number): number => {
	if (Number.isNaN(w)) return DEFAULT_WIDTH;
	return Math.max(SAFE_MIN, Math.min(SAFE_MAX, Math.round(w)));
};

/**
 * 从 localStorage 加载宽度, 失败回退到默认值
 */
const loadWidth = (): number => {
	if (typeof window === "undefined") return DEFAULT_WIDTH;
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY_WIDTH);
		if (!raw) return DEFAULT_WIDTH;
		const n = Number(raw);
		if (Number.isFinite(n)) {
			// 历史数据如果意外低于 AUTO_COLLAPSE_THRESHOLD, 启动时也修正回默认值
			// (用户上次手动设置的合法宽度都会被保存为 >= AUTO_COLLAPSE_THRESHOLD)
			if (n < AUTO_COLLAPSE_THRESHOLD) return DEFAULT_WIDTH;
			return clampSafe(n);
		}
	} catch (err) {
		console.warn("[sidebar] 读取 width 失败:", err);
	}
	return DEFAULT_WIDTH;
};

/**
 * 从 localStorage 加载折叠状态, 失败回退到 false
 */
const loadCollapsed = (): boolean => {
	if (typeof window === "undefined") return false;
	try {
		return window.localStorage.getItem(STORAGE_KEY_COLLAPSED) === "1";
	} catch (err) {
		console.warn("[sidebar] 读取 collapsed 失败:", err);
		return false;
	}
};

/**
 * 持久化数值到 localStorage (失败时静默)
 */
const persistWidth = (w: number): void => {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(STORAGE_KEY_WIDTH, String(w));
	} catch (err) {
		console.warn("[sidebar] 写入 width 失败:", err);
	}
};

/**
 * 持久化折叠状态到 localStorage (失败时静默)
 */
const persistCollapsed = (collapsed: boolean): void => {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(STORAGE_KEY_COLLAPSED, collapsed ? "1" : "0");
	} catch (err) {
		console.warn("[sidebar] 写入 collapsed 失败:", err);
	}
};

interface SidebarState {
	/** 当前宽度 (px) — 拖拽中可能临时低于 AUTO_COLLAPSE_THRESHOLD, 用于视觉反馈 */
	width: number;
	/** 是否处于折叠态 */
	collapsed: boolean;

	/**
	 * 设置宽度 (拖拽中实时调用)
	 *
	 * 仅做安全 clamp ([SAFE_MIN, SAFE_MAX]), 不做 UX 层面的最小宽度限制.
	 * 视觉跟随手感由此保证 — 鼠标拖到哪, 宽度就到哪.
	 *
	 * 注意: 此方法不持久化到 localStorage, 持久化由 commitWidth 完成.
	 *
	 * @param width  目标宽度 (px), 可以是浮点数, 内部会四舍五入
	 */
	setWidth: (width: number) => void;

	/**
	 * 提交宽度 (拖拽结束时调用)
	 *
	 * 决策逻辑:
	 * - 若 finalWidth < AUTO_COLLAPSE_THRESHOLD: 自动折叠, 同时把 width 恢复为
	 *   beforeDragWidth (拖拽前的合理值, 避免下次展开是过窄的状态)
	 * - 否则: 把 finalWidth 作为新的展开宽度持久化
	 *
	 * @param finalWidth        拖拽结束时的最终宽度
	 * @param beforeDragWidth   拖拽开始前的宽度快照 — 用于自动折叠时恢复 width 字段
	 */
	commitWidth: (finalWidth: number, beforeDragWidth: number) => void;

	/**
	 * 切换折叠状态
	 */
	toggleCollapsed: () => void;

	/**
	 * 显式设置折叠状态
	 */
	setCollapsed: (collapsed: boolean) => void;

	/**
	 * 重置宽度到默认值 (用于双击 ResizeHandle 等场景)
	 */
	resetWidth: () => void;
}

export const useSidebarStore = create<SidebarState>((set, get) => ({
	width: loadWidth(),
	collapsed: loadCollapsed(),

	setWidth: (width) => {
		const next = clampSafe(width);
		// 避免拖动过程中的无效更新引发不必要的渲染
		if (next === get().width) return;
		set({ width: next });
	},

	commitWidth: (finalWidth, beforeDragWidth) => {
		const safe = clampSafe(finalWidth);

		if (safe < AUTO_COLLAPSE_THRESHOLD) {
			// 自动折叠路径:
			// - 切换 collapsed = true
			// - width 恢复为 beforeDragWidth (经 clamp 与阈值检查), 避免下次展开过窄
			const restoreCandidate = clampSafe(beforeDragWidth);
			const restore =
				restoreCandidate < AUTO_COLLAPSE_THRESHOLD
					? DEFAULT_WIDTH
					: restoreCandidate;

			persistCollapsed(true);
			persistWidth(restore);
			set({ collapsed: true, width: restore });
			return;
		}

		// 正常落点: 持久化新的展开宽度
		// 同时确保 collapsed = false:
		// 场景: 用户从折叠态拖拽 ResizeHandle 展开 (拖到 >= AUTO_COLLAPSE_THRESHOLD),
		// 此时 store.collapsed 仍为 true. 若不在这里翻转, sidebar 会因为 collapsed=true
		// 在 isResizing 切回 false 后立刻视觉收起, 与用户预期不符.
		persistWidth(safe);
		if (get().collapsed) {
			persistCollapsed(false);
			set({ width: safe, collapsed: false });
		} else {
			set({ width: safe });
		}
	},

	toggleCollapsed: () => {
		const next = !get().collapsed;
		persistCollapsed(next);
		set({ collapsed: next });
	},

	setCollapsed: (collapsed) => {
		if (collapsed === get().collapsed) return;
		persistCollapsed(collapsed);
		set({ collapsed });
	},

	resetWidth: () => {
		persistWidth(DEFAULT_WIDTH);
		set({ width: DEFAULT_WIDTH });
	},
}));
