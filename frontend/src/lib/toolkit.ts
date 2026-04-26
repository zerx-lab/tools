/**
 * toolkit.ts — 工具页面共享的小工具函数集合
 *
 * 设计目标:
 * - 集中实现各 feature 工具频繁使用的零散小逻辑 (复制/字节数/行数/截断…)
 * - 让 feature lib 文件保持"业务纯逻辑"的聚焦, 不被通用 helper 污染
 * - 所有函数都是 pure (无副作用) 或仅依赖 navigator/Blob 等 Web 标准 API,
 *   方便单独写测试用例
 *
 * 注意: 复制相关函数是 best-effort, 在 jsdom / 不支持 Clipboard API 的环境
 * 会回退到 document.execCommand("copy") 兜底, 失败时静默返回 false
 */

/* ═══════════════════════════════════════════════════════════════
   1. 字节 / 行数 统计
   ═══════════════════════════════════════════════════════════════ */

/**
 * 统计字符串的 UTF-8 字节数
 *
 * - 使用 TextEncoder (现代浏览器与 jsdom 均原生支持)
 * - 不支持 TextEncoder 时回退到 Blob (Wails Webview 无此问题)
 *
 * @example
 *   byteLength("a")     // 1
 *   byteLength("中")    // 3
 *   byteLength("😀")    // 4
 */
export const byteLength = (input: string): number => {
	if (typeof input !== "string") return 0;
	if (input.length === 0) return 0;
	if (typeof TextEncoder !== "undefined") {
		return new TextEncoder().encode(input).length;
	}
	if (typeof Blob !== "undefined") {
		return new Blob([input]).size;
	}
	// 极端兜底 (理论上不会触发) — 按 UTF-16 code units 估算
	return input.length;
};

/**
 * 统计字符串行数
 *
 * 行数定义:
 * - 空字符串 → 0
 * - 非空字符串 → \n 数量 + 1 (无论是否以 \n 结尾)
 *
 * 这与"光标可停留的行数"一致, 与 wc -l 略有差异 (wc -l 统计换行符数量)
 *
 * @example
 *   lineCount("")        // 0
 *   lineCount("a")       // 1
 *   lineCount("a\nb")    // 2
 *   lineCount("a\nb\n")  // 3 (最后一空行)
 */
export const lineCount = (input: string): number => {
	if (typeof input !== "string" || input.length === 0) return 0;
	let n = 1;
	for (let i = 0; i < input.length; i++) {
		if (input.charCodeAt(i) === 10 /* \n */) n++;
	}
	return n;
};

/**
 * 同时返回字节数与行数 (常用于面板右侧的 "32 B · 4 行")
 */
export const measure = (
	input: string,
): { bytes: number; lines: number } => ({
	bytes: byteLength(input),
	lines: lineCount(input),
});

/**
 * 统计 Unicode 码点数 (与 String.length 不同, 会把代理对算作 1 个)
 *
 * @example
 *   codePointLength("a")   // 1
 *   codePointLength("😀")  // 1 (而 "😀".length === 2)
 */
export const codePointLength = (input: string): number => {
	if (typeof input !== "string") return 0;
	let count = 0;
	for (const _ of input) {
		void _;
		count++;
	}
	return count;
};

/**
 * 友好显示字节数 (1024 进制)
 *
 * @example
 *   formatBytes(0)         // "0 B"
 *   formatBytes(1023)      // "1023 B"
 *   formatBytes(1024)      // "1.0 KB"
 *   formatBytes(1536000)   // "1.5 MB"
 */
export const formatBytes = (n: number, fractionDigits = 1): string => {
	if (!Number.isFinite(n) || n < 0) return "—";
	if (n < 1024) return `${n} B`;
	const units = ["KB", "MB", "GB", "TB", "PB"];
	let i = -1;
	let v = n;
	do {
		v /= 1024;
		i++;
	} while (v >= 1024 && i < units.length - 1);
	return `${v.toFixed(fractionDigits)} ${units[i]}`;
};

/* ═══════════════════════════════════════════════════════════════
   2. 截断 / 省略
   ═══════════════════════════════════════════════════════════════ */

