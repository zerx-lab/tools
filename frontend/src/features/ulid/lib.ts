/**
 * ulid/lib — ULID 生成与校验工具
 *
 * 设计要点:
 * - ULID = 26 字符的 Crockford Base32 编码
 *   前 10 字符 = 时间戳 (毫秒, 48 bit)
 *   后 16 字符 = 随机熵 (80 bit)
 * - 批量生成使用 monotonicFactory 保证同毫秒内严格字典序递增,
 *   避免在排序场景出现"同 ms 但顺序乱"的问题
 * - 校验函数采用纯字符正则, 不依赖第三方校验, 便于在 UI 层
 *   即时反馈
 *
 * 注意: 库 `ulid` 在浏览器与 jsdom 环境会自动调用 crypto.getRandomValues,
 * 项目 setup 已确保 globalThis.crypto 存在.
 */

import { ulid, decodeTime, monotonicFactory } from "ulid";

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/** Crockford Base32 字母表 (不含 I L O U) */
const CROCKFORD_BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** ULID 字符串长度 — 固定 26 */
const ULID_LENGTH = 26;

/** 批量生成允许的最大数量 — 防止意外的巨量循环 */
const MAX_BATCH = 1000;

/** 校验正则: 26 个 Crockford Base32 字符 (大小写不敏感) */
const ULID_RE = new RegExp(
	`^[${CROCKFORD_BASE32}${CROCKFORD_BASE32.toLowerCase()}]{${ULID_LENGTH}}$`,
);

/* ═══════════════════════════════════════════════════════════════
   单个生成
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成一个 ULID
 *
 * @example
 *   generateUlid() // "01H8XGJWBWBAQ4WBQ7C2Y9V3K1"
 */
export const generateUlid = (): string => ulid();

/* ═══════════════════════════════════════════════════════════════
   批量生成 (单调递增)
   ═══════════════════════════════════════════════════════════════ */

/**
 * 批量生成 ULID
 *
 * 使用 monotonicFactory 保证: 即使在同一毫秒内多次调用, 后生成的
 * ULID 也严格大于前一个 (字典序). 这是与 generateUlid 的关键区别.
 *
 * @param count 数量, 必须是 1..1000 的整数
 * @throws      count 非法时抛错
 *
 * @example
 *   generateBatch(3)
 *   // ["01H8...A", "01H8...B", "01H8...C"]  (字典序严格递增)
 */
export const generateBatch = (count: number): string[] => {
	if (!Number.isInteger(count) || count < 1 || count > MAX_BATCH) {
		throw new Error(
			`count 必须为 1..${MAX_BATCH} 之间的整数, 收到 ${count}`,
		);
	}
	const monotonic = monotonicFactory();
	const out = new Array<string>(count);
	for (let i = 0; i < count; i++) out[i] = monotonic();
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   校验
   ═══════════════════════════════════════════════════════════════ */

/**
 * 是否为合法 ULID
 *
 * - 长度必须严格等于 26
 * - 仅允许 Crockford Base32 字符 (大小写不敏感, 不含 I L O U)
 * - 不接受前后空白 (调用方需自行 trim)
 */
export const isValidUlid = (s: string): boolean => {
	if (typeof s !== "string") return false;
	if (s.length !== ULID_LENGTH) return false;
	return ULID_RE.test(s);
};

/* ═══════════════════════════════════════════════════════════════
   解码时间戳
   ═══════════════════════════════════════════════════════════════ */

/**
 * 从 ULID 中解码时间戳, 返回 Date 对象
 *
 * @throws 输入非法 ULID 时抛错
 *
 * @example
 *   decodeUlidTime("01H8XGJWBWBAQ4WBQ7C2Y9V3K1") // 2023-08-...
 */
export const decodeUlidTime = (s: string): Date => {
	if (!isValidUlid(s)) {
		throw new Error(`非法 ULID: ${s}`);
	}
	const ms = decodeTime(s.toUpperCase());
	return new Date(ms);
};
