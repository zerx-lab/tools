/**
 * roman/lib.test.ts — 罗马数字 ↔ 整数 互转测试
 *
 * 覆盖:
 * - happy: 经典数值 (1 / 4 / 9 / 58 / 1994 / 3999)
 * - 边界: 上下限 (1, 3999) / 大小写不敏感 / 前后空白
 * - 异常: 越界 / 非整数 / 非法字符 / 不合法形态 (IIII / IC / VV)
 * - 大输入: 全量 1-3999 互逆 (sample)
 * - 互逆: toRoman → fromRoman 还原
 */

import { describe, it, expect } from "vitest";
import { toRoman, fromRoman, isValidRoman } from "./lib";

describe("toRoman", () => {
	it("基础数值", () => {
		expect(toRoman(1)).toBe("I");
		expect(toRoman(2)).toBe("II");
		expect(toRoman(3)).toBe("III");
		expect(toRoman(5)).toBe("V");
		expect(toRoman(10)).toBe("X");
	});

	it("减法形式 (4 / 9 / 40 / 90 / 400 / 900)", () => {
		expect(toRoman(4)).toBe("IV");
		expect(toRoman(9)).toBe("IX");
		expect(toRoman(40)).toBe("XL");
		expect(toRoman(90)).toBe("XC");
		expect(toRoman(400)).toBe("CD");
		expect(toRoman(900)).toBe("CM");
	});

	it("复合数值", () => {
		expect(toRoman(58)).toBe("LVIII"); // L + V + III
		expect(toRoman(1994)).toBe("MCMXCIV"); // M + CM + XC + IV
		expect(toRoman(2024)).toBe("MMXXIV");
		expect(toRoman(3888)).toBe("MMMDCCCLXXXVIII");
	});

	it("边界值 (上下限)", () => {
		expect(toRoman(1)).toBe("I");
		expect(toRoman(3999)).toBe("MMMCMXCIX");
	});

	it("越界抛错", () => {
		expect(() => toRoman(0)).toThrow(RangeError);
		expect(() => toRoman(-1)).toThrow(RangeError);
		expect(() => toRoman(4000)).toThrow(RangeError);
		expect(() => toRoman(99999)).toThrow(RangeError);
	});

	it("非整数 / 非有限数抛错", () => {
		expect(() => toRoman(1.5)).toThrow(RangeError);
		expect(() => toRoman(NaN)).toThrow(TypeError);
		expect(() => toRoman(Infinity)).toThrow(TypeError);
		expect(() =>
			toRoman("100" as unknown as number),
		).toThrow(TypeError);
	});
});

