/**
 * percentage/lib.ts — 百分比互算
 *
 * 设计要点:
 * - 三种常见场景:
 *     1. percentOf(percent, of)    — "X% of Y" (求一部分)
 *     2. whatPercent(part, of)     — "X is what % of Y" (求占比)
 *     3. changePercent(from, to)   — 变化率 (from → to 的相对变化, 含正负)
 * - 分母为 0 抛错 (含场景说明)
 * - 不主动 round, 全部以 number 返回, 由 UI 决定显示位数
 */

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * "X% of Y" — 求 Y 的 X 百分之
 *
 * @example
 *   percentOf(20, 50)   // 10  (20% of 50)
 *   percentOf(150, 200) // 300 (150% of 200)
 */
export const percentOf = (percent: number, of: number): number => {
	assertNum(percent, "percent");
	assertNum(of, "of");
	return (percent / 100) * of;
};

/**
 * "X is what % of Y" — 求 part 占 of 的百分比
 *
 * 分母为 0 时抛错.
 *
 * @example
 *   whatPercent(25, 100)  // 25  (25 是 100 的 25%)
 *   whatPercent(50, 200)  // 25
 *   whatPercent(150, 100) // 150 (允许 > 100%)
 */
export const whatPercent = (part: number, of: number): number => {
	assertNum(part, "part");
	assertNum(of, "of");
	if (of === 0) {
		throw new Error("whatPercent: 分母 of 不能为 0");
	}
	return (part / of) * 100;
};

/**
 * 变化率 — from → to 的相对变化 (百分比)
 *
 * 公式: (to - from) / |from| × 100
 *
 * - 用 |from| 作分母, 保证从负数变正数的方向直觉 (正变化为增, 负变化为减)
 *   实际上常见公式是 (to - from) / from × 100, 这里采用 |from| 以避免
 *   负 from 时的方向反直觉. 不过当 from > 0 时, 两者结果一致 (绝大多数场景)
 * - 分母 0 抛错
 *
 * @example
 *   changePercent(100, 120)  // 20   (+20%)
 *   changePercent(100, 80)   // -20  (-20%)
 *   changePercent(50, 100)   // 100  (翻倍 → +100%)
 */
export const changePercent = (from: number, to: number): number => {
	assertNum(from, "from");
	assertNum(to, "to");
	if (from === 0) {
		throw new Error("changePercent: 起始值 from 不能为 0");
	}
	return ((to - from) / Math.abs(from)) * 100;
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 校验输入是有限数字
 *
 * - 不接受 NaN / Infinity
 * - 不接受非数字类型
 */
const assertNum = (n: number, name: string): void => {
	if (typeof n !== "number") {
		throw new TypeError(`${name} 必须是数字, 收到 ${typeof n}`);
	}
	if (!Number.isFinite(n)) {
		throw new RangeError(`${name} 必须是有限数字, 收到 ${n}`);
	}
};
