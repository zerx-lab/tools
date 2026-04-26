/**
 * text-unicode/lib.ts — 文本 ↔ Unicode 转义序列 互转核心逻辑
 *
 * 设计要点:
 * - 文本 → Unicode: 按 Unicode 码点逐个输出 (使用 for...of 迭代字符串,
 *   会把代理对自动合并为单个码点, 例如 emoji 输出一段 \u{XXXXX} 而非两段 \uXXXX)
 *   三种格式:
 *     "u":       BMP 内码点输出 \uXXXX, 超出 BMP 输出 \u{XXXXX}
 *     "hex":     0xXXXX 形式, 空格分隔 (大写)
 *     "decimal": 十进制码点, 空格分隔
 * - Unicode → 文本: 自动识别多种常见格式
 *     \uXXXX            (4 位 hex, BMP)
 *     \u{XXXXX}         (1-6 位 hex, 全 Unicode 范围)
 *     0xXXXX 或 0XXXXX  (任意位 hex 前缀)
 *   未匹配到任何转义序列的部分保持原样.
 * - 严格性: 解码遇到非法码点 (例如 \u{110000}) 不抛错, 保留原始文本片段;
 *   只在输入根本不是字符串时抛 TypeError.
 */

/* ═══════════════════════════════════════════════════════════════
   文本 → Unicode 序列
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字符串转成 Unicode 转义序列
 *
 * @param text   原始字符串
 * @param format 输出格式
 *   - "u":       \uXXXX (BMP) / \u{XXXXX} (超出 BMP), 字符之间无分隔符
 *   - "hex":     0xXXXX, 空格分隔
 *   - "decimal": 十进制码点, 空格分隔
 *
 * @example
 *   textToUnicode("中文", "u")        // "\\u4e2d\\u6587"
 *   textToUnicode("中文", "hex")      // "0x4E2D 0x6587"
 *   textToUnicode("中文", "decimal")  // "20013 25991"
 *   textToUnicode("😀", "u")          // "\\u{1f600}"
 */
export const textToUnicode = (
	text: string,
	format: "u" | "hex" | "decimal",
): string => {
	if (typeof text !== "string") {
		throw new TypeError("textToUnicode 输入必须是字符串");
	}
	if (text.length === 0) return "";

	// 用 for...of 遍历字符串, 会把代理对合并为完整码点
	const codePoints: number[] = [];
	for (const ch of text) {
		const cp = ch.codePointAt(0);
		if (cp !== undefined) codePoints.push(cp);
	}

	switch (format) {
		case "u":
			return codePoints.map(formatUEscape).join("");
		case "hex":
			return codePoints
				.map((cp) => "0x" + cp.toString(16).toUpperCase())
				.join(" ");
		case "decimal":
			return codePoints.map((cp) => cp.toString(10)).join(" ");
		default: {
			// 类型穷尽兜底, 防止以后扩展枚举时漏分支
			const exhaustive: never = format;
			throw new Error(`未知的格式: ${String(exhaustive)}`);
		}
	}
};

/* ═══════════════════════════════════════════════════════════════
   Unicode 序列 → 文本
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把含 Unicode 转义序列的字符串解码回原文
 *
 * 自动识别 (按以下顺序逐个匹配):
 * - `\u{XXXXX}` — 1-6 位 hex, 支持全 Unicode 范围
 * - `\uXXXX`    — 固定 4 位 hex, 仅 BMP
 * - `0xXXXX`    — 任意位数 hex (1-6 位), 大小写不敏感
 *
 * 行为:
 * - 未匹配到任何模式的字符原样保留
 * - 非法码点 (越界 / 代理区) 保持原始文本片段, 不抛错
 *
 * @example
 *   unicodeToText("\\u4e2d\\u6587")   // "中文"
 *   unicodeToText("\\u{1f600}")        // "😀"
 *   unicodeToText("0x4E2D 0x6587")    // "中文"
 *   unicodeToText("hi \\u4e2d!")       // "hi 中!"
 */
export const unicodeToText = (input: string): string => {
	if (typeof input !== "string") {
		throw new TypeError("unicodeToText 输入必须是字符串");
	}
	if (input.length === 0) return "";

	// 单正则同时匹配三类格式, 用 group 区分
	// group 1: \u{XXXXX} 中的 hex
	// group 2: \uXXXX 中的 hex
	// group 3: 0xXXXX 中的 hex
	const RE = /\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})|0[xX]([0-9a-fA-F]{1,6})/g;

	return input.replace(RE, (match, braced: string | undefined, plain: string | undefined, prefixed: string | undefined): string => {
		const hex = braced ?? plain ?? prefixed;
		if (hex === undefined) return match;
		const code = parseInt(hex, 16);
		const ch = codePointToChar(code);
		return ch ?? match;
	});
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把单个码点格式化为 \u 转义序列
 *
 * - BMP (≤ 0xFFFF) → `\uXXXX`, 4 位小写 hex
 * - 超出 BMP        → `\u{XXXXX}`, 1-6 位小写 hex
 *
 * 选择小写是与 ECMAScript 字符串字面量惯例一致 (例如 "中".charCodeAt(0).toString(16) → "4e2d").
 */
const formatUEscape = (cp: number): string => {
	if (cp <= 0xffff) {
		const hex = cp.toString(16);
		return "\\u" + "0".repeat(4 - hex.length) + hex;
	}
	return "\\u{" + cp.toString(16) + "}";
};

/**
 * 把 Unicode 码点安全地转换为字符
 *
 * - 非法 / 越界 (NaN / 负数 / > 0x10FFFF) 返回 null
 * - 代理区 (0xD800-0xDFFF) 视为非法, 返回 null
 *   (这些码点在合法 UTF-16 字符串中不能单独出现)
 *
 * 调用方拿到 null 时应保持原样输出, 不抛错.
 */
const codePointToChar = (code: number): string | null => {
	if (!Number.isFinite(code) || Number.isNaN(code)) return null;
	if (code < 0 || code > 0x10ffff) return null;
	if (code >= 0xd800 && code <= 0xdfff) return null;
	try {
		return String.fromCodePoint(code);
	} catch {
		return null;
	}
};
