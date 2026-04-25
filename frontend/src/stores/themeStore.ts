import { create } from "zustand";
import type { ThemeMode } from "../types";

/**
 * 主题状态管理 (Zustand)
 *
 * 设计要点:
 * - 通过 [data-theme="light|dark"] 属性切换 CSS 变量
 * - 使用 localStorage 持久化用户偏好 (key: "ztool.theme")
 * - 初始化时优先读取 localStorage, 否则跟随系统 prefers-color-scheme
 * - applyTheme 在 store 初始化阶段同步执行一次, 避免首屏闪烁 (FOUC)
 */

const STORAGE_KEY = "ztool.theme";

/**
 * 检测系统主题偏好
 */
const detectSystemTheme = (): ThemeMode => {
	if (typeof window === "undefined") return "dark";
	const prefersDark = window.matchMedia?.(
		"(prefers-color-scheme: dark)",
	).matches;
	return prefersDark ? "dark" : "light";
};

/**
 * 从 localStorage 读取已保存的主题, 失败则返回系统偏好
 */
const loadTheme = (): ThemeMode => {
	if (typeof window === "undefined") return "dark";
	try {
		const saved = window.localStorage.getItem(STORAGE_KEY);
		if (saved === "light" || saved === "dark") return saved;
	} catch (err) {
		console.warn("[theme] 读取 localStorage 失败:", err);
	}
	return detectSystemTheme();
};

/**
 * 持久化主题到 localStorage (失败时静默)
 */
const persistTheme = (theme: ThemeMode): void => {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(STORAGE_KEY, theme);
	} catch (err) {
		console.warn("[theme] 写入 localStorage 失败:", err);
	}
};

/**
 * 将主题应用到 document.documentElement
 *
 * 通过 data-theme 属性, 触发 CSS 变量切换 (见 src/styles/globals.css)
 */
const applyTheme = (theme: ThemeMode): void => {
	if (typeof document === "undefined") return;
	document.documentElement.setAttribute("data-theme", theme);
};

interface ThemeState {
	/** 当前主题 */
	theme: ThemeMode;

	/**
	 * 设置主题 (会自动持久化 + 应用到 DOM)
	 */
	setTheme: (theme: ThemeMode) => void;

	/**
	 * 切换 light / dark
	 */
	toggleTheme: () => void;
}

// 初始读取并立即应用 (在 React 渲染前完成, 避免 FOUC)
const initialTheme = loadTheme();
applyTheme(initialTheme);

export const useThemeStore = create<ThemeState>((set, get) => ({
	theme: initialTheme,

	setTheme: (theme) => {
		applyTheme(theme);
		persistTheme(theme);
		set({ theme });
	},

	toggleTheme: () => {
		const next: ThemeMode = get().theme === "dark" ? "light" : "dark";
		applyTheme(next);
		persistTheme(next);
		set({ theme: next });
	},
}));
