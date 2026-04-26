/**
 * hmac/lib.test — HMAC 消息认证码测试
 *
 * 测试覆盖:
 * - RFC 4231 测试向量 (HMAC-SHA256 / SHA512)
 * - HMAC-SHA1 已知向量
 * - hex / base64 两种编码输出
 * - 空 key 与空 message 边界
 * - 不支持的算法抛错
 */

import { describe, it, expect } from "vitest";
import { hmacText } from "./lib";

describe("hmac/lib", () => {
	/* ─── 1. RFC 4231 Test Case 1 ─── */
	// key = 0x0b * 20, data = "Hi There"
	// 这里直接使用 ASCII key "Jefe" / data "what do ya want for nothing?"
	// (RFC 4231 Test Case 2)
	it("HMAC-SHA256 RFC 4231 Test Case 2", () => {
		expect(
			hmacText("what do ya want for nothing?", "Jefe", "sha256"),
		).toBe(
			"5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
		);
	});

	it("HMAC-SHA512 RFC 4231 Test Case 2", () => {
		expect(
			hmacText("what do ya want for nothing?", "Jefe", "sha512"),
		).toBe(
			"164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737",
		);
	});

	/* ─── 2. HMAC-SHA1 已知向量 ─── */
	it("HMAC-SHA1('what do ya want for nothing?', 'Jefe')", () => {
		expect(
			hmacText("what do ya want for nothing?", "Jefe", "sha1"),
		).toBe("effcdf6ae5eb2fa2d27416d5f184df9c259a7c79");
	});

	/* ─── 3. base64 编码 ─── */
	it("HMAC-SHA256 base64 输出与 hex 等价", () => {
		// hex: 5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843
		// base64: W9zBRr9gdU5qBCQmCJV1x1oAPwidJzmDnexYuWTsOEM=
		expect(
			hmacText("what do ya want for nothing?", "Jefe", "sha256", "base64"),
		).toBe("W9zBRr9gdU5qBCQmCJV1x1oAPwidJzmDnexYuWTsOEM=");
	});

	/* ─── 4. 空输入 ─── */
	it("空 message 与空 key 仍能正常计算", () => {
		// HMAC-SHA256("", "") 已知向量
		expect(hmacText("", "", "sha256")).toBe(
			"b613679a0814d9ec772f95d778c35fc5ff1697c493715653c6c712144292c5ad",
		);
	});

	/* ─── 5. UTF-8 中文 key 与 message ─── */
	it("中文 key 与 message 按 UTF-8 字节计算", () => {
		const out = hmacText("你好", "密钥", "sha256");
		// 输出长度固定 64 hex 字符 (32 字节)
		expect(out).toHaveLength(64);
		expect(/^[0-9a-f]+$/.test(out)).toBe(true);
	});

	/* ─── 6. 异常 ─── */
	it("不支持的算法抛错", () => {
		expect(() =>
			hmacText("hi", "k", "md5" as unknown as "sha1"),
		).toThrow();
	});
});
