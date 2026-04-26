/**
 * password-strength/lib.test — 密码强度评估测试
 *
 * 测试覆盖:
 * - 空密码返回全 0 + "极弱"
 * - 字符集大小随字符类型增加
 * - 熵计算公式 (length * log2(charsetSize))
 * - score 阈值边界
 * - 破解时间分级显示
 * - Unicode 字符 (中文 / Emoji) 按码点计 length
 */

import { describe, it, expect } from "vitest";
import { analyzePassword } from "./lib";

describe("password-strength/lib", () => {
	/* ─── 1. 空密码 ─── */
	it("空密码返回全 0 + 极弱", () => {
		const r = analyzePassword("");
		expect(r.length).toBe(0);
		expect(r.charsetSize).toBe(0);
		expect(r.entropyBits).toBe(0);
		expect(r.score).toBe(0);
		expect(r.scoreLabel).toBe("极弱");
		expect(r.crackTimeSeconds).toBe(0);
		expect(r.crackTimeDisplay).toBe("瞬间");
	});

	/* ─── 2. 字符集大小 ─── */
	it("纯数字 charsetSize=10", () => {
		const r = analyzePassword("12345678");
		expect(r.charsetSize).toBe(10);
		expect(r.length).toBe(8);
	});

	it("纯小写 charsetSize=26", () => {
		const r = analyzePassword("abcdefgh");
		expect(r.charsetSize).toBe(26);
	});

	it("小写 + 大写 charsetSize=52", () => {
		const r = analyzePassword("abcDEF");
		expect(r.charsetSize).toBe(52);
	});

	it("小写 + 大写 + 数字 charsetSize=62", () => {
		const r = analyzePassword("abcDEF123");
		expect(r.charsetSize).toBe(62);
	});

	it("小写 + 大写 + 数字 + 符号 charsetSize=94", () => {
		const r = analyzePassword("abcDEF123!@#");
		expect(r.charsetSize).toBe(26 + 26 + 10 + 32);
	});

	it("含中文时 charsetSize 加上 100 估计值", () => {
		// 仅中文: charsetSize = 100
		const r1 = analyzePassword("你好世界");
		expect(r1.charsetSize).toBe(100);
		expect(r1.length).toBe(4);

		// 中文 + 小写字母: 100 + 26 = 126
		const r2 = analyzePassword("你好abc");
		expect(r2.charsetSize).toBe(126);
	});

	/* ─── 3. 熵公式 ─── */
	it("熵 = length * log2(charsetSize)", () => {
		const r = analyzePassword("12345678"); // 8 * log2(10)
		const expected = 8 * Math.log2(10);
		expect(r.entropyBits).toBeCloseTo(expected, 5);
	});

	it("纯小写 8 位熵约 37.6 bits", () => {
		const r = analyzePassword("abcdefgh"); // 8 * log2(26) ≈ 37.6
		expect(r.entropyBits).toBeCloseTo(8 * Math.log2(26), 5);
	});

	/* ─── 4. score 阈值 ─── */
	it("纯数字 6 位 → 极弱 (score=0)", () => {
		// 6 * log2(10) ≈ 19.93 < 28
		const r = analyzePassword("123456");
		expect(r.score).toBe(0);
		expect(r.scoreLabel).toBe("极弱");
	});

	it("纯数字 9 位 → 弱 (score=1)", () => {
		// 9 * log2(10) ≈ 29.9, 在 [28, 36)
		const r = analyzePassword("123456789");
		expect(r.score).toBe(1);
		expect(r.scoreLabel).toBe("弱");
	});

	it("小写 8 位 → 中 (score=2)", () => {
		// 8 * log2(26) ≈ 37.6, 在 [36, 60)
		const r = analyzePassword("abcdefgh");
		expect(r.score).toBe(2);
		expect(r.scoreLabel).toBe("中");
	});

	it("小写 + 大写 + 数字 12 位 → 强 (score=3)", () => {
		// 12 * log2(62) ≈ 71.45, 在 [60, 128)
		const r = analyzePassword("aB3aB3aB3aB3");
		expect(r.score).toBe(3);
		expect(r.scoreLabel).toBe("强");
	});

	it("全字符集 24 位 → 极强 (score=4)", () => {
		// 24 * log2(95) ≈ 157.6, >= 128
		const r = analyzePassword("aB3!aB3!aB3!aB3!aB3!aB3!");
		expect(r.score).toBe(4);
		expect(r.scoreLabel).toBe("极强");
	});

	/* ─── 5. 破解时间 ─── */
	it("crackTimeSeconds 与熵指数相关", () => {
		const r = analyzePassword("123456");
		// 2^(19.93-1) / 1e10 ≈ 5e-5 秒
		expect(r.crackTimeSeconds).toBeGreaterThan(0);
		expect(r.crackTimeSeconds).toBeLessThan(1);
	});

	it("crackTimeDisplay 极强密码显示为亿年级", () => {
		const r = analyzePassword("aB3!aB3!aB3!aB3!aB3!aB3!aB3!aB3!");
		// 32 * log2(95) ≈ 210 bits, 远超 1e9 年
		expect(r.crackTimeDisplay).toContain("亿年");
	});

	it("crackTimeDisplay 弱密码显示为毫秒/秒级", () => {
		const r = analyzePassword("12345");
		// 5 * log2(10) ≈ 16.6 bits → 极小, 显示瞬间或毫秒
		expect(["瞬间", "毫秒"].some((s) => r.crackTimeDisplay.includes(s))).toBe(
			true,
		);
	});

	/* ─── 6. Unicode 长度 ─── */
	it("Emoji 按码点计为 1 (而非 UTF-16 的 2)", () => {
		const r = analyzePassword("😀😀😀");
		expect(r.length).toBe(3);
	});

	it("中文按码点计长度", () => {
		const r = analyzePassword("你好世界");
		expect(r.length).toBe(4);
	});

	/* ─── 7. 结构断言 ─── */
	it("返回对象包含全部字段", () => {
		const r = analyzePassword("test");
		expect(r).toHaveProperty("length");
		expect(r).toHaveProperty("charsetSize");
		expect(r).toHaveProperty("entropyBits");
		expect(r).toHaveProperty("score");
		expect(r).toHaveProperty("scoreLabel");
		expect(r).toHaveProperty("crackTimeSeconds");
		expect(r).toHaveProperty("crackTimeDisplay");
	});
});
