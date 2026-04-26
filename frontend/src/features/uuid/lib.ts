/**
 * uuid/lib — UUID 生成与校验工具
 *
 * 设计要点:
 * - 直接复用 npm 包 `uuid` 提供的 v1 / v4 / v7 / NIL, 避免重复造轮子
 *   - v1: 时间戳 + 节点
 *   - v4: 随机
 *   - v7: 时间戳前缀的随机 (按时间可排序, 适合数据库主键)
 *   - NIL: 全 0 (00000000-0000-0000-0000-000000000000)
 * - 批量生成 count 限制 1..1000, 避免误传巨大值卡死浏览器
 * - 校验函数采用纯正则 + 版本位检查, 不依赖 uuid.validate, 便于
 *   返回更精细的版本号 (1/4/7) 用于 UI 展示
 *
 * 注意: 库 `uuid` 的 v1/v4/v7 在浏览器环境会自动使用 crypto.getRandomValues,
 * 在 jsdom 测试环境下也兼容 (项目 setup 已确保 globalThis.crypto 存在).
 */

import { v1, v4, v7, NIL } from "uuid";

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 支持的 UUID 版本 (含 nil 全零) */
export type UuidVersion = "v1" | "v4" | "v7" | "nil";

/* ═══════════════════════════════════════════════════════════════
   单个生成
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成一个 UUID
 *
 * @param version v1 / v4 / v7 / nil
 * @throws        version 非法时抛错
 *
 * @example
 *   generateUuid("v4") // "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
 *   generateUuid("nil") // "00000000-0000-0000-0000-000000000000"
 */
export const generateUuid = (version: UuidVersion): string => {
	switch (version) {
		case "v1":
			return v1();
		case "v4":
			return v4();
		case "v7":
			return v7();
		case "nil":
			return NIL;
		default: {
			// 类型上不可达, 运行时若被强转则给清晰报错
			const _exhaustive: never = version;
			throw new Error(`不支持的 UUID 版本: ${String(_exhaustive)}`);
		}
	}
};

/* ═══════════════════════════════════════════════════════════════
   批量生成
   ═══════════════════════════════════════════════════════════════ */

/** 批量生成允许的最大数量 — 防止意外的巨量循环 */
const MAX_BATCH = 1000;

/**
 * 批量生成 UUID
 *
 * @param version 版本
 * @param count   数量, 必须为 1..1000 之间的整数
 * @throws        count 非法时抛错
 *
 * @example
 *   generateBatch("v4", 3)
 *   // ["...", "...", "..."]
 */
export const generateBatch = (
	version: UuidVersion,
	count: number,
): string[] => {
	if (!Number.isInteger(count) || count < 1 || count > MAX_BATCH) {
		throw new Error(
			`count 必须为 1..${MAX_BATCH} 之间的整数, 收到 ${count}`,
		);
	}
	// nil 版本批量没有意义, 但仍保留行为一致 — 全部填同一个 NIL
	const out = new Array<string>(count);
	for (let i = 0; i < count; i++) out[i] = generateUuid(version);
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   校验与版本识别
   ═══════════════════════════════════════════════════════════════ */

/**
 * 标准 UUID 形态正则
 *
 * 形态: xxxxxxxx-xxxx-Mxxx-Nxxx-xxxxxxxxxxxx
 * 其中 M 为版本号 (1..7), N 为变体高位 (8..b 表示 RFC 4122 变体).
 * 这里允许 M 为 1-7 (覆盖 v1..v7), 也单独允许全 0 (NIL).
 */
const UUID_RE =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[1-7][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** NIL UUID (全零) */
const NIL_UUID = "00000000-0000-0000-0000-000000000000";

/**
 * 是否为合法 UUID (含 NIL)
 *
 * 不区分大小写; 不接受前后空白 (调用方需自行 trim).
 */
export const isValidUuid = (s: string): boolean => {
	if (typeof s !== "string") return false;
	if (s === NIL_UUID) return true;
	return UUID_RE.test(s);
};

/**
 * 解析 UUID 的版本号
 *
 * @returns 版本号 (1/4/7 等) 或 null (NIL 或非法字符串)
 *
 * @example
 *   getUuidVersion("9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d") // 4
 *   getUuidVersion("00000000-0000-0000-0000-000000000000") // null (NIL)
 *   getUuidVersion("not-a-uuid")                            // null
 */
export const getUuidVersion = (s: string): number | null => {
	if (!isValidUuid(s)) return null;
	if (s === NIL_UUID) return null;
	// 版本号位于第 15 位 (索引 14): xxxxxxxx-xxxx-Mxxx-...
	const ch = s.charAt(14);
	const n = parseInt(ch, 16);
	return Number.isFinite(n) ? n : null;
};
