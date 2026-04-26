/**
 * hmac/lib — HMAC 消息认证码计算
 *
 * 设计要点:
 * - 支持 HMAC-SHA1 / SHA256 / SHA512 三种最常见组合
 * - 同 hash-text 一样使用 @noble/hashes v2 子模块, 同步计算
 * - 输出编码可选 hex / base64
 * - key 与 text 均按 UTF-8 编码后再参与计算
 *
 * 注意:
 * - HMAC-SHA1 虽然 SHA1 本身已不再安全, 但 HMAC 构造对底层哈希的抗碰撞性
 *   要求较低, 在遗留协议 (例如 AWS Signature V2 / OAuth 1.0) 中仍广泛使用,
 *   故仍提供该选项
 */

import { hmac } from "@noble/hashes/hmac.js";
import { sha256, sha512 } from "@noble/hashes/sha2.js";
import { sha1 } from "@noble/hashes/legacy.js";
import { fromUint8Array } from "js-base64";
import { bytesToHex, textToBytes } from "../../lib/toolkit";

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 支持的 HMAC 底层哈希算法 */
export type HmacAlgo = "sha1" | "sha256" | "sha512";

/** HMAC 输出编码 */
export type HmacEncoding = "hex" | "base64";

/* ═══════════════════════════════════════════════════════════════
   内部映射
   ═══════════════════════════════════════════════════════════════ */

/**
 * 算法 → 底层哈希构造器映射
 *
 * 这里使用 unknown 包装避免对外暴露 noble 内部 CHash 类型, 调用方仅看到
 * HmacAlgo 字面量联合, 测试与 UI 都不需要感知 noble 类型系统.
 */
const HMAC_HASHES: Record<HmacAlgo, unknown> = {
	sha1,
	sha256,
	sha512,
};

/* ═══════════════════════════════════════════════════════════════
   公开 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 计算 HMAC
 *
 * @param text     原始消息
 * @param key      认证密钥 (UTF-8 字符串)
 * @param algo     底层哈希算法
 * @param encoding 输出编码, 默认 hex
 *
 * @example
 *   hmacText("hello", "secret", "sha256")
 *   // → "88aab3ede8d3adf94d26ab90d3bafd4a2083070c3bcce9c014ee04a443847c0b"
 */
export const hmacText = (
	text: string,
	key: string,
	algo: HmacAlgo,
	encoding: HmacEncoding = "hex",
): string => {
	const hashFn = HMAC_HASHES[algo];
	if (!hashFn) {
		throw new Error(`不支持的 HMAC 算法: ${algo}`);
	}
	// noble v2 的 hmac 接收哈希函数 + key bytes + message bytes
	// 这里使用 unknown → 函数签名的最小 cast, 避免泄露 CHash 类型
	const tag = (
		hmac as unknown as (
			h: unknown,
			k: Uint8Array,
			m: Uint8Array,
		) => Uint8Array
	)(hashFn, textToBytes(key), textToBytes(text));

	if (encoding === "hex") return bytesToHex(tag);
	if (encoding === "base64") return fromUint8Array(tag, false);
	// 编译期穷尽检查
	const _exhaustive: never = encoding;
	throw new Error(`未知编码: ${String(_exhaustive)}`);
};