/**
 * 智能截断字符串
 *
 * - 超过 maxLen 时尾部追加 ellipsis
 * - 不会在代理对中间切断 (会再额外退一格)
 *
 * @example
 *   truncate("hello world", 5)     // "hell…"
 *   truncate("abc", 10)            // "abc"
 */
export const truncate = (
	input: string,
	maxLen: number,
	ellipsis = "…",
): string => {
	if (typeof input !== "string") return "";
	if (maxLen <= 0) return ellipsis;
	if (input.length <= maxLen) return input;
	const slice = input.slice(0, maxLen - ellipsis.length);
	// 避免代理对被切断 (高代理后接低代理)
	const lastChar = slice.charCodeAt(slice.length - 1);
	if (lastChar >= 0xd800 && lastChar <= 0xdbff) {
		return slice.slice(0, -1) + ellipsis;
	}
	return slice + ellipsis;
};

/* ═══════════════════════════════════════════════════════════════
   3. 复制到剪贴板
   ═══════════════════════════════════════════════════════════════ */

/**
 * 复制文本到剪贴板, 返回是否成功
 *
 * 优先级:
 * 1. navigator.clipboard.writeText  (现代浏览器 + Wails Webview)
 * 2. document.execCommand("copy")  (旧浏览器兜底)
 * 3. 静默返回 false
 *
 * 不抛异常, 由调用方根据返回值决定 toast / 内联提示
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
	if (typeof text !== "string") return false;
	// 1) Async Clipboard API
	try {
		if (
			typeof navigator !== "undefined" &&
			navigator.clipboard &&
			typeof navigator.clipboard.writeText === "function"
		) {
			await navigator.clipboard.writeText(text);
			return true;
		}
	} catch {
		/* 继续走 fallback */
	}
	// 2) execCommand 兜底 (jsdom 也走这里)
	try {
		if (typeof document === "undefined") return false;
		const ta = document.createElement("textarea");
		ta.value = text;
		ta.setAttribute("readonly", "");
		ta.style.position = "fixed";
		ta.style.top = "-1000px";
		ta.style.left = "0";
		document.body.appendChild(ta);
		ta.select();
		ta.setSelectionRange(0, text.length);
		const ok = document.execCommand?.("copy") ?? false;
		document.body.removeChild(ta);
		return Boolean(ok);
	} catch {
		return false;
	}
};

/* ═══════════════════════════════════════════════════════════════
   4. 文件下载 (浏览器 / Webview)
   ═══════════════════════════════════════════════════════════════ */

/**
 * 触发下载文本内容为本地文件
 *
 * 桌面 Wails Webview 中也可用 (Webview 会按系统下载策略处理)
 * 失败 / 不支持时返回 false
 *
 * @param filename 期望文件名 (会被浏览器规范化)
 * @param content  文件内容
 * @param mime     默认 text/plain;charset=utf-8
 */
export const downloadText = (
	filename: string,
	content: string,
	mime = "text/plain;charset=utf-8",
): boolean => {
	try {
		if (typeof Blob === "undefined" || typeof URL === "undefined") return false;
		const blob = new Blob([content], { type: mime });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		// 释放对象 URL (允许微小延迟以保证下载发起)
		setTimeout(() => URL.revokeObjectURL(url), 0);
		return true;
	} catch {
		return false;
	}
};

/* ═══════════════════════════════════════════════════════════════
   5. 安全 JSON 解析
   ═══════════════════════════════════════════════════════════════ */

/**
 * 安全的 JSON.parse, 永不抛错
 *
 * @example
 *   tryParseJson("{}")     // { ok: true, value: {} }
 *   tryParseJson("xxx")    // { ok: false, error: "Unexpected token …" }
 */
export type TryResult<T> =
	| { ok: true; value: T }
	| { ok: false; error: string };

export const tryParseJson = <T = unknown>(input: string): TryResult<T> => {
	try {
		const v = JSON.parse(input) as T;
		return { ok: true, value: v };
	} catch (err) {
		return { ok: false, error: err instanceof Error ? err.message : String(err) };
	}
};

/* ═══════════════════════════════════════════════════════════════
   6. ArrayBuffer / Hex 互转 (供 hash / encryption 等使用)
   ═══════════════════════════════════════════════════════════════ */

const HEX_CHARS = "0123456789abcdef";

