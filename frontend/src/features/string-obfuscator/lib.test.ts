/**
 * string-obfuscator/lib.test — 字符串脱敏测试
 */

import { describe, it, expect } from "vitest";
import { obfuscate } from "./lib";

describe("obfuscate", () => {
	it("默认 keepStart=4 / keepEnd=4 / mask=*", () => {
		// 长度 20, 中间 12 个字符被打码
		const out = obfuscate("abcdefghijklmnopqrst");
		expect(out.startsWith("abcd")).toBe(true);
		expect(out.endsWith("qrst")).toBe(true);
		expect(out).toBe("abcd************qrst");
	});

	it("长度 ≤ keepStart+keepEnd 时全部显示", () => {
		expect(obfuscate("abc")).toBe("abc");
		expect(obfuscate("12345678")).toBe("12345678");
	});

	it("长度恰好等于 keepStart+keepEnd+1 时仅打 1 个字符", () => {
		const out = obfuscate("123456789"); // 长度 9
		expect(out).toBe("1234*6789");
	});

	it("自定义 mask 字符", () => {
		// 长度 14, keepStart=4, keepEnd=4 → 中间 6 字符被打码
		const out = obfuscate("abcdefghijklmn", { mask: "#" });
		expect(out).toBe("abcd######klmn");
	});

	it("自定义 keepStart / keepEnd", () => {
		const out = obfuscate("hello world example", {
			keepStart: 2,
			keepEnd: 3,
			keepSpaces: false,
		});
		expect(out.startsWith("he")).toBe(true);
		expect(out.endsWith("ple")).toBe(true);
		expect(out).toHaveLength("hello world example".length);
	});

	it("keepSpaces=true 保留空白格式 (信用卡号场景)", () => {
		const out = obfuscate("4242 4242 4242 4242", {
			keepStart: 4,
			keepEnd: 4,
			keepSpaces: true,
		});
		expect(out).toBe("4242 **** **** 4242");
	});

	it("keepSpaces=false 中间段全部替换 (含空白)", () => {
		// 长度 19, keepStart=4, keepEnd=4 → 中间 11 字符全部替换 (含空白)
		const out = obfuscate("4242 4242 4242 4242", {
			keepStart: 4,
			keepEnd: 4,
			keepSpaces: false,
		});
		expect(out).toBe("4242" + "*".repeat(11) + "4242");
	});

	it("keepEnd=0 时尾部不保留", () => {
		const out = obfuscate("abcdefghij", {
			keepStart: 2,
			keepEnd: 0,
			keepSpaces: false,
		});
		expect(out).toBe("ab" + "*".repeat(8));
	});

	it("keepStart=0 时首部不保留", () => {
		const out = obfuscate("abcdefghij", {
			keepStart: 0,
			keepEnd: 2,
			keepSpaces: false,
		});
		expect(out).toBe("*".repeat(8) + "ij");
	});

	it("空字符串返回空字符串", () => {
		expect(obfuscate("")).toBe("");
	});

	it("非字符串输入返回空字符串", () => {
		expect(obfuscate(undefined as unknown as string)).toBe("");
	});

	it("非法 keepStart / keepEnd 抛错", () => {
		expect(() => obfuscate("abcdefghij", { keepStart: -1 })).toThrow();
		expect(() => obfuscate("abcdefghij", { keepEnd: -1 })).toThrow();
	});

	it("空 mask 抛错", () => {
		expect(() => obfuscate("abcdefghij", { mask: "" })).toThrow();
	});

	it("邮箱场景: 默认参数", () => {
		const out = obfuscate("user@example.com", {
			keepStart: 2,
			keepEnd: 4,
			keepSpaces: false,
		});
		expect(out.startsWith("us")).toBe(true);
		expect(out.endsWith(".com")).toBe(true);
	});
});
