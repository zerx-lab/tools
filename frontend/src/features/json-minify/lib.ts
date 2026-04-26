/**
 * json-minify/lib.ts — JSON 压缩去空白核心逻辑
 *
 * 设计要点:
 * - 仅做"先解析再无缩进序列化"的标准压缩, 不做语义级优化
 * - 解析失败时, minifyJson 直接抛错; tryMinifyJson 返回 ok=false + 错误信息
 *   方便页面侧根据需要选择"严格 / 宽松"两种调用方式
 */

/* ═══════════════════════════════════════════════════════════════
   主接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 压缩 JSON 字符串 — 去除所有不必要的空白, 失败时抛错
 *
 * @example
 *   minifyJson('{ "a": 1 }')        // '{"a":1}'
 *   minifyJson('[\n  1,\n  2\n]')   // '[1,2]'
 */
export const minifyJson = (input: string): string => {
	if (typeof input !== "string") {
		throw new TypeError("minifyJson 输入必须是字符串");
	}
	const trimmed = input.trim();
	if (trimmed.length === 0) return "";
	const parsed: unknown = JSON.parse(trimmed);
	return JSON.stringify(parsed);
};

/**
 * 安全压缩 JSON, 永不抛错
 *
 * - ok=true 时返回压缩后的字符串
 * - ok=false 时返回错误信息 (含 JSON.parse 的原始错误)
 *
 * @example
 *   tryMinifyJson('{ "a":1 }')   // { ok: true, output: '{"a":1}' }
 *   tryMinifyJson('not json')    // { ok: false, error: '...' }
 */
export const tryMinifyJson = (
	input: string,
): { ok: boolean; output?: string; error?: string } => {
	try {
		return { ok: true, output: minifyJson(input) };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};
