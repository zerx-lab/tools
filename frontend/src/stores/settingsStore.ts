import { create } from "zustand";
import { useThemeStore } from "./themeStore";
import type { ThemeMode } from "../types";

/**
 * 用户主题偏好
 *
 * - "light"  : 强制浅色
 * - "dark"   : 强制深色
 * - "system" : 跟随系统 prefers-color-scheme (每次解析时读一次, 不动态监听)
 */
export type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "ztool.settings.v1";

/* ═══════════════════════════════════════════════════════════════
   持久化数据结构
   ═══════════════════════════════════════════════════════════════ */

interface PersistedSettings {
	themePreference: ThemePreference;
}

/* ═══════════════════════════════════════════════════════════════
   辅助函数
   ═══════════════════════════════════════════════════════════════ */

/**
 * 读取系统当前颜色主题偏好
 */
const detectSystemTheme = (): ThemeMode => {
	if (typeof window === "undefined") return "dark";
	return window.matchMedia?.("(prefers-color-scheme: dark)").matches
		? "dark"
		: "light";
};

/**
 * 将 ThemePreference 解析为实际的 ThemeMode
 * - "system" → 读一次 prefers-color-scheme 返回 light/dark
 */
export const resolveTheme = (pref: ThemePreference): ThemeMode => {
	if (pref === "system") return detectSystemTheme();
	return pref;
};

/**
 * 从 localStorage 加载设置, 失败则返回默认值
 */
const loadSettings = (): PersistedSettings => {
	if (typeof window === "undefined") return { themePreference: "system" };
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (raw) {
			const data = JSON.parse(raw) as Partial<PersistedSettings>;
			const pref = data.themePreference;
			if (pref === "light" || pref === "dark" || pref === "system") {
				return { themePreference: pref };
			}
		}
	} catch {
		// ignore parse errors
	}
	return { themePreference: "system" };
};

/**
 * 将设置持久化到 localStorage (失败时静默)
 */
const persistSettings = (data: PersistedSettings): void => {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	} catch {
		// ignore write errors
	}
};

/* ═══════════════════════════════════════════════════════════════
   Store 定义
   ═══════════════════════════════════════════════════════════════ */

interface SettingsState {
	/** 用户的主题偏好 (light / dark / system) */
	themePreference: ThemePreference;

	/**
	 * 设置主题偏好
	 *
	 * 副作用:
	 * 1. 解析 preference → 实际 ThemeMode
	 * 2. 调用 themeStore.setTheme 立即应用到 DOM
	 * 3. 持久化到 localStorage
	 */
	setThemePreference: (pref: ThemePreference) => void;
}

const initial = loadSettings();

export const useSettingsStore = create<SettingsState>((set) => ({
	themePreference: initial.themePreference,

	setThemePreference: (pref) => {
		const theme = resolveTheme(pref);
		useThemeStore.getState().setTheme(theme);
		persistSettings({ themePreference: pref });
		set({ themePreference: pref });
	},
}));

/* ═══════════════════════════════════════════════════════════════
   模块初始化 — 按 settingsStore 的 themePreference 应用主题
   ═══════════════════════════════════════════════════════════════ */

/**
 * 在模块加载时同步应用 settingsStore 的 themePreference.
 *
 * 执行时机分析:
 * - themeStore 的模块初始化 (applyTheme) 发生在 themeStore.ts 首次被 import 时
 * - 本模块 import 了 themeStore, 因此 themeStore 一定先于本模块初始化
 * - 本段代码接着执行, 用 settingsStore 的 preference 覆盖 themeStore 的初始设置
 *
 * 这确保了"system"偏好在应用启动时能正确解析系统主题,
 * 而不是仅仅依赖 themeStore 上次存入的 light/dark 值.
 *
 * 注意: 本模块必须被主入口 (main.tsx / App.tsx) 早期 import 才能生效.
 * 如果仅在 Settings 页面懒加载时 import, 则启动时不会覆盖.
 */
if (typeof window !== "undefined") {
	const theme = resolveTheme(initial.themePreference);
	useThemeStore.getState().setTheme(theme);
}
