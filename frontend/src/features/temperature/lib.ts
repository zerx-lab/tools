/**
 * temperature/lib.ts — 温度单位互转核心逻辑
 *
 * 设计要点:
 * - 三种单位: 摄氏度 (C) / 华氏度 (F) / 开尔文 (K)
 * - 互转策略: 任意单位先换算为摄氏度作为中间单位, 再从摄氏度换算到目标单位
 *   这样只需要维护"X → C"与"C → X"两组公式, 而不是 C(3,2) = 6 组
 * - 物理下限说明:
 *     绝对零度 = 0 K = -273.15°C = -459.67°F
 *   按规格要求, 越界时仍返回计算结果 (不抛错), 由调用方决定是否在 UI 上提示
 * - 精度: 全程使用 number (双精度浮点), 不主动 round; 调用方自行决定显示位数
 *
 * 公式:
 *   C = (F - 32) × 5 / 9
 *   F = C × 9 / 5 + 32
 *   C = K - 273.15
 *   K = C + 273.15
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/**
 * 温度单位
 *
 * - "C": 摄氏度 (Celsius), 水的冰点 0°C / 沸点 100°C
 * - "F": 华氏度 (Fahrenheit), 水的冰点 32°F / 沸点 212°F
 * - "K": 开尔文 (Kelvin), 绝对零度 0 K, 与摄氏度同步长 (1 K = 1°C)
 */
export type Unit = "C" | "F" | "K";

/**
 * 物理下限常量 (绝对零度在三种单位下的取值)
 *
 * 提供给页面组件做"越界提示", 函数本身不会用它做拦截.
 */
export const ABSOLUTE_ZERO: Readonly<Record<Unit, number>> = {
	C: -273.15,
	F: -459.67,
	K: 0,
};

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把数值从 from 单位转换到 to 单位
 *
 * 行为:
 * - from === to: 原样返回 (不做无谓的浮点运算引入误差)
 * - 任意单位 → 任意单位: 先转摄氏度, 再转目标单位
 * - 输入为 NaN / Infinity: 原样返回 (不抛错, 调用方据此显示"-")
 * - 输入低于物理下限: 仍返回计算结果, 不抛错也不裁剪
 *
 * @example
 *   convertTemperature(0, "C", "F")    // 32
 *   convertTemperature(100, "C", "F")  // 212
 *   convertTemperature(0, "C", "K")    // 273.15
 *   convertTemperature(32, "F", "C")   // 0
 *   convertTemperature(-40, "C", "F")  // -40 (摄氏华氏交点)
 */
export const convertTemperature = (
	value: number,
	from: Unit,
	to: Unit,
): number => {
	if (typeof value !== "number") {
		throw new TypeError("convertTemperature 输入 value 必须是数字");
	}
	assertUnit(from, "from");
	assertUnit(to, "to");

	// 同单位直接返回, 避免浮点误差累积 (例如 100°C → 100°C 不应该变成 99.99…)
	if (from === to) return value;

	// 非有限数 (NaN / Infinity) 直接返回, 让调用方自行显示
	if (!Number.isFinite(value)) return value;

	// 第一步: 任意单位 → 摄氏度
	const celsius = toCelsius(value, from);
	// 第二步: 摄氏度 → 任意单位
	return fromCelsius(celsius, to);
};

/* ═══════════════════════════════════════════════════════════════
   辅助: 判断是否低于物理下限 (绝对零度)
   ═══════════════════════════════════════════════════════════════ */

/**
 * 判断给定温度是否低于该单位下的绝对零度
 *
 * 用于 UI 层做"非物理"提示, 函数本身不会拦截这种输入.
 *
 * @example
 *   isBelowAbsoluteZero(-300, "C")   // true
 *   isBelowAbsoluteZero(-273.15, "C") // false (恰好等于不算)
 *   isBelowAbsoluteZero(-1, "K")     // true
 */
export const isBelowAbsoluteZero = (value: number, unit: Unit): boolean => {
	if (!Number.isFinite(value)) return false;
	assertUnit(unit, "unit");
	return value < ABSOLUTE_ZERO[unit];
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 任意单位 → 摄氏度
 */
const toCelsius = (value: number, unit: Unit): number => {
	switch (unit) {
		case "C":
			return value;
		case "F":
			return ((value - 32) * 5) / 9;
		case "K":
			return value - 273.15;
		default: {
			const exhaustive: never = unit;
			throw new Error(`未知单位: ${String(exhaustive)}`);
		}
	}
};

/**
 * 摄氏度 → 任意单位
 */
const fromCelsius = (celsius: number, unit: Unit): number => {
	switch (unit) {
		case "C":
			return celsius;
		case "F":
			return (celsius * 9) / 5 + 32;
		case "K":
			return celsius + 273.15;
		default: {
			const exhaustive: never = unit;
			throw new Error(`未知单位: ${String(exhaustive)}`);
		}
	}
};

/**
 * 校验单位是否合法
 *
 * 由于这里使用 TypeScript 的 string literal 联合类型, 运行时仍可能
 * 收到未定义的字符串 (例如来自外部 JSON), 所以做一次显式校验.
 */
const assertUnit = (unit: Unit, name: string): void => {
	if (unit !== "C" && unit !== "F" && unit !== "K") {
		throw new RangeError(
			`${name} 必须是 "C" / "F" / "K" 之一, 收到 ${String(unit)}`,
		);
	}
};
