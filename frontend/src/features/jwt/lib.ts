/**
 * jwt/lib — JSON Web Token 解析与 HS256 验签
 *
 * 设计要点:
 * - 解析使用 jose 的 decodeJwt + decodeProtectedHeader, 支持任意 alg 的 token
 *   (仅做结构解析, 不验签; 验签由 verifyJwtHS256 单独提供)
 * - formatJwt 将 header / payload 美化为带 2 空格缩进的 JSON 字符串,
 *   signature 直接返回原始 base64url 字符串 (无需解码)
 * - HS256 验签使用 jose 的 jwtVerify, 失败返回 false 而非抛错,
 *   便于 UI 直接渲染 ok / err 状态
 *
 * JWT 紧凑序列化格式:
 *   <base64url(header)>.<base64url(payload)>.<base64url(signature)>
 */

import {
	decodeJwt,
	decodeProtectedHeader,
	jwtVerify,
} from "jose";
import { textToBytes } from "../../lib/toolkit";

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析后的 JWT 三段
 *
 * - header / payload 为已解码的 JSON 对象 (object)
 * - signature 为原始 base64url 字符串 (未解码)
 * - raw 为原始完整 token, 便于 UI 复制
 */
export interface JwtParts {
	header: object;
	payload: object;
	signature: string;
	raw: string;
}

/* ═══════════════════════════════════════════════════════════════
   公开 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 JWT 紧凑序列化 token
 *
 * 仅做结构解析与 base64url 解码, 不验证签名也不校验 exp/nbf 等 claims.
 * 解析失败 (段数错误 / base64 非法 / JSON 解析失败) 时抛出 Error.
 *
 * @param token JWT 紧凑序列化字符串
 * @throws      Error 当 token 格式非法时
 *
 * @example
 *   const parts = parseJwt("eyJhbGciOi...")
 *   parts.header   // { alg: "HS256", typ: "JWT" }
 *   parts.payload  // { sub: "...", iat: ... }
 */
export const parseJwt = (token: string): JwtParts => {
	if (typeof token !== "string") {
		throw new TypeError("token 必须是字符串");
	}
	const trimmed = token.trim();
	if (!trimmed) {
		throw new Error("token 为空");
	}
	// JWT 必须由三段 base64url 字符串以 . 分隔
	const segs = trimmed.split(".");
	if (segs.length !== 3) {
		throw new Error(
			`JWT 必须包含 3 段 (header.payload.signature), 实际 ${segs.length} 段`,
		);
	}
	const [, , signature] = segs;

	let header: object;
	let payload: object;
	try {
		// jose 的 decodeProtectedHeader 内部会做 base64url 解码 + JSON.parse
		header = decodeProtectedHeader(trimmed);
	} catch (err) {
		throw new Error(
			`JWT header 解析失败: ${err instanceof Error ? err.message : String(err)}`,
		);
	}
	try {
		payload = decodeJwt(trimmed);
	} catch (err) {
		throw new Error(
			`JWT payload 解析失败: ${err instanceof Error ? err.message : String(err)}`,
		);
	}

	return {
		header,
		payload,
		signature,
		raw: trimmed,
	};
};

/**
 * 将解析后的 JwtParts 美化为可显示的字符串三元组
 *
 * - header / payload 使用 2 空格缩进的 JSON
 * - signature 原样返回 (base64url, 无需缩进)
 *
 * 主要用于 UI 三栏展示 (header / payload / signature).
 */
export const formatJwt = (
	parts: JwtParts,
): { header: string; payload: string; signature: string } => {
	return {
		header: JSON.stringify(parts.header, null, 2),
		payload: JSON.stringify(parts.payload, null, 2),
		signature: parts.signature,
	};
};

/**
 * 使用 HS256 算法验证 JWT 签名
 *
 * - secret 按 UTF-8 编码作为对称密钥
 * - 仅校验签名与 alg=HS256 (jose 的 jwtVerify 默认会检查 alg 与提供的 key 类型匹配)
 * - 验签失败 (签名错 / alg 不符 / 时间相关 claims 失败) 一律返回 false
 *
 * 注意:
 * - 本函数不抛错, 由调用方根据返回值显示状态
 * - 若 token 已过期 (exp 超时), jwtVerify 会抛错并被捕获返回 false
 *
 * @example
 *   await verifyJwtHS256(token, "secret-key")  // true / false
 */
export const verifyJwtHS256 = async (
	token: string,
	secret: string,
): Promise<boolean> => {
	if (typeof token !== "string" || typeof secret !== "string") {
		return false;
	}
	if (!token.trim() || !secret) {
		return false;
	}
	try {
		// 通过 globalThis.Uint8Array 重新构造 secret 字节, 规避 vitest jsdom
		// 环境下 jose realm 与 jsdom realm 的 Uint8Array 不同源问题:
		// 直接 new Uint8Array(arrayBuffer) 会使用 jose 模块所见的 Uint8Array.
		const raw = textToBytes(secret);
		const keyBytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
		await jwtVerify(token.trim(), keyBytes, {
			algorithms: ["HS256"],
		});
		return true;
	} catch {
		// 签名错 / alg 不符 / token 过期 / token 格式非法 等一律视为校验失败
		return false;
	}
};
