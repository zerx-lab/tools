/**
 * hash-text/lib — 文本哈希计算
 *
 * 设计要点:
 * - 支持 7 种常见哈希算法 (md5 / sha1 / sha2 系列 / sha3 系列)
 * - 输出编码可选 hex / base64 / base64url / binary (即原始 latin1 字节字符串)
 * - 使用 @noble/hashes v2 的子模块按需引入, 保持 tree-shaking 友好
 * - 所有计算同步, 无需 Promise (符合 Web Crypto subtle 之外的纯算法库定位)
 *
 * 注意:
 * - md5 与 sha1 已被密码学破解, 仅用于校验 / 非安全场景
 * - base64url 使用 js-base64 的 fromUint8Array(arr, true), 自动去 padding 并替换字符
 */

import { md5, sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha384, sha512 } from "@noble/hashes/sha2.js";
import { sha3_256, sha3_512 } from "@noble/hashes/sha3.js";
import { fromUint8Array } from "js-base64";
import { bytesToHex, textToBytes } from "../../lib/toolkit";

/* ═══════════════════════════════════════════════════════════════
   类型与常量
   ═══════════════════════════════════════════════════════════════ */

/** 支持的哈希算法标识 */
export type HashAlgo =
	| "md5"
	| "sha1"
	| "sha256"
	| "sha384"
	| "sha512"
	| "sha3-256"
	| "sha3-512";

/** 输出编码格式 */
export type HashEncoding = "hex" | "base64" | "base64url" | "binary";

/** 全部算法的有序列表 (UI 网格按此顺序展示) */
export const HASH_ALGOS: HashAlgo[] = [
	"md5",
	"sha1",
	"sha256",
	"sha384",
	"sha512",
	"sha3-256",
	"sha3-512",
];

/* ═══════════════════════════════════════════════════════════════
   内部: 算法函数表
   ═══════════════════════════════════════════════════════════════ */

/**
 * 算法 → 计算函数映射
 *
 * 每个函数接收字节数组返回哈希字节数组. 这里集中映射方便 hashAll 遍历,
 * 同时避免对外暴露 noble 的内部类型 (CHash).
 */
type HashFn = (bytes: Uint8Array) => Uint8Array;

const HASH_FNS: Record<HashAlgo, HashFn> = {
	md5: (b) => md5(b),
	sha1: (b) => sha1(b),
	sha256: (b) => sha256(b),
	sha384: (b) => sha384(b),
	sha512: (b) => sha512(b),
	"sha3-256": (b) => sha3_256(b),
	"sha3-512": (b) => sha3_512(b),
};

/* ═══════════════════════════════════════════════════════════════
   内部: 字节数组 → 编码字符串
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将哈希字节数组按指定编码转为字符串
 *
 * - hex: 小写十六进制 (例如 "9e107d9d372bb6826bd81d3542a419d6")
 * - base64: 标准 base64 (含 padding)
 * - base64url: URL 安全 base64, 无 padding (RFC 4648 §5)
 * - binary: 每字节直接映射为 latin1 字符 (charCode 0-255), 用于二进制透传
 */
const encodeBytes = (bytes: Uint8Array, encoding: HashEncoding): string => {
	switch (encoding) {
		case "hex":
			return bytesToHex(bytes);
		case "base64":
			return fromUint8Array(bytes, false);
		case "base64url":
			return fromUint8Array(bytes, true);
		case "binary": {
			let out = "";
			for (let i = 0; i < bytes.length; i++) {
				out += String.fromCharCode(bytes[i]);
			}
			return out;
		}
		default: {
			// 编译期穷尽检查 — 若 HashEncoding 新增分支, 此处会报错
			const _exhaustive: never = encoding;
			throw new Error(`未知编码: ${String(_exhaustive)}`);
		}
	}
};

/* ═══════════════════════════════════════════════════════════════
   公开 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 计算单个算法的哈希
 *
 * @param text     原始文本 (按 UTF-8 编码后再哈希)
 * @param algo     算法标识
 * @param encoding 输出编码, 默认 hex
 * @returns        编码后的哈希字符串
 *
 * @example
 *   hashText("abc", "sha256")
 *   // → "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
 */
export const hashText = (
	text: string,
	algo: HashAlgo,
	encoding: HashEncoding = "hex",
): string => {
	const fn = HASH_FNS[algo];
	if (!fn) {
		throw new Error(`不支持的哈希算法: ${algo}`);
	}
	const bytes = fn(textToBytes(text));
	return encodeBytes(bytes, encoding);
};

/**
 * 一次计算所有支持算法的哈希
 *
 * 用于 UI "全部算法" 网格视图, 一次输入立即得到全部结果.
 * 顺序与 HASH_ALGOS 保持一致.
 *
 * @param text     原始文本
 * @param encoding 输出编码, 默认 hex
 * @returns        以算法为 key 的哈希字符串映射
 */
export const hashAll = (
	text: string,
	encoding: HashEncoding = "hex",
): Record<HashAlgo, string> => {
	const input = textToBytes(text);
	const out = {} as Record<HashAlgo, string>;
	for (const algo of HASH_ALGOS) {
		const bytes = HASH_FNS[algo](input);
		out[algo] = encodeBytes(bytes, encoding);
	}
	return out;
};
