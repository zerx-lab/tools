/**
 * text-binary/lib.test.ts — 文本 ↔ 二进制串 互转测试
 *
 * 覆盖:
 * - happy: ASCII / 中文 / emoji
 * - 边界: 空串 / 自定义分隔符 / 无分隔输入 / 多种空白混合
 * - 异常: 非 0/1 字符 / 长度不对齐 / 非法 UTF-8 序列
 * - 大输入: 10k 字符
 * - 互逆: text → binary → text 还原
 */

import { describe, it, expect } from "vitest";
import { textToBinary, binaryToText } from "./lib";

describe("textToBinary", () => {
	it("空字符串 → 空字符串", () => {
		expect(textToBinary("")).toBe("");
	});

	it("ASCII 单字符", () => {
		expect(textToBinary("a")).toBe("01100001");
		expect(textToBinary("A")).toBe("01000001");
		expect(textToBinary("0")).toBe("00110000");
	});

	it("ASCII 多字符 (默认空格分隔)", () => {
		expect(textToBinary("ab")).toBe("01100001 01100010");
		expect(textToBinary("abc")).toBe("01100001 01100010 01100011");
	});

	it("中文 (UTF-8 多字节展开)", () => {
		// "中" UTF-8 = E4 B8 AD = 11100100 10111000 10101101
		expect(textToBinary("中")).toBe("11100100 10111000 10101101");
	});

	it("emoji (4 字节)", () => {
		// 😀 UTF-8 = F0 9F 98 80
		expect(textToBinary("😀")).toBe("11110000 10011111 10011000 10000000");
	});

	it("自定义分隔符", () => {
		expect(textToBinary("ab", "")).toBe("0110000101100010");
		expect(textToBinary("ab", "-")).toBe("01100001-01100010");
		expect(textToBinary("ab", " | ")).toBe("01100001 | 01100010");
	});

	it("非字符串输入抛错", () => {
		expect(() => textToBinary(123 as unknown as string)).toThrow(TypeError);
		expect(() => textToBinary("a", 1 as unknown as string)).toThrow(TypeError);
	});
});

describe("binaryToText", () => {
	it("空串 / 全空白 → 空串", () => {
		expect(binaryToText("")).toBe("");
		expect(binaryToText("   \n\t  ")).toBe("");
	});

	it("解码空格分隔的二进制", () => {
		expect(binaryToText("01100001 01100010")).toBe("ab");
	});

	it("解码无分隔的连续二进制", () => {
		expect(binaryToText("0110000101100010")).toBe("ab");
	});

	it("容忍多种空白分隔", () => {
		expect(binaryToText("01100001\t01100010\n01100011")).toBe("abc");
		expect(binaryToText("01100001 - - 01100010".replace(/-/g, " "))).toBe("ab");
	});

	it("解码中文 (多字节 UTF-8)", () => {
		expect(binaryToText("11100100 10111000 10101101")).toBe("中");
	});

	it("解码 emoji", () => {
		expect(binaryToText("11110000 10011111 10011000 10000000")).toBe("😀");
	});

	it("含非 0/1 字符抛错并指出位置", () => {
		expect(() => binaryToText("01100001 0X100010")).toThrow(/非法二进制字符/);
		expect(() => binaryToText("01102000")).toThrow(/位置/);
	});

	it("长度不是 8 的倍数抛错", () => {
		expect(() => binaryToText("0110000")).toThrow(/不是 8 的倍数/);
		expect(() => binaryToText("01100001 0110001")).toThrow(/不是 8 的倍数/);
	});

	it("非法 UTF-8 字节序列抛错", () => {
		// 0xC0 0x80 是过长编码 / 非法序列
		expect(() => binaryToText("11000000 10000000")).toThrow(/UTF-8/);
		// 单独的 continuation 字节
		expect(() => binaryToText("10000000")).toThrow(/UTF-8/);
	});

	it("非字符串输入抛错", () => {
		expect(() => binaryToText(null as unknown as string)).toThrow(TypeError);
	});
});

describe("text ↔ binary 互逆性", () => {
	it("ASCII 互逆", () => {
		const text = "Hello, World!";
		expect(binaryToText(textToBinary(text))).toBe(text);
	});

	it("中文 + emoji 互逆", () => {
		const text = "你好 😀 🌍 中文";
		expect(binaryToText(textToBinary(text))).toBe(text);
	});

	it("特殊字符互逆", () => {
		const text = "\t\n\r\0~`!@#$%^&*()";
		expect(binaryToText(textToBinary(text))).toBe(text);
	});

	it("自定义分隔符互逆", () => {
		const text = "abc 中";
		const bin = textToBinary(text, "|");
		expect(bin).toContain("|");
		// binaryToText 不识别 | 作为分隔符, 需要先替换为空白
		expect(binaryToText(bin.replace(/\|/g, " "))).toBe(text);
	});

	it("大输入 (10k 字符) 互逆", () => {
		const text = "中文测试 ABC 123 ".repeat(625); // ~10k 字符
		expect(binaryToText(textToBinary(text))).toBe(text);
	});
});
