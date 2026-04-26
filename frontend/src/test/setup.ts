import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

/**
 * 测试环境 setup
 *
 * 设计要点:
 * - 引入 @testing-library/jest-dom 扩展断言 (toBeInTheDocument 等)
 * - 每个测试后自动 cleanup, 避免组件实例泄漏
 * - 注入若干 jsdom 缺失的 Web API polyfill, 让纯逻辑工具与 UI 层
 *   无需在每个测试里手动 mock
 *
 * Polyfill 列表:
 * - navigator.clipboard.writeText: jsdom 默认无 clipboard, 工具栏复制按钮会用到
 * - matchMedia: jsdom 无, 主题/响应式 hooks 兜底
 * - crypto.randomUUID: 旧版 jsdom 缺失, UUID v4 工具兜底 (优先 globalThis.crypto)
 * - ResizeObserver / IntersectionObserver: 部分布局组件用到, 给空实现避免抛错
 */

/* ─── 0. Web Crypto subtle polyfill ─── */
// jsdom 默认仅提供 crypto.getRandomValues, 不提供 subtle.
// AES-GCM / PBKDF2 等子密码学操作需要从 node:crypto 注入 webcrypto.
// 必须在其它 polyfill 前执行, 因为后续 randomUUID 兜底也会读取 globalThis.crypto.
try {
	// 动态 import 避免在浏览器构建时报错 (实际仅 node 测试环境会执行).
	// tsconfig 没把 "node" 加入 types, 所以 node:crypto 没有类型声明,
	// 这里用 @ts-expect-error 显式忽略, 运行时 vitest 在 node 环境下可解析.
	// node:crypto 类型由 @types/node 提供, 这里仅在 node 测试环境实际执行
	const nodeCrypto = (await import("node:crypto")) as {
		webcrypto?: Crypto;
	};
	if (
		nodeCrypto.webcrypto &&
		(typeof globalThis.crypto === "undefined" ||
			!globalThis.crypto.subtle)
	) {
		Object.defineProperty(globalThis, "crypto", {
			value: nodeCrypto.webcrypto,
			configurable: true,
			writable: true,
		});
	}
} catch {
	// node:crypto 不可用 (例如非 Node 环境) — 忽略, 让后续 fallback 接手
}

/* ─── 1. clipboard ─── */
if (!navigator.clipboard) {
	Object.defineProperty(navigator, "clipboard", {
		value: {
			writeText: vi.fn().mockResolvedValue(undefined),
			readText: vi.fn().mockResolvedValue(""),
		},
		configurable: true,
		writable: true,
	});
}

/* ─── 2. matchMedia ─── */
if (typeof window !== "undefined" && !window.matchMedia) {
	Object.defineProperty(window, "matchMedia", {
		writable: true,
		value: vi.fn().mockImplementation((query: string) => ({
			matches: false,
			media: query,
			onchange: null,
			addListener: vi.fn(),
			removeListener: vi.fn(),
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			dispatchEvent: vi.fn(),
		})),
	});
}

/* ─── 3. crypto.randomUUID 兜底 ─── */
if (typeof globalThis.crypto === "undefined") {
	// 极简 fallback, 仅用于测试环境
	(globalThis as any).crypto = {
		getRandomValues<T extends ArrayBufferView | null>(buffer: T): T {
			if (buffer && "length" in buffer) {
				const view = buffer as unknown as Uint8Array;
				for (let i = 0; i < view.length; i++) {
					view[i] = Math.floor(Math.random() * 256);
				}
			}
			return buffer;
		},
	};
}
if (globalThis.crypto && typeof globalThis.crypto.randomUUID !== "function") {
	(globalThis.crypto as any).randomUUID = () => {
		const bytes = new Uint8Array(16);
		globalThis.crypto.getRandomValues(bytes);
		// RFC 4122 v4
		bytes[6] = (bytes[6] & 0x0f) | 0x40;
		bytes[8] = (bytes[8] & 0x3f) | 0x80;
		const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
		return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
			.slice(6, 8)
			.join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
	};
}

/* ─── 4. ResizeObserver / IntersectionObserver ─── */
class NoopObserver {
	observe() {}
	unobserve() {}
	disconnect() {}
	takeRecords() {
		return [] as unknown[];
	}
}
if (typeof globalThis.ResizeObserver === "undefined") {
	(globalThis as any).ResizeObserver = NoopObserver;
}
if (typeof globalThis.IntersectionObserver === "undefined") {
	(globalThis as any).IntersectionObserver = NoopObserver;
}

/* ─── 5. 每个测试后清理 DOM ─── */
afterEach(() => {
	cleanup();
});