/**
 * Uint8Array → 小写 hex 字符串
 */
export const bytesToHex = (bytes: Uint8Array | ArrayBuffer): string => {
	const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
	let out = "";
	for (let i = 0; i < u8.length; i++) {
		const b = u8[i];
		out += HEX_CHARS[(b >> 4) & 0x0f] + HEX_CHARS[b & 0x0f];
	}
	return out;
};

/**
 * hex 字符串 → Uint8Array
 *
 * - 自动剥离前后空白与 `0x` 前缀
 * - 长度为奇数时抛错
 * - 含非 hex 字符时抛错
 */
export const hexToBytes = (hex: string): Uint8Array => {
	if (typeof hex !== "string") {
		throw new TypeError("hexToBytes 输入必须是字符串");
	}
	let s = hex.trim();
	if (s.startsWith("0x") || s.startsWith("0X")) s = s.slice(2);
	s = s.replace(/\s+/g, "");
	if (s.length === 0) return new Uint8Array(0);
	if (s.length % 2 !== 0) {
		throw new Error(`hex 字符串长度必须为偶数 (got ${s.length})`);
	}
	const out = new Uint8Array(s.length / 2);
	for (let i = 0; i < out.length; i++) {
		const hi = parseInt(s[i * 2], 16);
		const lo = parseInt(s[i * 2 + 1], 16);
		if (Number.isNaN(hi) || Number.isNaN(lo)) {
			throw new Error(`非法 hex 字符: "${s.slice(i * 2, i * 2 + 2)}"`);
		}
		out[i] = (hi << 4) | lo;
	}
	return out;
};

/**
 * UTF-8 字符串 → Uint8Array
 */
export const textToBytes = (text: string): Uint8Array => {
	if (typeof TextEncoder !== "undefined") {
		return new TextEncoder().encode(text);
	}
	// 极端兜底
	const out = new Uint8Array(text.length);
	for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;
	return out;
};

/**
 * Uint8Array (UTF-8) → 字符串
 */
export const bytesToText = (bytes: Uint8Array | ArrayBuffer): string => {
	const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
	if (typeof TextDecoder !== "undefined") {
		return new TextDecoder("utf-8").decode(u8);
	}
	let out = "";
	for (let i = 0; i < u8.length; i++) out += String.fromCharCode(u8[i]);
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   7. 杂项
   ═══════════════════════════════════════════════════════════════ */

/**
 * clamp 数值到 [min, max]
 */
export const clamp = (n: number, min: number, max: number): number => {
	if (Number.isNaN(n)) return min;
	if (n < min) return min;
	if (n > max) return max;
	return n;
};

/**
 * 防抖 (返回一个新函数)
 *
 * 仅在最后一次调用 ms 毫秒后执行, 期间多次调用会重置定时
 */
export const debounce = <Args extends unknown[]>(
	fn: (...args: Args) => void,
	ms: number,
): ((...args: Args) => void) => {
	let timer: ReturnType<typeof setTimeout> | null = null;
	return (...args: Args) => {
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => fn(...args), ms);
	};
};

/**
 * 区分大小写的字符串包含 (大小写不敏感版本)
 */
export const includesCi = (haystack: string, needle: string): boolean => {
	if (!needle) return true;
	return haystack.toLowerCase().includes(needle.toLowerCase());
};

/**
 * 安全 setInterval — 返回一个 stop 函数
 *
 * 用于实时刷新数据的 hook 内, 避免组件 unmount 时遗留 timer
 */
export const interval = (fn: () => void, ms: number): (() => void) => {
	const id = setInterval(fn, ms);
	return () => clearInterval(id);
};

/**
 * 重试若干次直到 fn 不抛错
 *
 * 主要用于异步任务 (例如 worker 加载) 的容错, 暂未在 UI 中频繁使用
 */
export const retry = async <T>(
	fn: () => Promise<T>,
	times = 3,
	delayMs = 50,
): Promise<T> => {
	let lastErr: unknown;
	for (let i = 0; i < times; i++) {
		try {
			return await fn();
		} catch (err) {
			lastErr = err;
			if (i < times - 1 && delayMs > 0) {
				await new Promise((r) => setTimeout(r, delayMs));
			}
		}
	}
	throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
};
