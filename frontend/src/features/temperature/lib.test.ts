/**
 * temperature/lib.test.ts — 温度单位互转测试
 *
 * 覆盖:
 * - happy: C/F/K 三向互转 (经典锚点 0 / 100 / -40)
 * - 边界: 同单位 / 绝对零度 / 物理下限以下
 * - 异常: 非法单位 / 非数字
 * - 大输入: 极端温度 (太阳表面 / 等离子温度)
 * - 互逆: A → B → A 还原
 */

import { describe, it, expect } from "vitest";
import {
	convertTemperature,
	isBelowAbsoluteZero,
	ABSOLUTE_ZERO,
	type Unit,
} from "./lib";

/** 浮点比较容差 — 单位转换公式涉及 9/5 等不可精确表示的运算 */
const EPS = 1e-9;

describe("convertTemperature — C ↔ F", () => {
	it("0°C = 32°F (水的冰点)", () => {
		expect(convertTemperature(0, "C", "F")).toBeCloseTo(32, 9);
	});

	it("100°C = 212°F (水的沸点)", () => {
		expect(convertTemperature(100, "C", "F")).toBeCloseTo(212, 9);
	});

	it("32°F = 0°C", () => {
		expect(convertTemperature(32, "F", "C")).toBeCloseTo(0, 9);
	});

	it("212°F = 100°C", () => {
		expect(convertTemperature(212, "F", "C")).toBeCloseTo(100, 9);
	});

	it("-40°C = -40°F (摄氏华氏交点)", () => {
		expect(convertTemperature(-40, "C", "F")).toBeCloseTo(-40, 9);
		expect(convertTemperature(-40, "F", "C")).toBeCloseTo(-40, 9);
	});
});

describe("convertTemperature — C ↔ K", () => {
	it("0°C = 273.15 K", () => {
		expect(convertTemperature(0, "C", "K")).toBeCloseTo(273.15, 9);
	});

	it("100°C = 373.15 K", () => {
		expect(convertTemperature(100, "C", "K")).toBeCloseTo(373.15, 9);
	});

	it("273.15 K = 0°C", () => {
		expect(convertTemperature(273.15, "K", "C")).toBeCloseTo(0, 9);
	});

	it("0 K = -273.15°C (绝对零度)", () => {
		expect(convertTemperature(0, "K", "C")).toBeCloseTo(-273.15, 9);
	});

	it("摄氏与开尔文步长相同 (1 度差 = 1 度差)", () => {
		const a = convertTemperature(50, "C", "K");
		const b = convertTemperature(51, "C", "K");
		expect(b - a).toBeCloseTo(1, 9);
	});
});

describe("convertTemperature — F ↔ K", () => {
	it("32°F = 273.15 K (水的冰点)", () => {
		expect(convertTemperature(32, "F", "K")).toBeCloseTo(273.15, 9);
	});

	it("212°F = 373.15 K (水的沸点)", () => {
		expect(convertTemperature(212, "F", "K")).toBeCloseTo(373.15, 9);
	});

	it("0 K = -459.67°F (绝对零度)", () => {
		expect(convertTemperature(0, "K", "F")).toBeCloseTo(-459.67, 9);
	});

	it("-459.67°F = 0 K", () => {
		expect(convertTemperature(-459.67, "F", "K")).toBeCloseTo(0, 9);
	});

	it("室温 25°C ≈ 77°F ≈ 298.15 K", () => {
		expect(convertTemperature(25, "C", "F")).toBeCloseTo(77, 9);
		expect(convertTemperature(25, "C", "K")).toBeCloseTo(298.15, 9);
	});
});

