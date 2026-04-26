/**
 * jwt/lib.test — JWT 解析与 HS256 验签测试
 *
 * 测试覆盖:
 * - 用 @noble/hashes 手动构造 HS256 token (避开 jose SignJWT 在 jsdom 下的
 *   multi-realm Uint8Array 检查问题), 再用 parseJwt 解析回原 payload
 * - 非法 token (段数错 / 空 / 非字符串) 抛错
 * - formatJwt 输出带缩进的 JSON 字符串
 * - verifyJwtHS256 正确密钥返回 true, 错误密钥返回 false
 * - 过期 token 验签返回 false (不抛错)
 *
 * 设计说明:
 * - jose 的 SignJWT 在 vitest jsdom 环境下会因 jsdom 与 node realm 的
 *   Uint8Array 不一致触发 "payload must be an instance of Uint8Array" 报错.
 * - 手动构造 token 仅依赖 noble/hashes (HMAC-SHA256) 与 base64url 编码,
 *   完全跳过 jose 的写路径, 同时 jose 的解析与验签 (decodeJwt /
 *   decodeProtectedHeader / jwtVerify) 在读路径上不受该问题影响.
 */

import { describe, it, expect } from "vitest";
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { fromUint8Array } from "js-base64";
import { parseJwt, formatJwt, verifyJwtHS256 } from "./lib";
import { textToBytes } from "../../lib/toolkit";

/* ═══════════════════════════════════════════════════════════════
   辅助函数: 手动签发 HS256 JWT
   ═══════════════════════════════════════════════════════════════ */

/**
 * base64url 编码 (无 padding) 一个对象的 JSON 字符串
 */
const b64uJson = (obj: object): string => {
	return fromUint8Array(textToBytes(JSON.stringify(obj)), true);
};

/**
 * base64url 编码字节数组 (无 padding)
 */
const b64uBytes = (bytes: Uint8Array): string => {
	return fromUint8Array(bytes, true);
};

/**
 * 用 HS256 算法签发一个紧凑序列化的 JWT token
 *
 * 流程:
 * 1. base64url(header) + "." + base64url(payload) → signing input
 * 2. signature = HMAC-SHA256(secret, signing input)
 * 3. 拼接成 header.payload.signature
 *
 * 不使用 jose 的 SignJWT, 完全绕开 multi-realm Uint8Array 问题.
 */
const signHS256 = (
	payload: Record<string, unknown>,
	secret: string,
	options?: { expSecondsFromNow?: number; issuedAt?: number },
): string => {
	const now = Math.floor(Date.now() / 1000);
	const finalPayload: Record<string, unknown> = { ...payload };
	finalPayload.iat = options?.issuedAt ?? now;
	if (options?.expSecondsFromNow !== undefined) {
		finalPayload.exp = now + options.expSecondsFromNow;
	}

	const headerSeg = b64uJson({ alg: "HS256", typ: "JWT" });
	const payloadSeg = b64uJson(finalPayload);
	const signingInput = `${headerSeg}.${payloadSeg}`;

	// noble v2 hmac 接收 (hash, key, message), 这里通过 unknown 转一层规避
	// CHash 类型外泄 — 与 hmac/lib.ts 的处理保持一致
	const sig = (
		hmac as unknown as (
			h: unknown,
			k: Uint8Array,
			m: Uint8Array,
		) => Uint8Array
	)(sha256, textToBytes(secret), textToBytes(signingInput));

	const sigSeg = b64uBytes(sig);
	return `${signingInput}.${sigSeg}`;
};

describe("jwt/lib", () => {
	/* ─── 1. parseJwt 基本解析 ─── */
	it("parseJwt 解析出 header / payload / signature", () => {
		const token = signHS256({ sub: "alice", role: "admin" }, "my-secret");
		const parts = parseJwt(token);
		expect(parts.header).toMatchObject({ alg: "HS256", typ: "JWT" });
		expect(parts.payload).toMatchObject({ sub: "alice", role: "admin" });
		expect(parts.signature).toBeTruthy();
		expect(parts.raw).toBe(token);
	});

	it("parseJwt 兼容前后空白", () => {
		const token = signHS256({ sub: "x" }, "k");
		const parts = parseJwt(`  ${token}  `);
		expect(parts.payload).toMatchObject({ sub: "x" });
	});

	/* ─── 2. parseJwt 异常 ─── */
	it("空 token 抛错", () => {
		expect(() => parseJwt("")).toThrow();
		expect(() => parseJwt("   ")).toThrow();
	});

	it("段数错误抛错", () => {
		expect(() => parseJwt("abc.def")).toThrow();
		expect(() => parseJwt("a.b.c.d")).toThrow();
	});

	it("非法 base64url 抛错", () => {
		// 三段都是非法字符 — base64 decode 后非 JSON
		expect(() => parseJwt("!!!.!!!.!!!")).toThrow();
	});

	/* ─── 3. formatJwt ─── */
	it("formatJwt 输出 2 空格缩进的 JSON", () => {
		const token = signHS256({ sub: "alice" }, "k");
		const parts = parseJwt(token);
		const formatted = formatJwt(parts);
		expect(formatted.header).toContain("\n  ");
		expect(formatted.payload).toContain("\n  ");
		expect(formatted.payload).toContain('"sub": "alice"');
		// signature 原样, 不缩进
		expect(formatted.signature).toBe(parts.signature);
	});

	/* ─── 4. verifyJwtHS256 ─── */
	it("正确密钥验签通过", async () => {
		const token = signHS256({ sub: "alice" }, "secret-key");
		expect(await verifyJwtHS256(token, "secret-key")).toBe(true);
	});

	it("错误密钥验签失败", async () => {
		const token = signHS256({ sub: "alice" }, "secret-key");
		expect(await verifyJwtHS256(token, "wrong-key")).toBe(false);
	});

	it("空密钥或空 token 返回 false", async () => {
		const token = signHS256({ sub: "alice" }, "secret-key");
		expect(await verifyJwtHS256(token, "")).toBe(false);
		expect(await verifyJwtHS256("", "secret-key")).toBe(false);
	});

	it("非法 token 验签返回 false 而非抛错", async () => {
		expect(await verifyJwtHS256("not-a-jwt", "any")).toBe(false);
		expect(await verifyJwtHS256("a.b.c", "any")).toBe(false);
	});

	it("过期 token 验签返回 false", async () => {
		// exp 设为 1 秒前
		const token = signHS256({ sub: "alice" }, "k", {
			expSecondsFromNow: -1,
		});
		expect(await verifyJwtHS256(token, "k")).toBe(false);
	});

	/* ─── 5. payload 中 claims 完整保留 ─── */
	it("解析后 payload 保留 iat / exp 等 claims", () => {
		const token = signHS256({ sub: "bob", custom: 123 }, "k", {
			expSecondsFromNow: 60,
		});
		const parts = parseJwt(token);
		const payload = parts.payload as Record<string, unknown>;
		expect(payload.sub).toBe("bob");
		expect(payload.custom).toBe(123);
		expect(typeof payload.iat).toBe("number");
		expect(typeof payload.exp).toBe("number");
	});
});
