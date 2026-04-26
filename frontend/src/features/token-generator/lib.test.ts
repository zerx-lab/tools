/**
 * token-generator/lib.test — 随机 token 生成器测试
 *
 * 测试覆盖:
 * - 长度正确
 * - 仅使用启用的字符集
 * - custom 字符集生效
 * - 重复字符自动去重 (alphabet)
 * - 字符集全部禁用时抛错
 * - 非法 length 抛错
 * - 多次生成结果不同 (随机性)
 */

import { describe, it, expect } from "vitest";
import { generateToken, tokenAlphabet } from "./lib";

describe("token-generator/lib", () => {
	/* ─── 1. 长度 ─── */
	it("生成的 token 长度等于参数 length", () => {
		const t = generateToken({ length: 32, lower: true });
		expect(t).toHaveLength(32);
	});

	it("length=1 也能生成", () => {
		const t = generateToken({ length: 1, lower: true });
		expect(t).toHaveLength(1);
	});

	it("length=200 长 token", () => {
		const t = generateToken({ length: 200, lower: true, digits: true });
		expect(t).toHaveLength(200);
	});

	/* ─── 2. 字符集 ─── */
	it("仅 lower 时只包含小写字母", () => {
		const t = generateToken({ length: 100, lower: true });
		expect(/^[a-z]+$/.test(t)).toBe(true);
	});

	it("仅 digits 时只包含数字", () => {
		const t = generateToken({ length: 100, digits: true });
		expect(/^[0-9]+$/.test(t)).toBe(true);
	});

	it("lower + upper + digits 不包含符号", () => {
		const t = generateToken({
			length: 200,
			lower: true,
			upper: true,
			digits: true,
		});
		expect(/^[A-Za-z0-9]+$/.test(t)).toBe(true);
	});

	it("启用 symbols 后字符集包含符号", () => {
		const alpha = tokenAlphabet({ symbols: true });
		expect(alpha).toContain("!");
		expect(alpha).toContain("~");
		expect(alpha).toContain("@");
	});

	/* ─── 3. custom 字符集 ─── */
	it("custom 字符集生效", () => {
		const t = generateToken({ length: 100, custom: "ABC" });
		expect(/^[ABC]+$/.test(t)).toBe(true);
	});

	it("custom 与开关并集", () => {
		const alpha = tokenAlphabet({ digits: true, custom: "xyz" });
		// 数字 10 + xyz 3 = 13 个不重复字符
		expect(alpha).toHaveLength(13);
		expect(alpha).toContain("0");
		expect(alpha).toContain("x");
	});

	it("重复字符自动去重 (custom 与 lower 重叠)", () => {
		const alpha = tokenAlphabet({ lower: true, custom: "abc" });
		// lower 已含 abc, 去重后仍为 26
		expect(alpha).toHaveLength(26);
	});

	it("custom 内部重复也会去重", () => {
		const alpha = tokenAlphabet({ custom: "aaabbbccc" });
		expect(alpha).toBe("abc");
	});

	/* ─── 4. 异常 ─── */
	it("所有字符集禁用时抛错", () => {
		expect(() => generateToken({ length: 8 })).toThrow();
		expect(() =>
			generateToken({
				length: 8,
				lower: false,
				upper: false,
				digits: false,
				symbols: false,
			}),
		).toThrow();
	});

	it("length=0 抛错", () => {
		expect(() => generateToken({ length: 0, lower: true })).toThrow();
	});

	it("length 为负数抛错", () => {
		expect(() => generateToken({ length: -5, lower: true })).toThrow();
	});

	it("length 非整数抛错", () => {
		expect(() => generateToken({ length: 3.5, lower: true })).toThrow();
	});

	it("空 custom 且无开关时抛错", () => {
		expect(() => generateToken({ length: 8, custom: "" })).toThrow();
	});

	/* ─── 5. 随机性 ─── */
	it("两次生成结果几乎不可能相同 (32 字符 lower+upper+digits)", () => {
		const a = generateToken({
			length: 32,
			lower: true,
			upper: true,
			digits: true,
		});
		const b = generateToken({
			length: 32,
			lower: true,
			upper: true,
			digits: true,
		});
		expect(a).not.toBe(b);
	});

	/* ─── 6. tokenAlphabet 直接调用 ─── */
	it("tokenAlphabet 全开尺寸 = 26+26+10+32 = 94", () => {
		const alpha = tokenAlphabet({
			lower: true,
			upper: true,
			digits: true,
			symbols: true,
		});
		// 0x21..0x7E 全部 94 个可打印 ASCII 字符
		expect(alpha).toHaveLength(94);
	});

	it("tokenAlphabet 空选项返回空串", () => {
		expect(tokenAlphabet({})).toBe("");
	});
});
