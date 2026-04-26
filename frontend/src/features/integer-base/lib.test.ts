/**
 * integer-base/lib.test.ts — 任意进制整数互转测试
 *
 * 覆盖:
 * - happy: 常见进制 (2/8/10/16/36) 互转
 * - 边界: 0 / 负数 / 大整数 (BigInt) / 大小写 / 下划线分隔
 * - 异常: 非法字符 / 越界进制 / 空串
 * - 大输入: 256 位整数
 * - 互逆: parse → format 还原
 */

import { describe, it, expect } from "vitest";
import { convertBase, parseToBigInt, formatBigInt } from "./lib";

describe("convertBase", () => {
	it("十进制 → 十六进制", () => {
		expect(convertBase("255", 10, 16)).toBe("FF");
		expect(convertBase("16", 10, 16)).toBe("10");
	});

	it("十六进制 → 二进制", () => {
		expect(convertBase("FF", 16, 2)).toBe("11111111");
		expect(convertBase("ff", 16, 2)).toBe("11111111");
	});

	it("二进制 → 十进制", () => {
		expect(convertBase("11111111", 2, 10)).toBe("255");
		expect(convertBase("0", 2, 10)).toBe("0");
	});

	it("负数互转", () => {
		expect(convertBase("-10", 16, 10)).toBe("-16");
		expect(convertBase("-255", 10, 2)).toBe("-11111111");
	});

	it("36 进制最大字符集", () => {
		// "ZZ" in base 36 = 35*36 + 35 = 1295
		expect(convertBase("ZZ", 36, 10)).toBe("1295");
		expect(convertBase("1295", 10, 36)).toBe("ZZ");
	});

	it("越界进制抛错", () => {
		expect(() => convertBase("10", 1, 10)).toThrow(RangeError);
		expect(() => convertBase("10", 10, 37)).toThrow(RangeError);
		expect(() => convertBase("10", 10.5, 10)).toThrow(RangeError);
	});

	it("源进制下非法字符抛错", () => {
		// "2" 不在二进制字符集
		expect(() => convertBase("12", 2, 10)).toThrow(/非法字符/);
		// "G" 不在十六进制字符集
		expect(() => convertBase("FG", 16, 10)).toThrow(/非法字符/);
	});
});

describe("parseToBigInt", () => {
	it("十进制基础解析", () => {
		expect(parseToBigInt("0", 10)).toBe(0n);
		expect(parseToBigInt("123", 10)).toBe(123n);
	});

	it("十六进制大小写不敏感", () => {
		expect(parseToBigInt("FF", 16)).toBe(255n);
		expect(parseToBigInt("ff", 16)).toBe(255n);
		expect(parseToBigInt("Ff", 16)).toBe(255n);
	});

	it("剥离前后空白与下划线", () => {
		expect(parseToBigInt("  1_000_000  ", 10)).toBe(1000000n);
		expect(parseToBigInt("FF_FF", 16)).toBe(65535n);
	});

	it("支持正负号", () => {
		expect(parseToBigInt("-10", 2)).toBe(-2n);
		expect(parseToBigInt("+10", 2)).toBe(2n);
		expect(parseToBigInt("-FF", 16)).toBe(-255n);
	});

	it("超过 Number.MAX_SAFE_INTEGER 的大整数精度无损", () => {
		// 2^100 = 1267650600228229401496703205376
		const big = "1267650600228229401496703205376";
		expect(parseToBigInt(big, 10)).toBe(2n ** 100n);
	});

	it("空串 / 仅符号位抛错", () => {
		expect(() => parseToBigInt("", 10)).toThrow(/空字符串/);
		expect(() => parseToBigInt("   ", 10)).toThrow(/空字符串/);
		expect(() => parseToBigInt("-", 10)).toThrow(/缺少数字部分/);
		expect(() => parseToBigInt("+", 10)).toThrow(/缺少数字部分/);
	});

	it("非法字符抛错并指出位置", () => {
		expect(() => parseToBigInt("1X3", 10)).toThrow(/位置 2/);
		expect(() => parseToBigInt("01102", 2)).toThrow(/位置 5/);
	});

	it("非字符串输入抛错", () => {
		expect(() =>
			parseToBigInt(123 as unknown as string, 10),
		).toThrow(TypeError);
	});

	it("越界进制抛错", () => {
		expect(() => parseToBigInt("10", 1)).toThrow(RangeError);
		expect(() => parseToBigInt("10", 37)).toThrow(RangeError);
	});
});

describe("formatBigInt", () => {
	it("基础格式化", () => {
		expect(formatBigInt(0n, 10)).toBe("0");
		expect(formatBigInt(255n, 16)).toBe("FF");
		expect(formatBigInt(255n, 2)).toBe("11111111");
	});

	it("负数带 - 前缀", () => {
		expect(formatBigInt(-16n, 2)).toBe("-10000");
		expect(formatBigInt(-255n, 16)).toBe("-FF");
	});

	it("输出统一大写", () => {
		// BigInt#toString(16) 默认输出小写, 这里强制大写
		expect(formatBigInt(0xabcdefn, 16)).toBe("ABCDEF");
		expect(formatBigInt(35n, 36)).toBe("Z");
	});

	it("大整数格式化无精度丢失", () => {
		const n = 2n ** 256n;
		const out = formatBigInt(n, 16);
		// 2^256 的十六进制是 1 后面跟 64 个 0
		expect(out).toBe("1" + "0".repeat(64));
	});

	it("非法进制抛错", () => {
		expect(() => formatBigInt(0n, 1)).toThrow(RangeError);
		expect(() => formatBigInt(0n, 37)).toThrow(RangeError);
	});

	it("非 bigint 输入抛错", () => {
		expect(() =>
			formatBigInt(123 as unknown as bigint, 10),
		).toThrow(TypeError);
	});
});

describe("parse ↔ format 互逆性", () => {
	it("十进制互逆", () => {
		const text = "1234567890";
		expect(formatBigInt(parseToBigInt(text, 10), 10)).toBe(text);
	});

	it("十六进制互逆 (大写形式)", () => {
		const text = "DEADBEEF";
		expect(formatBigInt(parseToBigInt(text, 16), 16)).toBe(text);
	});

	it("二进制互逆", () => {
		const text = "10110100101";
		expect(formatBigInt(parseToBigInt(text, 2), 2)).toBe(text);
	});

	it("36 进制互逆", () => {
		const text = "ZTOOL123";
		expect(formatBigInt(parseToBigInt(text, 36), 36)).toBe(text);
	});

	it("大整数 (2^256) 互逆", () => {
		const n = 2n ** 256n - 1n;
		const hex = formatBigInt(n, 16);
		// 2^256 - 1 = 64 个 F
		expect(hex).toBe("F".repeat(64));
		expect(parseToBigInt(hex, 16)).toBe(n);
	});

	it("负数互逆", () => {
		const n = -(2n ** 100n);
		const dec = formatBigInt(n, 10);
		expect(parseToBigInt(dec, 10)).toBe(n);
	});

	it("convertBase 双向链路 (10 → 2 → 16 → 10)", () => {
		const original = "123456789";
		const bin = convertBase(original, 10, 2);
		const hex = convertBase(bin, 2, 16);
		const back = convertBase(hex, 16, 10);
		expect(back).toBe(original);
	});
});
