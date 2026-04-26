/**
 * url-encode/lib.test.ts — URL 编/解码测试
 *
 * 覆盖:
 * - happy: ASCII / 中文 / 特殊字符
 * - 边界: 空串 / + 转空格 / 两种 mode
 * - 异常: 截断的 UTF-8 / 非法十六进制
 * - 大输入: 1 MB 文本
 * - 互逆: encode → decode 还原
 */

import { describe, it, expect } from "vitest";
import { encodeUrl, decodeUrl, isValidEncodedUrl } from "./lib";

describe("encodeUrl", () => {
	it("空字符串 → 空字符串", () => {
		expect(encodeUrl("", "component")).toBe("");
		expect(encodeUrl("", "full")).toBe("");
	});

	it("component 模式: 编码所有保留字符", () => {
		expect(encodeUrl("a b&c=d", "component")).toBe("a%20b%26c%3Dd");
		expect(encodeUrl("https://x.com/", "component")).toBe(
			"https%3A%2F%2Fx.com%2F",
		);
	});

	it("full 模式: 保留 URL 结构字符", () => {
		expect(encodeUrl("a b&c=d", "full")).toBe("a%20b&c=d");
		expect(encodeUrl("https://x.com/?q=1", "full")).toBe(
			"https://x.com/?q=1",
		);
	});

	it("中文 (UTF-8 多字节)", () => {
		expect(encodeUrl("中文", "component")).toBe("%E4%B8%AD%E6%96%87");
	});

	it("emoji (代理对)", () => {
		expect(encodeUrl("😀", "component")).toBe("%F0%9F%98%80");
	});

	it("非字符串输入抛错", () => {
		expect(() =>
			encodeUrl(123 as unknown as string, "component"),
		).toThrow(TypeError);
	});

	it("孤立代理对抛错", () => {
		// "\uD800" 是孤立的高代理 (没有后续低代理), encodeURIComponent 会抛 URIError
		expect(() => encodeUrl("\uD800", "component")).toThrow(/URL 编码失败/);
	});
});

describe("decodeUrl", () => {
	it("空字符串 → 空字符串", () => {
		expect(decodeUrl("")).toBe("");
	});

	it("解码 %XX 序列", () => {
		expect(decodeUrl("a%20b%26c%3Dd")).toBe("a b&c=d");
	});

	it("解码 UTF-8 多字节", () => {
		expect(decodeUrl("%E4%B8%AD%E6%96%87")).toBe("中文");
	});

	it("+ 视作空格 (表单语义)", () => {
		expect(decodeUrl("a+b+c")).toBe("a b c");
		expect(decodeUrl("hello+world%21")).toBe("hello world!");
	});

	it("不含特殊字符的字符串原样返回", () => {
		expect(decodeUrl("hello")).toBe("hello");
	});

	it("截断的 UTF-8 序列抛错并带位置信息", () => {
		expect(() => decodeUrl("%E4%B8")).toThrow(/URL 解码失败/);
		expect(() => decodeUrl("%E4%B8")).toThrow(/位置/);
	});

	it("非法十六进制字符抛错", () => {
		expect(() => decodeUrl("a%ZZ")).toThrow(/URL 解码失败/);
	});

	it("% 后字符不足抛错", () => {
		expect(() => decodeUrl("abc%")).toThrow(/URL 解码失败/);
		expect(() => decodeUrl("abc%A")).toThrow(/URL 解码失败/);
	});

	it("非字符串输入抛错", () => {
		expect(() =>
			decodeUrl(123 as unknown as string),
		).toThrow(TypeError);
	});
});

describe("isValidEncodedUrl", () => {
	it("空串视为合法", () => {
		expect(isValidEncodedUrl("")).toBe(true);
	});

	it("合法编码返回 true", () => {
		expect(isValidEncodedUrl("a%20b")).toBe(true);
		expect(isValidEncodedUrl("%E4%B8%AD%E6%96%87")).toBe(true);
		expect(isValidEncodedUrl("hello")).toBe(true);
	});

	it("截断的 UTF-8 序列返回 false", () => {
		expect(isValidEncodedUrl("%E4%B8")).toBe(false);
	});

	it("非法十六进制返回 false", () => {
		expect(isValidEncodedUrl("a%ZZ")).toBe(false);
		expect(isValidEncodedUrl("abc%")).toBe(false);
	});

	it("非字符串返回 false", () => {
		expect(isValidEncodedUrl(null as unknown as string)).toBe(false);
		expect(isValidEncodedUrl(undefined as unknown as string)).toBe(false);
	});
});

describe("encode ↔ decode 互逆性", () => {
	it("component 模式 ASCII 互逆", () => {
		const text = "key=value&foo=bar baz#frag";
		expect(decodeUrl(encodeUrl(text, "component"))).toBe(text);
	});

	it("component 模式中文互逆", () => {
		const text = "搜索词=你好&页码=1";
		expect(decodeUrl(encodeUrl(text, "component"))).toBe(text);
	});

	it("full 模式互逆 (保留结构)", () => {
		const text = "https://x.com/path?q=hello world";
		// full 模式保留 URL 结构字符 (: / ? = 等), 仅对空格之类做编码
		const encoded = encodeUrl(text, "full");
		expect(encoded).toBe("https://x.com/path?q=hello%20world");
		// 解码回原文
		expect(decodeUrl(encoded)).toBe(text);
	});

	it("emoji 互逆", () => {
		const text = "🚀✨🌍 中文 mixed";
		expect(decodeUrl(encodeUrl(text, "component"))).toBe(text);
	});

	it("大输入 (1 MB) 互逆", () => {
		const big = "中".repeat(1024 * 256); // ~ 768 KB UTF-8
		const encoded = encodeUrl(big, "component");
		expect(decodeUrl(encoded)).toBe(big);
	});
});
