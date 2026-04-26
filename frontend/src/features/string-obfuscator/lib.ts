/**
 * string-obfuscator/lib — 字符串脱敏 / 打码
 *
 * 设计要点:
 * - 保留首尾若干字符, 中间用 mask 字符替换
 * - 当输入长度 ≤ keepStart + keepEnd 时全部显示, 不做脱敏
 *   (避免短串被全部打码反而失去识别价值)
 * - keepSpaces=true 时保留原字符串中的空白, 仅对非空白字符打码
 *   (典型场景: 信用卡号 "4242 4242 4242 4242" 仍保持 4 段格式)
 *
 * 注意: 本工具不是密码学意义上的"脱敏" — 它只是视觉遮挡,
 * 用于日志 / 截图 / 文档展示等场景, 不要用于安全决策.
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 脱敏选项 */
export interface ObfuscateOpts {
	/** 保留开头字符数, 默认 4 */
	keepStart?: number;
	/** 保留末尾字符数, 默认 4 */
	keepEnd?: number;
	/** 用于替换中间部分的单字符, 默认 "*" */
	mask?: string;
	/** 是否保留原字符串中的空白, 默认 true */
	keepSpaces?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   默认值
   ═══════════════════════════════════════════════════════════════ */

const DEFAULT_KEEP_START = 4;
const DEFAULT_KEEP_END = 4;
const DEFAULT_MASK = "*";
const DEFAULT_KEEP_SPACES = true;

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 对字符串中间部分打码
 *
 * 行为:
 * - 长度 ≤ keepStart + keepEnd → 原样返回 (短串不脱敏)
 * - 否则: 前 keepStart 个字符 + 中间打码 + 末 keepEnd 个字符
 * - keepSpaces=true 时, 中间段中的空白字符 (\s) 会被保留, 仅替换非空白
 *
 * @example
 *   obfuscate("hello world foo bar")
 *   // "hell*********** bar"  (默认 keepStart=4, keepEnd=4, mask="*")
 *
 *   obfuscate("4242 4242 4242 4242", { keepStart: 4, keepEnd: 4 })
 *   // "4242 **** **** 4242"  (keepSpaces 默认保留空白格式)
 *
 *   obfuscate("abc")
 *   // "abc"  (长度 ≤ 8, 不脱敏)
 */
export const obfuscate = (input: string, opts?: ObfuscateOpts): string => {
	if (typeof input !== "string" || input.length === 0) return "";

	const keepStart = opts?.keepStart ?? DEFAULT_KEEP_START;
	const keepEnd = opts?.keepEnd ?? DEFAULT_KEEP_END;
	const mask = opts?.mask ?? DEFAULT_MASK;
	const keepSpaces = opts?.keepSpaces ?? DEFAULT_KEEP_SPACES;

	if (!Number.isFinite(keepStart) || keepStart < 0) {
		throw new Error(`keepStart 必须是非负整数, 收到 ${keepStart}`);
	}
	if (!Number.isFinite(keepEnd) || keepEnd < 0) {
		throw new Error(`keepEnd 必须是非负整数, 收到 ${keepEnd}`);
	}
	if (typeof mask !== "string" || mask.length === 0) {
		throw new Error("mask 必须是非空字符串");
	}

	// 短串 — 全部显示, 不脱敏
	if (input.length <= keepStart + keepEnd) {
		return input;
	}

	const start = input.slice(0, keepStart);
	const end = keepEnd > 0 ? input.slice(-keepEnd) : "";
	const middle = input.slice(keepStart, input.length - keepEnd);

	let masked = "";
	if (keepSpaces) {
		// 仅替换中间段的非空白字符, 保留空白格式
		for (let i = 0; i < middle.length; i++) {
			const ch = middle.charAt(i);
			masked += /\s/.test(ch) ? ch : mask;
		}
	} else {
		masked = mask.repeat(middle.length);
	}

	return start + masked + end;
};
