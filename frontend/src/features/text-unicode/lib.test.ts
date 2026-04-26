/**
 * text-unicode/lib.test.ts — 文本 ↔ Unicode 序列 互转测试
 *
 * 覆盖:
 * - happy: ASCII / 中文 / emoji
 * - 边界: 空串 / 三种格式 / BMP 与超 BMP
 * - 异常: 非法码点保持原样 / 非字符串抛错
 * - 大输入: 5k 字符
 * - 互逆: text → unicode → text 还原
 */

import { describe, it, expect } from "vitest";
import { textToUnicode, unicodeToText } from "./lib";

describe("textToUnicode", () => {
	it("空字符串 → 空字符串", () => {
		expect(textToUnicode("", "u")).toBe("");
		expect(textToUnicode("", "hex")).toBe("");
		expect(textToUnicode("", "decimal")).toBe("");
	});

	it("u 格式: ASCII", () => {
		expect(textToUnicode("ab", "u")).toBe("\\u0061\\u0062");
	});

	it("u 格式: 中文 (BMP)", () => {
		expect(textToUnicode("中文", "u")).toBe("\\u4e2d\\u6587");
	});

	it("u 格式: emoji 使用 \\u{XXXXX}", () => {
		// 😀 = U+1F600, 超出 BMP
		expect(textToUnicode("😀", "u")).toBe("\\u{1f600}");
	});

	it("hex 格式: 0xXXXX 空格分隔, 大写", () => {
		expect(textToUnicode("中文", "hex")).toBe("0x4E2D 0x6587");
		expect(textToUnicode("a", "hex")).toBe("0x61");
	});

	it("decimal 格式: 十进制空格分隔", () => {
		expect(textToUnicode("中文", "decimal")).toBe("20013 25991");
		expect(textToUnicode("ab", "decimal")).toBe("97 98");
	});

	it("emoji 在三种格式下码点一致", () => {
		expect(textToUnicode("😀", "hex")).toBe("0x1F600");
		expect(textToUnicode("😀", "decimal")).toBe("128512");
	});

	it("非字符串输入抛错", () => {
		expect(() =>
			textToUnicode(123 as unknown as string, "u"),
		).toThrow(TypeError);
	});
});

describe("unicodeToText", () => {
	it("空字符串 → 空字符串", () => {
		expect(unicodeToText("")).toBe("");
	});

	it("解码 \\uXXXX (BMP)", () => {
		expect(unicodeToText("\\u4e2d\\u6587")).toBe("中文");
		expect(unicodeToText("\\u0061\\u0062")).toBe("ab");
	});

	it("解码 \\u{XXXXX} (超出 BMP)", () => {
		expect(unicodeToText("\\u{1f600}")).toBe("😀");
		expect(unicodeToText("\\u{1F600}")).toBe("😀");
	});

	it("解码 0xXXXX 前缀格式", () => {
		expect(unicodeToText("0x4E2D 0x6587")).toBe("中 文");
		expect(unicodeToText("0X61")).toBe("a");
	});

	it("混合普通字符与转义序列", () => {
		expect(unicodeToText("hi \\u4e2d!")).toBe("hi 中!");
		expect(unicodeToText("prefix-\\u{1f600}-suffix")).toBe("prefix-😀-suffix");
	});

	it("无转义序列时原样返回", () => {
		expect(unicodeToText("hello world")).toBe("hello world");
		expect(unicodeToText("中文")).toBe("中文");
	});

	it("非法码点保持原样 (越界)", () => {
		// 0x110000 超出 Unicode 范围
		expect(unicodeToText("\\u{110000}")).toBe("\\u{110000}");
	});

	it("非法码点保持原样 (代理区)", () => {
		expect(unicodeToText("\\uD800")).toBe("\\uD800");
		expect(unicodeToText("\\u{D800}")).toBe("\\u{D800}");
	});

	it("\\u 后不足 4 位 hex 时保持原样", () => {
		// 注意: "\\u41" 不会被识别为 \uXXXX (需要 4 位), 也不会被识别为 0xXX
		expect(unicodeToText("\\u41")).toBe("\\u41");
	});

	it("非字符串输入抛错", () => {
		expect(() =>
			unicodeToText(null as unknown as string),
		).toThrow(TypeError);
	});
});

describe("text ↔ unicode 互逆性", () => {
	it("u 格式 ASCII 互逆", () => {
		const text = "Hello";
		expect(unicodeToText(textToUnicode(text, "u"))).toBe(text);
	});

	it("u 格式中文互逆", () => {
		const text = "你好世界";
		expect(unicodeToText(textToUnicode(text, "u"))).toBe(text);
	});

	it("u 格式 emoji 互逆", () => {
		const text = "🚀✨🌍";
		expect(unicodeToText(textToUnicode(text, "u"))).toBe(text);
	});

	it("hex 格式互逆", () => {
		const text = "中文 ABC";
		// hex 输出形如 "0x... 0x... 0x...", 解码时 0xXX 之间的空格保留
		// 只验证码点能还原 (中间空格部分会保持原样)
		const encoded = textToUnicode(text, "hex");
		const decoded = unicodeToText(encoded);
		// 解码后空格保持; 把空格剥掉再对比文本部分
		expect(decoded.replace(/ /g, "")).toBe(text.replace(/ /g, ""));
	});

	it("decimal 格式不可逆 (因为没有前缀, 仅做单向校验)", () => {
		// decimal 输出仅是数字, 没有标记, 无法被 unicodeToText 识别
		// 这是预期行为, 这里只验证编码侧能产出预期形态
		const encoded = textToUnicode("ab", "decimal");
		expect(encoded).toBe("97 98");
		// 解码端不识别裸数字, 原样返回
		expect(unicodeToText(encoded)).toBe(encoded);
	});

	it("混合 BMP 与超 BMP 互逆", () => {
		const text = "中文😀abc🌍";
		expect(unicodeToText(textToUnicode(text, "u"))).toBe(text);
	});

	it("大输入 (5k 字符) 互逆", () => {
		const text = "中文 ABC 😀 ".repeat(500);
		expect(unicodeToText(textToUnicode(text, "u"))).toBe(text);
	});
});
