/**
 * text-binary/lib.ts — 文本 ↔ 二进制串 互转核心逻辑
 *
 * 设计要点:
 * - 文本 → 二进制: 把字符串按 UTF-8 编码为字节序列, 每字节展开为 8-bit 二进制串
 *   多字节字符 (中文 / emoji) 会自然展开为多个 8 位段, 用 separator 分隔
 * - 二进制 → 文本: 接受任意空白分隔 (空格 / 制表 / 换行) 的 0/1 串,
 *   也允许完全无分隔的连续二进制 (按 8-bit 切分)
 * - 严格校验: 含非 0/1 字符 → 抛错; 单段长度不是 8 的倍数 → 抛错
 * - 解析后按 UTF-8 解码为字符串
 *
 * 默认 separator 为单个空格, 这是阅读友好且最常见的格式.
 */
/* ═══════════════════════════════════════════════════════════════
   文本 → 二进制
   ═══════════════════════════════════════════════════════════════ */
/**
 * 把字符串编码为以 separator 分隔的 8-bit 二进制串
 *
 * @param text      原始字符串 (允许任意 UTF-8 字符)
 * @param separator 各字节之间的分隔符, 默认单个空格
 *
 * @example
 *   textToBinary("ab")        // "01100001 01100010"
 *   textToBinary("中")         // "11100100 10111000 10101101"
 *   textToBinary("ab", "")    // "0110000101100010"
 *   textToBinary("ab", "-")   // "01100001-01100010"
 */
export const textToBinary = (text: string, separator = " "): string => {
	if (typeof text !== "string") {
		throw new TypeError("textToBinary 输入必须是字符串");
	}
	if (typeof separator !== "string") {
		throw new TypeError("textToBinary separator 必须是字符串");
	}
	if (text.length === 0) return "";
	// 用 TextEncoder 拿到 UTF-8 字节序列, 保证多字节字符正确展开
	const bytes = new TextEncoder().encode(text);
	const parts = new Array<string>(bytes.length);
	for (let i = 0; i < bytes.length; i++) {
		parts[i] = byteToBinary(bytes[i]);
	}
	return parts.join(separator);
};
/* ═══════════════════════════════════════════════════════════════
   二进制 → 文本
   ═══════════════════════════════════════════════════════════════ */
/**
 * 把 0/1 二进制串解码为原始 UTF-8 字符串
 *
 * 输入容忍策略:
 * - 任意 ASCII 空白 (空格 / 制表 / 换行 / 回车) 视作分隔符, 一律剥离
 * - 剥离后若含非 0/1 字符 → 抛错并指出首个非法字符位置
 * - 剥离后总长度必须是 8 的倍数, 否则抛错
 *
 * @example
 *   binaryToText("01100001 01100010")             // "ab"
 *   binaryToText("0110000101100010")              // "ab" (无分隔)
 *   binaryToText("11100100 10111000 10101101")   // "中"
 */
export const binaryToText = (input: string): string => {
	if (typeof input !== "string") {
		throw new TypeError("binaryToText 输入必须是字符串");
	}
	// 剥离全部 ASCII 空白, 兼容多种分隔风格
	const stripped = input.replace(/\s+/g, "");
	if (stripped.length === 0) return "";
	// 校验: 仅允许 0/1
	const bad = stripped.search(/[^01]/);
	if (bad >= 0) {
		throw new Error(
			`非法二进制字符 "${stripped[bad]}" (位置 ${bad + 1}, 仅允许 0 或 1)`,
		);
	}
	// 校验: 长度必须 8 字节对齐
	if (stripped.length % 8 !== 0) {
		throw new Error(
			`二进制串长度 ${stripped.length} 不是 8 的倍数, 无法切分为字节`,
		);
	}
	const byteCount = stripped.length / 8;
	const bytes = new Uint8Array(byteCount);
	for (let i = 0; i < byteCount; i++) {
		const segment = stripped.slice(i * 8, i * 8 + 8);
		// parseInt 在仅含 0/1 时不会失败, 上面已经校验过字符集
		bytes[i] = parseInt(segment, 2);
	}
	// fatal 模式: 遇到非法 UTF-8 字节序列时抛错, 而不是默默替换为 U+FFFD
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
	} catch {
		throw new Error("二进制串无法解码为合法的 UTF-8 文本");
	}
};
/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */
/**
 * 单个字节 (0-255) 转 8-bit 二进制字符串, 高位补 0
 *
 * @example
 *   byteToBinary(0)    // "00000000"
 *   byteToBinary(97)   // "01100001"
 *   byteToBinary(255)  // "11111111"
 */
const byteToBinary = (byte: number): string => {
	const s = byte.toString(2);
	// 长度不足 8 位时左侧补 0
	return s.length === 8 ? s : "0".repeat(8 - s.length) + s;
};
