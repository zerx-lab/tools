/**
 * encryption/lib.test — AES-GCM 文本加解密测试
 *
 * 测试覆盖:
 * - encrypt → decrypt 回环 (明文一致)
 * - 错误密码解密抛错 ("密码错误或数据已损坏")
 * - 同一明文 + 同一密码加密两次结果不同 (salt + IV 随机)
 * - 篡改密文导致解密失败
 * - 空密码抛错
 * - 非法 base64 / 长度过短的 payload 解密抛错
 * - UTF-8 中文 / Emoji 明文支持
 *
 * 注意: webcrypto polyfill 已在 src/test/setup.ts 注入
 */

import { describe, it, expect } from "vitest";
import { encryptText, decryptText } from "./lib";

describe("encryption/lib", () => {
	/* ─── 1. 回环 ─── */
	it("encrypt → decrypt 还原原文", async () => {
		const plain = "hello world";
		const password = "p@ssw0rd";
		const payload = await encryptText(plain, password);
		expect(typeof payload).toBe("string");
		expect(payload.length).toBeGreaterThan(0);
		expect(await decryptText(payload, password)).toBe(plain);
	});

	it("UTF-8 中文与 Emoji 明文正确还原", async () => {
		const plain = "你好, 世界 🌍 — ZTool 加密测试";
		const password = "中文密码🔐";
		const payload = await encryptText(plain, password);
		expect(await decryptText(payload, password)).toBe(plain);
	});

	it("长文本 (>1KB) 加解密一致", async () => {
		const plain = "lorem ipsum ".repeat(200);
		const payload = await encryptText(plain, "k");
		expect(await decryptText(payload, "k")).toBe(plain);
	});

	it("空字符串明文也能加解密", async () => {
		const payload = await encryptText("", "secret");
		expect(await decryptText(payload, "secret")).toBe("");
	});

	/* ─── 2. 随机性 ─── */
	it("同一明文 + 同一密码两次加密结果不同 (salt/IV 随机)", async () => {
		const plain = "same-plaintext";
		const password = "same-password";
		const a = await encryptText(plain, password);
		const b = await encryptText(plain, password);
		expect(a).not.toBe(b);
		// 但都能正确解密
		expect(await decryptText(a, password)).toBe(plain);
		expect(await decryptText(b, password)).toBe(plain);
	});

	/* ─── 3. 错误密码 ─── */
	it("错误密码解密抛中文错误", async () => {
		const payload = await encryptText("secret", "correct-password");
		await expect(decryptText(payload, "wrong-password")).rejects.toThrow(
			"密码错误或数据已损坏",
		);
	});

	it("空密码加密抛错", async () => {
		await expect(encryptText("plain", "")).rejects.toThrow();
	});

	it("空密码解密抛错", async () => {
		const payload = await encryptText("plain", "any");
		await expect(decryptText(payload, "")).rejects.toThrow();
	});

	/* ─── 4. 篡改检测 ─── */
	it("篡改密文 (修改最后一个字符) 解密失败", async () => {
		const payload = await encryptText("hello", "k");
		// 把最后一个 base64 字符替换为另一个合法字符, 触发 GCM 标签校验失败
		const lastChar = payload[payload.length - 1];
		const replaced = lastChar === "A" ? "B" : "A";
		const tampered = payload.slice(0, -1) + replaced;
		await expect(decryptText(tampered, "k")).rejects.toThrow(
			"密码错误或数据已损坏",
		);
	});

	/* ─── 5. 非法 payload ─── */
	it("非 base64 字符串解密抛错", async () => {
		await expect(decryptText("!!!not-base64!!!", "k")).rejects.toThrow(
			"密码错误或数据已损坏",
		);
	});

	it("过短 payload 解密抛错", async () => {
		// 不足 salt(16) + iv(12) + tag(16) = 44 字节的 base64
		await expect(decryptText("YWJj", "k")).rejects.toThrow(
			"密码错误或数据已损坏",
		);
	});

	/* ─── 6. payload 结构 ─── */
	it("payload 长度 ≥ salt + iv + tag (44 字节)", async () => {
		const payload = await encryptText("x", "k");
		// base64 编码 44 字节 → 至少 60 个字符 (含 padding)
		expect(payload.length).toBeGreaterThanOrEqual(56);
	});
});