describe("fromRoman", () => {
	it("基础解析", () => {
		expect(fromRoman("I")).toBe(1);
		expect(fromRoman("V")).toBe(5);
		expect(fromRoman("X")).toBe(10);
		expect(fromRoman("L")).toBe(50);
		expect(fromRoman("C")).toBe(100);
		expect(fromRoman("D")).toBe(500);
		expect(fromRoman("M")).toBe(1000);
	});

	it("减法形式解析", () => {
		expect(fromRoman("IV")).toBe(4);
		expect(fromRoman("IX")).toBe(9);
		expect(fromRoman("XL")).toBe(40);
		expect(fromRoman("XC")).toBe(90);
		expect(fromRoman("CD")).toBe(400);
		expect(fromRoman("CM")).toBe(900);
	});

	it("复合数值解析", () => {
		expect(fromRoman("LVIII")).toBe(58);
		expect(fromRoman("MCMXCIV")).toBe(1994);
		expect(fromRoman("MMXXIV")).toBe(2024);
		expect(fromRoman("MMMCMXCIX")).toBe(3999);
	});

	it("大小写不敏感", () => {
		expect(fromRoman("iv")).toBe(4);
		expect(fromRoman("mcmxciv")).toBe(1994);
		expect(fromRoman("McMxCiV")).toBe(1994);
	});

	it("前后空白被剥离", () => {
		expect(fromRoman("  X  ")).toBe(10);
		expect(fromRoman("\tIV\n")).toBe(4);
	});

	it("空串抛错", () => {
		expect(() => fromRoman("")).toThrow(/空字符串/);
		expect(() => fromRoman("   ")).toThrow(/空字符串/);
	});

	it("非法字符抛错并指出位置", () => {
		expect(() => fromRoman("ABC")).toThrow(/非法字符/);
		expect(() => fromRoman("IXZ")).toThrow(/位置 3/);
		expect(() => fromRoman("12")).toThrow(/非法字符/);
	});

	it("不合法形态抛错", () => {
		// 重复 4 次
		expect(() => fromRoman("IIII")).toThrow(/不是合法的罗马数字形态/);
		expect(() => fromRoman("XXXX")).toThrow(/不是合法的罗马数字形态/);
		expect(() => fromRoman("MMMM")).toThrow(/不是合法的罗马数字形态/);
		// 错误的减法组合
		expect(() => fromRoman("IC")).toThrow(/不是合法的罗马数字形态/);
		expect(() => fromRoman("IL")).toThrow(/不是合法的罗马数字形态/);
		expect(() => fromRoman("VX")).toThrow(/不是合法的罗马数字形态/);
		// 重复 V / L / D
		expect(() => fromRoman("VV")).toThrow(/不是合法的罗马数字形态/);
		expect(() => fromRoman("LL")).toThrow(/不是合法的罗马数字形态/);
		expect(() => fromRoman("DD")).toThrow(/不是合法的罗马数字形态/);
	});

	it("非字符串输入抛错", () => {
		expect(() =>
			fromRoman(123 as unknown as string),
		).toThrow(TypeError);
		expect(() =>
			fromRoman(null as unknown as string),
		).toThrow(TypeError);
	});
});

describe("isValidRoman", () => {
	it("合法罗马数字返回 true", () => {
		expect(isValidRoman("I")).toBe(true);
		expect(isValidRoman("MCMXCIV")).toBe(true);
		expect(isValidRoman("MMMCMXCIX")).toBe(true);
		expect(isValidRoman("iv")).toBe(true);
	});

	it("非法形态返回 false", () => {
		expect(isValidRoman("IIII")).toBe(false);
		expect(isValidRoman("IC")).toBe(false);
		expect(isValidRoman("VV")).toBe(false);
	});

	it("含非法字符返回 false", () => {
		expect(isValidRoman("ABC")).toBe(false);
		expect(isValidRoman("IXZ")).toBe(false);
		expect(isValidRoman("12")).toBe(false);
	});

	it("空串返回 false", () => {
		expect(isValidRoman("")).toBe(false);
		expect(isValidRoman("   ")).toBe(false);
	});

	it("非字符串返回 false", () => {
		expect(isValidRoman(null as unknown as string)).toBe(false);
		expect(isValidRoman(undefined as unknown as string)).toBe(false);
		expect(isValidRoman(123 as unknown as string)).toBe(false);
	});
});

describe("toRoman ↔ fromRoman 互逆性", () => {
	it("常用数值互逆", () => {
		const cases = [1, 4, 9, 49, 99, 499, 999, 1994, 2024, 3999];
		for (const n of cases) {
			expect(fromRoman(toRoman(n))).toBe(n);
		}
	});

	it("全量 1-3999 互逆 (抽样)", () => {
		// 每隔 7 取一个数, 覆盖整个范围 — 既保证覆盖又不让测试变慢
		for (let n = 1; n <= 3999; n += 7) {
			const roman = toRoman(n);
			expect(fromRoman(roman)).toBe(n);
		}
	});

	it("边界 1 与 3999 互逆", () => {
		expect(fromRoman(toRoman(1))).toBe(1);
		expect(fromRoman(toRoman(3999))).toBe(3999);
	});

	it("小写形式可回到原值", () => {
		const n = 1888;
		const lower = toRoman(n).toLowerCase();
		expect(fromRoman(lower)).toBe(n);
	});

	it("toRoman 输出全部能通过 isValidRoman", () => {
		for (let n = 1; n <= 3999; n += 13) {
			expect(isValidRoman(toRoman(n))).toBe(true);
		}
	});
});
