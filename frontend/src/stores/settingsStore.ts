import { create } from "zustand";
import { useThemeStore } from "./themeStore";
import type { ThemeMode } from "../types";
import i18n, { type Language } from "../i18n";

/**
 * 用户主题偏好
 *
 * - "light"  : 强制浅色
 * - "dark"   : 强制深色
 * - "system" : 跟随系统 prefers-color-scheme (每次解析时读一次, 不动态监听)
 */
export type ThemePreference = "light" | "dark" | "system";

/**
 * 界面语言偏好
 *
 * - "zh" : 简体中文
 * - "en" : English
 */
export type { Language };

const STORAGE_KEY = "ztool.settings.v1";

/* ═══════════════════════════════════════════════════════════════
   持久化数据结构
   ═══════════════════════════════════════════════════════════════ */

interface PersistedSettings {
	themePreference: ThemePreference;
	language: Language;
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
	if (typeof window === "undefined") return { themePreference: "system", language: "zh" };
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (raw) {
			const data = JSON.parse(raw) as Partial<PersistedSettings>;
			const pref = data.themePreference;
			const lang = data.language;
			return {
				themePreference:
					pref === "light" || pref === "dark" || pref === "system"
						? pref
						: "system",
				language: lang === "zh" || lang === "en" ? lang : "zh",
			};
		}
	} catch {
		// ignore parse errors
	}
	return { themePreference: "system", language: "zh" };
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

	/** 界面语言偏好 (zh / en) */
	language: Language;

	/**
	 * 设置界面语言
	 *
	 * 副作用:
	 * 1. 调用 i18n.changeLanguage 立即切换语言
	 * 2. 持久化到 localStorage
	 */
	setLanguage: (lang: Language) => void;
}

const initial = loadSettings();

export const useSettingsStore = create<SettingsState>((set, get) => ({
	themePreference: initial.themePreference,

	setThemePreference: (pref) => {
		const theme = resolveTheme(pref);
		useThemeStore.getState().setTheme(theme);
		persistSettings({ themePreference: pref, language: get().language });
		set({ themePreference: pref });
	},

	language: initial.language,

	setLanguage: (lang) => {
		i18n.changeLanguage(lang);
		persistSettings({ themePreference: get().themePreference, language: lang });
		set({ language: lang });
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
	// 同步应用存储的语言偏好 (i18n 初始化时已从 localStorage 读取, 此处再次同步确保一致)
	i18n.changeLanguage(initial.language);
}
