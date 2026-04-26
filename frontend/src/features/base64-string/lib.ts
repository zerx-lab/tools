/**
 * base64-string/lib.ts — Base64 字符串编/解码核心逻辑
 *
 * 设计要点:
 * - 复用 `js-base64` 库, 它原生支持 UTF-8 字符串与 url-safe 变体
 * - 提供 `urlSafe` 选项: true 时输出使用 `-` `_` 替代 `+` `/`, 并去除尾部 `=`
 * - 解码时自动识别 url-safe / 标准两种字符集, 自动补齐缺失 padding
 * - 校验函数仅做"形态合法"判断 (字符集 + 长度), 不保证解码后是有效 UTF-8
 *
 * 所有错误都以 Error 形式抛出, 由调用方 (页面组件) try/catch 后友好显示.
 */

import { Base64 } from "js-base64";

/* ═══════════════════════════════════════════════════════════════
   编码
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将任意 UTF-8 字符串编码为 Base64
 *
 * @param text    原始字符串 (允许多字节字符, 例如中文 / emoji)
 * @param urlSafe 是否输出 url-safe 变体 (默认 false)
 *                - false: 标准 Base64, 字符集 [A-Za-z0-9+/], 末尾用 `=` padding
 *                - true:  url-safe Base64, 字符集 [A-Za-z0-9-_], 不带 padding
 *
 * @example
 *   encodeBase64("中文")        // "5Lit5paH"
 *   encodeBase64("a?b", true)   // "YT9i"
 */
export const encodeBase64 = (text: string, urlSafe = false): string => {
	if (typeof text !== "string") {
		throw new TypeError("encodeBase64 输入必须是字符串");
	}
	if (text.length === 0) return "";
	// js-base64 的 encodeURI 会输出 url-safe 且去除 padding
	return urlSafe ? Base64.encodeURI(text) : Base64.encode(text);
};

/* ═══════════════════════════════════════════════════════════════
   解码
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将 Base64 字符串解码回 UTF-8 字符串
 *
 * 自动处理:
 * - url-safe 字符 (`-` → `+`, `_` → `/`)
 * - 缺失的尾部 padding (按 4 字节对齐补 `=`)
 * - 输入中夹杂的空白 (空格 / 换行) 会被剥离
 *
 * 输入完全不符合 Base64 字符集时抛错.
 *
 * @example
 *   decodeBase64("5Lit5paH")     // "中文"
 *   decodeBase64("YT9i")         // "a?b" (无 padding, url-safe)
 *   decodeBase64("YWJj\nZA==")   // "abcd" (含换行)
 */
export const decodeBase64 = (b64: string): string => {
	if (typeof b64 !== "string") {
		throw new TypeError("decodeBase64 输入必须是字符串");
	}
	const normalized = normalizeBase64(b64);
	if (normalized.length === 0) return "";

	// 形态校验, 不通过则直接抛错, 避免 js-base64 的"宽松解码"返回乱码
	if (!STD_B64_RE.test(normalized)) {
		throw new Error("非法 Base64 字符串: 含有非 Base64 字符");
	}
	if (normalized.length % 4 !== 0) {
		// 经过 normalize 已补 padding, 仍不对齐说明输入本身就长度异常
		throw new Error(
			`非法 Base64 字符串: 长度 ${normalized.length} 不是 4 的倍数`,
		);
	}

	try {
		return Base64.decode(normalized);
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		throw new Error(`Base64 解码失败: ${msg}`);
	}
};

/* ═══════════════════════════════════════════════════════════════
   校验
   ═══════════════════════════════════════════════════════════════ */

/**
 * 判断字符串是否"看起来像"合法 Base64
 *
 * 仅做形态判断 (字符集 + 4 字节对齐), 不做完整解码尝试,
 * 适合在用户输入实时变化时做轻量校验.
 *
 * 空字符串视为合法 (与 encode/decode 行为一致).
 *
 * @example
 *   isValidBase64("YWJj")     // true
 *   isValidBase64("YWJj==")   // true
 *   isValidBase64("YT9i")     // true (url-safe, 无 padding)
 *   isValidBase64("a?b")      // false (含非法字符)
 */
export const isValidBase64 = (input: string): boolean => {
	if (typeof input !== "string") return false;
	const normalized = normalizeBase64(input);
	if (normalized.length === 0) return true;
	if (normalized.length % 4 !== 0) return false;
	return STD_B64_RE.test(normalized);
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/** 标准 Base64 字符集 (含 padding) — 整体匹配, 用于校验 */
const STD_B64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

/**
 * 标准化 Base64 字符串
 *
 * 处理流程:
 * 1. 剥离所有 ASCII 空白字符 (空格 / 制表 / 换行 / 回车)
 * 2. url-safe 字符替换为标准字符 (`-` → `+`, `_` → `/`)
 * 3. 长度不足 4 倍数时补 `=` padding
 *
 * 不在此处校验字符集, 由调用方再走一次正则.
 */
const normalizeBase64 = (input: string): string => {
	let s = input.replace(/\s+/g, "");
	s = s.replace(/-/g, "+").replace(/_/g, "/");
	const remainder = s.length % 4;
	if (remainder === 2) s += "==";
	else if (remainder === 3) s += "=";
	else if (remainder === 1) {
		// 长度 mod 4 === 1 在 Base64 中无意义, 保持原样让后续校验失败
		// (不主动补 padding 以免给出假阳性的 "合法" 判断)
	}
	return s;
};
