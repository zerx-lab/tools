/**
 * basic-auth/lib.test — HTTP Basic Auth header 构建与解析测试
 *
 * 测试覆盖:
 * - RFC 7617 经典示例 (Aladdin / open sesame)
 * - build → parse 回环
 * - 大小写不敏感的前缀解析
 * - 无前缀的纯 base64 兼容
 * - 用户名含 ":" 抛错
 * - 非法输入抛错
 * - UTF-8 中文 user / pass 正确编解码
 */

import { describe, it, expect } from "vitest";
import { buildBasicAuth, parseBasicAuth } from "./lib";

describe("basic-auth/lib", () => {
	/* ─── 1. RFC 7617 经典示例 ─── */
	it("buildBasicAuth(Aladdin, open sesame) 等于 RFC 示例", () => {
		expect(buildBasicAuth("Aladdin", "open sesame")).toBe(
			"Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==",
		);
	});

	it("parseBasicAuth 解析 RFC 示例", () => {
		expect(parseBasicAuth("Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==")).toEqual({
			user: "Aladdin",
			pass: "open sesame",
		});
	});

	/* ─── 2. build → parse 回环 ─── */
	it("build → parse 回环保持原始值", () => {
		const cases: Array<[string, string]> = [
			["alice", "hunter2"],
			["bob", ""],
			["", "only-pass"],
			["user.name+tag@example.com", "p@ss w0rd!"],
		];
		for (const [u, p] of cases) {
			const header = buildBasicAuth(u, p);
			expect(parseBasicAuth(header)).toEqual({ user: u, pass: p });
		}
	});

	/* ─── 3. 解析容错 ─── */
	it("前缀大小写不敏感", () => {
		expect(parseBasicAuth("basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==")).toEqual({
			user: "Aladdin",
			pass: "open sesame",
		});
		expect(parseBasicAuth("BASIC QWxhZGRpbjpvcGVuIHNlc2FtZQ==")).toEqual({
			user: "Aladdin",
			pass: "open sesame",
		});
	});

	it("无前缀的纯 base64 也能解析", () => {
		expect(parseBasicAuth("QWxhZGRpbjpvcGVuIHNlc2FtZQ==")).toEqual({
			user: "Aladdin",
			pass: "open sesame",
		});
	});

	it("前后空白被忽略", () => {
		expect(parseBasicAuth("  Basic   QWxhZGRpbjpvcGVuIHNlc2FtZQ==  ")).toEqual({
			user: "Aladdin",
			pass: "open sesame",
		});
	});

	it("密码含 : 时按第一个 : 切分", () => {
		// user = "u", pass = "a:b:c"
		const header = buildBasicAuth("u", "a:b:c");
		expect(parseBasicAuth(header)).toEqual({ user: "u", pass: "a:b:c" });
	});

	/* ─── 4. 异常 ─── */
	it("用户名含 : 抛错", () => {
		expect(() => buildBasicAuth("a:b", "pass")).toThrow();
	});

	it("空 header 抛错", () => {
		expect(() => parseBasicAuth("")).toThrow();
		expect(() => parseBasicAuth("   ")).toThrow();
	});

	it("仅前缀无内容抛错", () => {
		expect(() => parseBasicAuth("Basic ")).toThrow();
	});

	it("解码后不含 : 抛错", () => {
		// "hello" 的 base64 是 "aGVsbG8=", 不含 ":"
		expect(() => parseBasicAuth("Basic aGVsbG8=")).toThrow();
	});

	/* ─── 5. UTF-8 ─── */
	it("中文 user 与 pass 正确编解码", () => {
		const header = buildBasicAuth("用户", "密码🔐");
		const parsed = parseBasicAuth(header);
		expect(parsed.user).toBe("用户");
		expect(parsed.pass).toBe("密码🔐");
	});
});
