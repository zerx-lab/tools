/**
 * base64-string/lib.test.ts — Base64 字符串编/解码测试
 *
 * 覆盖:
 * - happy: ASCII / 中文 / emoji
 * - 边界: 空串 / 单字符 / url-safe / 缺失 padding / 含换行
 * - 异常: 非法字符 / 长度异常
 * - 大输入: 1 MB 文本
 * - 互逆: encode → decode 还原
 */

import { describe, it, expect } from "vitest";
import { encodeBase64, decodeBase64, isValidBase64 } from "./lib";

describe("encodeBase64", () => {
	it("空字符串 → 空字符串", () => {
		expect(encodeBase64("")).toBe("");
	});

	it("ASCII 文本", () => {
		expect(encodeBase64("hello")).toBe("aGVsbG8=");
	});

	it("中文 (UTF-8 多字节)", () => {
		expect(encodeBase64("中文")).toBe("5Lit5paH");
	});

	it("emoji (代理对)", () => {
		expect(encodeBase64("😀")).toBe("8J+YgA==");
	});

	it("url-safe 模式: 替换 + / 并去除 padding", () => {
		// "??" 编码为 "Pz8=", url-safe 应为 "Pz8" (无 padding)
		expect(encodeBase64("??", true)).toBe("Pz8");
		// 含 + 字符的输入 → url-safe 输出不应出现 +
		const safe = encodeBase64("\xfb", true);
		expect(safe).not.toMatch(/[+/=]/);
	});

	it("非字符串输入抛错", () => {
		expect(() =>
			encodeBase64(123 as unknown as string),
		).toThrow(TypeError);
	});
});

describe("decodeBase64", () => {
	it("空字符串 → 空字符串", () => {
		expect(decodeBase64("")).toBe("");
	});

	it("解码 ASCII", () => {
		expect(decodeBase64("aGVsbG8=")).toBe("hello");
	});

	it("解码中文", () => {
		expect(decodeBase64("5Lit5paH")).toBe("中文");
	});

	it("自动补齐缺失的 padding", () => {
		// "abc" → "YWJj"; "ab" → "YWI=" 去掉 padding 为 "YWI"
		expect(decodeBase64("YWI")).toBe("ab");
		expect(decodeBase64("YQ")).toBe("a");
	});

	it("识别 url-safe 字符 (- _)", () => {
		// "??" 标准编码 "Pz8=" → url-safe "Pz8"
		expect(decodeBase64("Pz8")).toBe("??");
		// 构造一个含 - 与 _ 的 url-safe 串: "<<?>>" 编码标准为 "PDw/Pj4="
		const original = "<<?>>";
		const stdEncoded = "PDw/Pj4=";
		const urlSafe = stdEncoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
		expect(decodeBase64(urlSafe)).toBe(original);
	});

	it("忽略空白字符 (换行 / 空格)", () => {
		expect(decodeBase64("aGVs\nbG8=")).toBe("hello");
		expect(decodeBase64("  aGVsbG8=  ")).toBe("hello");
	});

	it("非法字符抛错", () => {
		expect(() => decodeBase64("a?b!")).toThrow(/非法 Base64/);
	});

	it("长度异常 (mod 4 === 1) 抛错", () => {
		expect(() => decodeBase64("abcde")).toThrow(/不是 4 的倍数/);
	});
});

describe("isValidBase64", () => {
	it("空串视为合法", () => {
		expect(isValidBase64("")).toBe(true);
	});

	it("标准 Base64 合法", () => {
		expect(isValidBase64("aGVsbG8=")).toBe(true);
		expect(isValidBase64("YWJj")).toBe(true);
	});

	it("url-safe 合法", () => {
		expect(isValidBase64("Pz8")).toBe(true);
		expect(isValidBase64("a-b_c-d_")).toBe(true);
	});

	it("含非法字符返回 false", () => {
		expect(isValidBase64("a?b!")).toBe(false);
		expect(isValidBase64("中文")).toBe(false);
	});

	it("长度不对齐返回 false", () => {
		expect(isValidBase64("abcde")).toBe(false);
	});

	it("非字符串输入返回 false", () => {
		expect(isValidBase64(null as unknown as string)).toBe(false);
		expect(isValidBase64(undefined as unknown as string)).toBe(false);
	});
});

describe("encode ↔ decode 互逆性", () => {
	it("ASCII 互逆", () => {
		const text = "The quick brown fox jumps over the lazy dog 0123456789";
		expect(decodeBase64(encodeBase64(text))).toBe(text);
	});

	it("中文 + emoji 互逆", () => {
		const text = "你好, 世界! 🌍🚀✨";
		expect(decodeBase64(encodeBase64(text))).toBe(text);
	});

	it("url-safe 模式互逆", () => {
		const text = "subjects?ids=1+2+3&filter=foo/bar";
		const encoded = encodeBase64(text, true);
		expect(encoded).not.toMatch(/[+/=]/);
		expect(decodeBase64(encoded)).toBe(text);
	});

	it("大输入 (1 MB) 互逆", () => {
		const big = "A".repeat(1024 * 1024);
		const encoded = encodeBase64(big);
		expect(decodeBase64(encoded)).toBe(big);
	});

	it("各种特殊字符互逆", () => {
		const text = "\t\n\r\0\x7f\u00ff~`!@#$%^&*()_+-={}[]|\\:;\"'<>,.?/";
		expect(decodeBase64(encodeBase64(text))).toBe(text);
	});
});
