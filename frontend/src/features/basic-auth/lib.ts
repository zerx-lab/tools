/**
 * basic-auth/lib — HTTP Basic Auth header 构建与解析
 *
 * 设计要点:
 * - buildBasicAuth: user:pass 拼接后 base64 编码, 前缀 "Basic "
 * - parseBasicAuth: 严格校验前缀, 容忍前后空白, 失败抛错
 * - user 不允许包含 ":" (RFC 7617 §2 明确规定), 否则抛错
 * - base64 编解码使用 js-base64 (TextEncoder 路径), 正确处理 UTF-8
 *
 * RFC 7617 (The 'Basic' HTTP Authentication Scheme):
 *   credentials = "Basic" 1*SP base64(user-pass)
 *   user-pass   = userid ":" password
 *   userid      = *<TEXT excluding ":">
 *   password    = *TEXT
 */

import { Base64 } from "js-base64";

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/** Authorization header 前缀 (大小写不敏感, 但生成时统一首字母大写) */
const BASIC_PREFIX = "Basic ";

/** 大小写不敏感前缀匹配的正则 */
const BASIC_PREFIX_RE = /^basic\s+/i;

/* ═══════════════════════════════════════════════════════════════
   公开 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 构建 HTTP Basic Auth header 值
 *
 * @param user 用户名 (不可包含 ":")
 * @param pass 密码 (任意 UTF-8 字符串)
 * @returns    形如 "Basic dXNlcjpwYXNz" 的 header 值
 *
 * @throws TypeError 当 user 或 pass 不是字符串
 * @throws Error     当 user 包含 ":" (违反 RFC 7617)
 *
 * @example
 *   buildBasicAuth("Aladdin", "open sesame")
 *   // → "Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ=="
 */
export const buildBasicAuth = (user: string, pass: string): string => {
	if (typeof user !== "string" || typeof pass !== "string") {
		throw new TypeError("user 与 pass 必须是字符串");
	}
	if (user.includes(":")) {
		throw new Error('用户名不可包含 ":" (RFC 7617 §2)');
	}
	const encoded = Base64.encode(`${user}:${pass}`);
	return `${BASIC_PREFIX}${encoded}`;
};

/**
 * 解析 HTTP Basic Auth header 值
 *
 * 接受以下输入形式 (前后空白会被去除):
 *   - "Basic dXNlcjpwYXNz"
 *   - "basic dXNlcjpwYXNz"  (大小写不敏感)
 *   - "dXNlcjpwYXNz"        (无前缀也兼容, 便于 UI 仅粘贴 base64 部分)
 *
 * @param header 完整 header 值或纯 base64 字符串
 * @returns      { user, pass }
 *
 * @throws Error 当输入为空 / base64 非法 / 解码后不含 ":"
 *
 * @example
 *   parseBasicAuth("Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==")
 *   // → { user: "Aladdin", pass: "open sesame" }
 */
export const parseBasicAuth = (
	header: string,
): { user: string; pass: string } => {
	if (typeof header !== "string") {
		throw new TypeError("header 必须是字符串");
	}
	const trimmed = header.trim();
	if (!trimmed) {
		throw new Error("header 为空");
	}

	// 剥离 "Basic " 前缀 (若存在), 否则视为纯 base64
	const b64 = trimmed.replace(BASIC_PREFIX_RE, "").trim();
	if (!b64) {
		throw new Error("缺少 base64 凭证内容");
	}

	let decoded: string;
	try {
		decoded = Base64.decode(b64);
	} catch (err) {
		throw new Error(
			`base64 解码失败: ${err instanceof Error ? err.message : String(err)}`,
		);
	}

	// 按第一个 ":" 切分 — 密码本身可能含 ":", 故只切一次
	const colonIdx = decoded.indexOf(":");
	if (colonIdx < 0) {
		throw new Error('解码后内容不含 ":", 不是合法的 Basic 凭证');
	}
	const user = decoded.slice(0, colonIdx);
	const pass = decoded.slice(colonIdx + 1);
	return { user, pass };
};
