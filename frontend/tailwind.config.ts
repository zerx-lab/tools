import type { Config } from "tailwindcss";

/**
 * Tailwind 配置
 * 颜色统一通过 CSS 变量注入 (见 src/styles/globals.css), 支持 light/dark 主题切换
 * 字体: Inter (sans), JetBrains Mono (mono)
 */
const config: Config = {
	content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
	darkMode: ["class", '[data-theme="dark"]'],
	theme: {
		extend: {
			fontFamily: {
				sans: [
					"Inter",
					"-apple-system",
					"BlinkMacSystemFont",
					"Segoe UI",
					"Roboto",
					"sans-serif",
				],
				mono: [
					"JetBrains Mono",
					"ui-monospace",
					"SF Mono",
					"Menlo",
					"Consolas",
					"monospace",
				],
			},
			colors: {
				// 应用层级背景
				"bg-app": "var(--bg-app)",
				"bg-surface": "var(--bg-surface)",
				"bg-raised": "var(--bg-raised)",
				"bg-hover": "var(--bg-hover)",
				"bg-active": "var(--bg-active)",
				"bg-input": "var(--bg-input)",
				"bg-code": "var(--bg-code)",

				// 前景色
				fg: "var(--fg)",
				"fg-muted": "var(--fg-muted)",
				"fg-subtle": "var(--fg-subtle)",
				"fg-faint": "var(--fg-faint)",

				// 边框
				border: "var(--border)",
				"border-soft": "var(--border-soft)",
				"border-strong": "var(--border-strong)",

				// 主色 (单一 accent)
				accent: "var(--accent)",
				"accent-fg": "var(--accent-fg)",
				"accent-soft": "var(--accent-soft)",
				"accent-line": "var(--accent-line)",

				// 状态色
				ok: "var(--ok)",
				warn: "var(--warn)",
				err: "var(--err)",
			},
			borderRadius: {
				xs: "3px",
				sm: "4px",
				md: "6px",
				lg: "10px",
			},
			spacing: {
				"1.5": "6px",
				"2.5": "10px",
				"3.5": "14px",
			},
			fontSize: {
				"2xs": ["10px", "1.4"],
				xs: ["11px", "1.45"],
				sm: ["12px", "1.45"],
				base: ["13px", "1.45"],
			},
			boxShadow: {
				sm: "0 1px 2px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.04)",
				md: "var(--shadow-md)",
			},
			letterSpacing: {
				tightish: "-0.005em",
				snug: "-0.01em",
				crisp: "-0.02em",
			},
			transitionTimingFunction: {
				"out-quad": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
			},
		},
	},
	plugins: [],
};

export default config;