describe("convertTemperature — 边界与异常", () => {
	it("同单位转换原样返回 (不引入浮点误差)", () => {
		expect(convertTemperature(123.456, "C", "C")).toBe(123.456);
		expect(convertTemperature(0, "F", "F")).toBe(0);
		expect(convertTemperature(-273.15, "K", "K")).toBe(-273.15);
	});

	it("低于物理下限仍计算返回 (不抛错)", () => {
		// 0 K 以下虽然非物理, 但函数照常计算
		const result = convertTemperature(-300, "C", "K");
		expect(Number.isFinite(result)).toBe(true);
		expect(result).toBeCloseTo(-26.85, 9);
	});

	it("NaN / Infinity 原样返回, 不抛错", () => {
		expect(Number.isNaN(convertTemperature(NaN, "C", "F"))).toBe(true);
		expect(convertTemperature(Infinity, "C", "F")).toBe(Infinity);
		expect(convertTemperature(-Infinity, "K", "C")).toBe(-Infinity);
	});

	it("非法单位抛 RangeError", () => {
		expect(() =>
			convertTemperature(0, "X" as unknown as Unit, "C"),
		).toThrow(RangeError);
		expect(() =>
			convertTemperature(0, "C", "Z" as unknown as Unit),
		).toThrow(RangeError);
	});

	it("非数字 value 抛 TypeError", () => {
		expect(() =>
			convertTemperature("100" as unknown as number, "C", "F"),
		).toThrow(TypeError);
		expect(() =>
			convertTemperature(null as unknown as number, "C", "F"),
		).toThrow(TypeError);
	});
});

describe("isBelowAbsoluteZero", () => {
	it("正常温度返回 false", () => {
		expect(isBelowAbsoluteZero(25, "C")).toBe(false);
		expect(isBelowAbsoluteZero(77, "F")).toBe(false);
		expect(isBelowAbsoluteZero(298, "K")).toBe(false);
	});

	it("恰好等于绝对零度不算越界", () => {
		expect(isBelowAbsoluteZero(-273.15, "C")).toBe(false);
		expect(isBelowAbsoluteZero(-459.67, "F")).toBe(false);
		expect(isBelowAbsoluteZero(0, "K")).toBe(false);
	});

	it("低于绝对零度返回 true", () => {
		expect(isBelowAbsoluteZero(-300, "C")).toBe(true);
		expect(isBelowAbsoluteZero(-500, "F")).toBe(true);
		expect(isBelowAbsoluteZero(-1, "K")).toBe(true);
	});

	it("NaN / Infinity 视为非越界 (返回 false)", () => {
		expect(isBelowAbsoluteZero(NaN, "C")).toBe(false);
		expect(isBelowAbsoluteZero(Infinity, "C")).toBe(false);
		expect(isBelowAbsoluteZero(-Infinity, "C")).toBe(false);
	});

	it("非法单位抛错", () => {
		expect(() =>
			isBelowAbsoluteZero(0, "X" as unknown as Unit),
		).toThrow(RangeError);
	});
});

describe("ABSOLUTE_ZERO 常量正确性", () => {
	it("三种单位的绝对零度数值正确", () => {
		expect(ABSOLUTE_ZERO.C).toBe(-273.15);
		expect(ABSOLUTE_ZERO.F).toBe(-459.67);
		expect(ABSOLUTE_ZERO.K).toBe(0);
	});

	it("绝对零度三向互转一致", () => {
		expect(convertTemperature(ABSOLUTE_ZERO.K, "K", "C")).toBeCloseTo(
			ABSOLUTE_ZERO.C,
			9,
		);
		expect(convertTemperature(ABSOLUTE_ZERO.K, "K", "F")).toBeCloseTo(
			ABSOLUTE_ZERO.F,
			2,
		);
	});
});

describe("互逆性 A → B → A", () => {
	const units: Unit[] = ["C", "F", "K"];
	const samples = [-273.15, -40, 0, 25, 100, 1000, 5778];

	it("所有单位组合 + 多个样本互逆", () => {
		for (const v of samples) {
			for (const a of units) {
				for (const b of units) {
					const round = convertTemperature(
						convertTemperature(v, a, b),
						b,
						a,
					);
					expect(Math.abs(round - v)).toBeLessThan(EPS);
				}
			}
		}
	});

	it("极端温度 (太阳表面 ~5778 K) 互逆", () => {
		const k = 5778;
		const f = convertTemperature(k, "K", "F");
		const back = convertTemperature(f, "F", "K");
		expect(back).toBeCloseTo(k, 6);
	});

	it("负温度互逆", () => {
		const c = -100;
		const f = convertTemperature(c, "C", "F");
		const back = convertTemperature(f, "F", "C");
		expect(back).toBeCloseTo(c, 9);
	});

	it("浮点温度互逆", () => {
		const c = 36.6;
		const k = convertTemperature(c, "C", "K");
		const back = convertTemperature(k, "K", "C");
		expect(back).toBeCloseTo(c, 9);
	});
});
