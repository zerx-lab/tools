/**
 * safelink/lib.test.ts — Outlook / ATP / Proofpoint safelink 解码测试
 *
 * 覆盖:
 * - Outlook safelink 解码
 * - ATP safelink 解码
 * - Proofpoint v2 / v3 解码
 * - Mimecast / Symantec 基础解码
 * - 非 safelink 透传
 * - isSafelink 主机识别
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import { decodeSafelink, isSafelink } from "./lib";

describe("isSafelink", () => {
	it("Outlook safelink 主机识别", () => {
		expect(
			isSafelink(
				"https://nam01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fx",
			),
		).toBe(true);
	});

	it("ATP outlook 主机识别", () => {
		expect(
			isSafelink("https://example.atp.outlook.com/?url=https%3A%2F%2Fa.com"),
		).toBe(true);
	});

	it("Proofpoint v2 主机识别", () => {
		expect(
			isSafelink(
				"https://urldefense.proofpoint.com/v2/url?u=https-3A__example.com_x&d=&c=",
			),
		).toBe(true);
	});

	it("Proofpoint v3 主机识别", () => {
		expect(
			isSafelink(
				"https://urldefense.com/v3/__https://example.com/x__;!!XXX!YYY$",
			),
		).toBe(true);
	});

	it("Mimecast 主机识别", () => {
		expect(
			isSafelink(
				"https://protect-eu.mimecast.com/s/abc?url=https%3A%2F%2Fa.com",
			),
		).toBe(true);
	});

	it("普通 URL 返回 false", () => {
		expect(isSafelink("https://example.com/foo")).toBe(false);
	});

	it("非法 URL 返回 false", () => {
		expect(isSafelink("not a url")).toBe(false);
	});

	it("空串返回 false", () => {
		expect(isSafelink("")).toBe(false);
		expect(isSafelink("   ")).toBe(false);
	});

	it("非字符串输入返回 false", () => {
		expect(isSafelink(123 as unknown as string)).toBe(false);
		expect(isSafelink(null as unknown as string)).toBe(false);
	});
});

describe("decodeSafelink — Outlook / ATP", () => {
	it("Outlook safelink 解码", () => {
		const wrapped =
			"https://nam01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fpath%3Fa%3D1&data=02%7C01%7C&sdata=xxx&reserved=0";
		expect(decodeSafelink(wrapped)).toBe("https://example.com/path?a=1");
	});

	it("ATP outlook 解码", () => {
		const wrapped =
			"https://example.atp.outlook.com/?url=https%3A%2F%2Fa.com%2Fb&data=xxx";
		expect(decodeSafelink(wrapped)).toBe("https://a.com/b");
	});

	it("缺 url 参数 → 返回原 input", () => {
		const wrapped =
			"https://nam01.safelinks.protection.outlook.com/?data=xxx";
		expect(decodeSafelink(wrapped)).toBe(wrapped);
	});

	it("含中文的 URL 解码", () => {
		const wrapped =
			"https://nam01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fa.com%2F%E4%B8%AD%E6%96%87";
		expect(decodeSafelink(wrapped)).toBe("https://a.com/中文");
	});
});

describe("decodeSafelink — Proofpoint", () => {
	it("Proofpoint v2 解码 (- → %, _ → /)", () => {
		// "https://example.com/x" 编码: "https-3A__example.com_x"
		// - → %, _ → / ⇒ "https%3A//example.com/x" → decodeURIComponent ⇒ "https://example.com/x"
		const wrapped =
			"https://urldefense.proofpoint.com/v2/url?u=https-3A__example.com_x&d=&c=";
		expect(decodeSafelink(wrapped)).toBe("https://example.com/x");
	});

	it("Proofpoint v3 路径解码", () => {
		const wrapped =
			"https://urldefense.com/v3/__https://example.com/x__;!!XXX!YYY$";
		const r = decodeSafelink(wrapped);
		expect(r).toBe("https://example.com/x");
	});

	it("Proofpoint 缺 u 参数 + 无 v3 → 返回原 input", () => {
		const wrapped = "https://urldefense.proofpoint.com/v2/url?other=1";
		expect(decodeSafelink(wrapped)).toBe(wrapped);
	});
});

describe("decodeSafelink — Mimecast / Symantec", () => {
	it("Mimecast url 参数解码", () => {
		const wrapped =
			"https://protect-eu.mimecast.com/s/abc?url=https%3A%2F%2Fa.com%2Fb";
		expect(decodeSafelink(wrapped)).toBe("https://a.com/b");
	});

	it("Symantec clicktime url 参数解码", () => {
		const wrapped =
			"https://clicktime.symantec.com/abc?url=https%3A%2F%2Fa.com%2Fc";
		expect(decodeSafelink(wrapped)).toBe("https://a.com/c");
	});
});

describe("decodeSafelink — 透传与异常", () => {
	it("普通 URL 透传不变", () => {
		expect(decodeSafelink("https://example.com/foo")).toBe(
			"https://example.com/foo",
		);
	});

	it("非法 URL 返回原 input", () => {
		expect(decodeSafelink("not a url")).toBe("not a url");
	});

	it("空串返回原 input", () => {
		expect(decodeSafelink("")).toBe("");
	});

	it("非字符串输入返回空串", () => {
		expect(decodeSafelink(123 as unknown as string)).toBe("");
	});
});
