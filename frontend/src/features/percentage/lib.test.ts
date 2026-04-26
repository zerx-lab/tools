/**
 * percentage/lib.test.ts — 百分比互算测试
 *
 * 覆盖:
 * - percentOf / whatPercent / changePercent 三个函数
 * - 边界: 0% / 100% / >100%
 * - 异常: 分母 0 / NaN / Infinity
 * - 互逆: percentOf(whatPercent(a,b), b) ≈ a
 */

import { describe, it, expect } from "vitest";
import { percentOf, whatPercent, changePercent } from "./lib";

describe("percentOf — X% of Y", () => {
	it("20% of 50 = 10", () => {
		expect(percentOf(20, 50)).toBe(10);
	});

	it("0% of 任意值 = 0", () => {
		expect(percentOf(0, 1234)).toBe(0);
	});

	it("100% of 50 = 50", () => {
		expect(percentOf(100, 50)).toBe(50);
	});

	it("150% of 200 = 300 (允许超过 100%)", () => {
		expect(percentOf(150, 200)).toBe(300);
	});

	it("负百分比 -10% of 100 = -10", () => {
		expect(percentOf(-10, 100)).toBe(-10);
	});

	it("小数 12.5% of 80 = 10", () => {
		expect(percentOf(12.5, 80)).toBe(10);
	});

	it("非有限数抛错", () => {
		expect(() => percentOf(NaN, 100)).toThrow();
		expect(() => percentOf(10, Infinity)).toThrow();
	});
});

describe("whatPercent — X is what % of Y", () => {
	it("25 是 100 的 25%", () => {
		expect(whatPercent(25, 100)).toBe(25);
	});

	it("50 是 200 的 25%", () => {
		expect(whatPercent(50, 200)).toBe(25);
	});

	it("150 是 100 的 150% (允许 > 100%)", () => {
		expect(whatPercent(150, 100)).toBe(150);
	});

	it("0 是任意非 0 值的 0%", () => {
		expect(whatPercent(0, 100)).toBe(0);
	});

	it("分母 0 抛错", () => {
		expect(() => whatPercent(10, 0)).toThrow();
	});

	it("负数也合法 -50 是 100 的 -50%", () => {
		expect(whatPercent(-50, 100)).toBe(-50);
	});

	it("非有限数抛错", () => {
		expect(() => whatPercent(NaN, 100)).toThrow();
		expect(() => whatPercent(10, Infinity)).toThrow();
	});
});

describe("changePercent — 变化率", () => {
	it("100 → 120 = +20%", () => {
		expect(changePercent(100, 120)).toBe(20);
	});

	it("100 → 80 = -20%", () => {
		expect(changePercent(100, 80)).toBe(-20);
	});

	it("50 → 100 = +100% (翻倍)", () => {
		expect(changePercent(50, 100)).toBe(100);
	});

	it("100 → 100 = 0% (不变)", () => {
		expect(changePercent(100, 100)).toBe(0);
	});

	it("100 → 0 = -100% (归零)", () => {
		expect(changePercent(100, 0)).toBe(-100);
	});

	it("起始 0 抛错", () => {
		expect(() => changePercent(0, 100)).toThrow();
	});

	it("非有限数抛错", () => {
		expect(() => changePercent(NaN, 100)).toThrow();
		expect(() => changePercent(100, Infinity)).toThrow();
	});
});

describe("percentage — 互逆性", () => {
	it("percentOf(whatPercent(a, b), b) ≈ a", () => {
		const samples: Array<[number, number]> = [
			[25, 100],
			[50, 200],
			[7, 13],
			[150, 100],
			[-30, 100],
		];
		for (const [a, b] of samples) {
			const pct = whatPercent(a, b);
			const back = percentOf(pct, b);
			expect(back).toBeCloseTo(a, 9);
		}
	});

	it("changePercent 与 percentOf 一致 (from > 0)", () => {
		// from=100, to=120 → +20% → percentOf(20, 100) = 20 → 100 + 20 = 120
		const from = 100;
		const to = 120;
		const pct = changePercent(from, to);
		const delta = percentOf(pct, from);
		expect(from + delta).toBeCloseTo(to, 9);
	});
});
