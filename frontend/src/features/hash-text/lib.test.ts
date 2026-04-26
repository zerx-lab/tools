/**
 * hash-text/lib.test — 文本哈希计算测试
 *
 * 测试覆盖:
 * - md5 / sha1 / sha2 / sha3 已知向量
 * - 多种编码格式 (hex / base64 / base64url / binary)
 * - hashAll 一次性返回全部算法
 * - UTF-8 中文输入
 * - 空字符串边界
 */

import { describe, it, expect } from "vitest";
import { hashText, hashAll, HASH_ALGOS } from "./lib";

describe("hash-text/lib", () => {
	/* ─── 1. 已知测试向量 (RFC / NIST) ─── */
	it("md5('abc') 等于已知向量", () => {
		expect(hashText("abc", "md5")).toBe("900150983cd24fb0d6963f7d28e17f72");
	});

	it("sha1('abc') 等于已知向量", () => {
		expect(hashText("abc", "sha1")).toBe(
			"a9993e364706816aba3e25717850c26c9cd0d89d",
		);
	});

	it("sha256('abc') 等于已知向量", () => {
		expect(hashText("abc", "sha256")).toBe(
			"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
		);
	});

	it("sha384('abc') 等于已知向量", () => {
		expect(hashText("abc", "sha384")).toBe(
			"cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7",
		);
	});

	it("sha512('abc') 等于已知向量", () => {
		expect(hashText("abc", "sha512")).toBe(
			"ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f",
		);
	});

	it("sha3-256('abc') 等于已知向量", () => {
		expect(hashText("abc", "sha3-256")).toBe(
			"3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532",
		);
	});

	it("sha3-512('abc') 等于已知向量", () => {
		expect(hashText("abc", "sha3-512")).toBe(
			"b751850b1a57168a5693cd924b6b096e08f621827444f70d884f5d0240d2712e10e116e9192af3c91a7ec57647e3934057340b4cf408d5a56592f8274eec53f0",
		);
	});

	/* ─── 2. 编码格式 ─── */
	it("base64 编码输出与 hex 等价 (md5 abc)", () => {
		// md5("abc") = 0x900150983cd24fb0d6963f7d28e17f72
		// base64 = "kAFQmDzST7DWlj99KOF/cg=="
		expect(hashText("abc", "md5", "base64")).toBe("kAFQmDzST7DWlj99KOF/cg==");
	});

	it("base64url 编码不含 padding 与特殊字符", () => {
		const out = hashText("abc", "sha256", "base64url");
		expect(out).not.toContain("=");
		expect(out).not.toContain("+");
		expect(out).not.toContain("/");
	});

	it("binary 编码长度等于哈希字节数", () => {
		// md5 输出 16 字节
		expect(hashText("abc", "md5", "binary")).toHaveLength(16);
		// sha256 输出 32 字节
		expect(hashText("abc", "sha256", "binary")).toHaveLength(32);
		// sha512 输出 64 字节
		expect(hashText("abc", "sha512", "binary")).toHaveLength(64);
	});

	/* ─── 3. UTF-8 与边界 ─── */
	it("UTF-8 中文输入按字节哈希", () => {
		// "中" 的 UTF-8 编码为 e4 b8 ad (3 字节)
		// sha256("中") 已知向量 — 由 noble/hashes 离线计算得出
		expect(hashText("中", "sha256")).toBe(
			"a567bdaa11367f260f0708391f4d10766b5962f565d9e432f17981a3584fe1e2",
		);
		// 长度固定 64 hex 字符
		expect(hashText("中文测试", "sha256")).toHaveLength(64);
	});

	it("空字符串的 sha256 等于已知向量", () => {
		expect(hashText("", "sha256")).toBe(
			"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
		);
	});

	/* ─── 4. hashAll ─── */
	it("hashAll 返回全部 7 种算法的哈希", () => {
		const all = hashAll("abc");
		expect(Object.keys(all)).toHaveLength(HASH_ALGOS.length);
		for (const algo of HASH_ALGOS) {
			expect(all[algo]).toBeTruthy();
			expect(typeof all[algo]).toBe("string");
		}
		// 抽样验证
		expect(all.md5).toBe("900150983cd24fb0d6963f7d28e17f72");
		expect(all.sha256).toBe(
			"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
		);
	});

	it("hashAll 支持 base64url 编码", () => {
		const all = hashAll("abc", "base64url");
		for (const algo of HASH_ALGOS) {
			expect(all[algo]).not.toContain("=");
		}
	});

	/* ─── 5. 异常 ─── */
	it("不支持的算法抛错", () => {
		expect(() =>
			// 故意传入非法算法以触发分支
			hashText("abc", "unknown" as unknown as "md5"),
		).toThrow();
	});
});
