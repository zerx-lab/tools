import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

/**
 * Vitest 配置
 *
 * 设计要点:
 * - 使用 jsdom 环境, 支持组件渲染与 DOM API (clipboard / Blob 等)
 * - globals: true, 测试文件中可直接使用 describe/it/expect, 减少样板
 * - setupFiles 注入 @testing-library/jest-dom 扩展断言 + polyfill
 * - 与 vite.config.ts 解耦 (vite 主配置依赖 wails plugin, 测试环境无需)
 * - alias "@" → src, 与未来逐步迁移的 import 风格保持兼容
 *
 * 覆盖率策略:
 * - 默认仅运行 *.test.ts(x) 文件
 * - 覆盖率统计 src/lib/** 与 src/features/**, 排除测试与类型文件
 * - 使用 v8 provider, 无需额外 native 依赖
 */
export default defineConfig({
	plugins: [react()],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
	test: {
		globals: true,
		environment: "jsdom",
		setupFiles: ["./src/test/setup.ts"],
		include: ["src/**/*.{test,spec}.{ts,tsx}"],
		exclude: ["node_modules", "dist", "bindings", "build"],
		css: false,
		coverage: {
			provider: "v8",
			reporter: ["text", "html"],
			include: ["src/lib/**", "src/features/**"],
			exclude: [
				"**/*.test.{ts,tsx}",
				"**/*.spec.{ts,tsx}",
				"**/*.d.ts",
				"src/test/**",
			],
		},
	},
});
