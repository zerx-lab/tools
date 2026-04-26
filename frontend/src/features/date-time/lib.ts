/**
 * date-time/lib.ts — 日期时间多格式互转
 *
 * 设计要点:
 * - parseDate 自动识别:
 *     1. 纯数字串/数字 → unix 时间戳 (10 位 = sec, 13 位 = ms; 其它长度按 ms 处理)
 *     2. 其它字符串 → 走 Date 构造器 (依赖 JS 引擎对 ISO/RFC2822 等的内置解析)
 * - dateToForms 输出 6 种常见表达 (unix sec / ms / ISO / UTC / local / RFC2822)
 * - 全部失败抛错 (含原因)
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface DateForms {
	/** Unix 秒级时间戳 (向下取整) */
	unixSec: number;
	/** Unix 毫秒级时间戳 */
	unixMs: number;
	/** ISO 8601 (含毫秒, 末尾 "Z") */
	iso: string;
	/** UTC 字符串 (例如 "Mon, 15 Jan 2024 12:00:00 GMT") */
	utc: string;
	/** 本地时间字符串 (受运行环境时区影响) */
	local: string;
	/** RFC 2822 字符串 (与 UTC 等价, Date.prototype.toUTCString) */
	rfc2822: string;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析任意支持的输入为 Date
 *
 * 自动识别:
 * - 数字 (number) 类型 → 直接当作毫秒时间戳
 * - 纯数字字符串:
 *     长度 ≤ 10 → 视为秒时间戳 (× 1000)
 *     长度 = 13 → 视为毫秒时间戳
 *     其它长度 → 按毫秒处理
 * - 其它字符串 → new Date(input) (引擎内置解析: ISO 8601 / RFC 2822 / 本地形式)
 *
 * 解析失败抛错.
 *
 * @example
 *   parseDate(1705320000)              // unix 秒
 *   parseDate("1705320000")            // 同上
 *   parseDate(1705320000000)           // unix 毫秒
 *   parseDate("2024-01-15T12:00:00Z")  // ISO
 */
export const parseDate = (input: string | number): Date => {
	if (typeof input === "number") {
		if (!Number.isFinite(input)) {
			throw new RangeError(`日期时间戳必须是有限数字, 收到 ${input}`);
		}
		const d = new Date(input);
		if (Number.isNaN(d.getTime())) {
			throw new Error(`无法解析为日期: ${input}`);
		}
		return d;
	}
	if (typeof input !== "string") {
		throw new TypeError("parseDate 输入必须是字符串或数字");
	}
	const raw = input.trim();
	if (raw.length === 0) {
		throw new Error("日期输入不能为空");
	}
	// 纯数字串 → unix 时间戳
	if (/^-?\d+$/.test(raw)) {
		const n = Number(raw);
		if (!Number.isFinite(n)) {
			throw new Error(`无法解析为数字: "${raw}"`);
		}
		const ms =
			raw.replace(/^-/, "").length <= 10
				? n * 1000 // 视为秒
				: n; // 视为毫秒 (含 13 位 / 其它长度)
		const d = new Date(ms);
		if (Number.isNaN(d.getTime())) {
			throw new Error(`无法解析时间戳: "${raw}"`);
		}
		return d;
	}
	// 其它字符串 → 走 Date 构造器
	const d = new Date(raw);
	if (Number.isNaN(d.getTime())) {
		throw new Error(`无法解析为日期: "${raw}"`);
	}
	return d;
};

/**
 * 把 Date 转为 6 种常见表达
 *
 * 失败抛错 (Date 非法时).
 */
export const dateToForms = (d: Date): DateForms => {
	if (!(d instanceof Date)) {
		throw new TypeError("dateToForms 输入必须是 Date 实例");
	}
	if (Number.isNaN(d.getTime())) {
		throw new RangeError("dateToForms 输入是非法 Date (Invalid Date)");
	}
	const ms = d.getTime();
	return {
		unixSec: Math.floor(ms / 1000),
		unixMs: ms,
		iso: d.toISOString(),
		utc: d.toUTCString(),
		local: formatLocal(d),
		rfc2822: d.toUTCString(),
	};
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 本地时间字符串 — "YYYY-MM-DD HH:MM:SS"
 *
 * 不依赖 toLocaleString (规避不同环境格式差异), 自己拼接保证一致.
 */
const formatLocal = (d: Date): string => {
	const y = d.getFullYear();
	const mo = pad2(d.getMonth() + 1);
	const da = pad2(d.getDate());
	const h = pad2(d.getHours());
	const mi = pad2(d.getMinutes());
	const s = pad2(d.getSeconds());
	return `${y}-${mo}-${da} ${h}:${mi}:${s}`;
};

const pad2 = (n: number): string => n.toString().padStart(2, "0");
