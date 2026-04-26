/**
 * url-parser/lib.ts — URL 解析
 *
 * 设计要点:
 * - 使用浏览器原生 URL 构造函数, 行为与 fetch / location 一致
 * - 支持 base 参数解析相对 URL
 * - query 参数中重复 key 聚合为数组, 单值保持字符串
 * - 失败时抛错, 由调用方决定如何展示
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface ParsedUrl {
	/** 完整 URL (规范化后的) */
	href: string;
	/** 协议 (含末尾冒号), 例如 "https:" */
	protocol: string;
	/** 主机 (host:port) */
	host: string;
	/** 仅主机名, 不含端口 */
	hostname: string;
	/** 端口字符串 (默认端口为空串) */
	port: string;
	/** 路径 */
	pathname: string;
	/** 原始 search (含 "?") */
	search: string;
	/** 原始 hash (含 "#") */
	hash: string;
	/** origin (protocol + // + host) */
	origin: string;
	/** 用户名 */
	username: string;
	/** 密码 */
	password: string;
	/** query 参数表, 重复 key 聚合为数组 */
	query: Record<string, string | string[]>;
}

/* ═══════════════════════════════════════════════════════════════
   主接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 URL 字符串
 *
 * @param input 待解析的 URL (绝对或相对)
 * @param base  可选 base, 用于解析相对 URL
 *
 * @example
 *   parseUrl("https://a.com/x?y=1&y=2#z")
 *   // { protocol: "https:", host: "a.com", query: { y: ["1", "2"] }, ... }
 *
 *   parseUrl("/foo?a=1", "https://a.com")
 *   // { href: "https://a.com/foo?a=1", ... }
 */
export const parseUrl = (input: string, base?: string): ParsedUrl => {
	if (typeof input !== "string") {
		throw new TypeError("parseUrl 输入必须是字符串");
	}
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		throw new Error("parseUrl 输入不能为空");
	}

	let url: URL;
	try {
		url = base ? new URL(trimmed, base) : new URL(trimmed);
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		throw new Error(`URL 解析失败: ${msg}`);
	}

	// 收集 query: 重复 key 聚合为数组
	const query: Record<string, string | string[]> = {};
	url.searchParams.forEach((value, key) => {
		if (Object.prototype.hasOwnProperty.call(query, key)) {
			const existing = query[key];
			if (Array.isArray(existing)) {
				existing.push(value);
			} else {
				query[key] = [existing, value];
			}
		} else {
			query[key] = value;
		}
	});

	return {
		href: url.href,
		protocol: url.protocol,
		host: url.host,
		hostname: url.hostname,
		port: url.port,
		pathname: url.pathname,
		search: url.search,
		hash: url.hash,
		origin: url.origin,
		username: url.username,
		password: url.password,
		query,
	};
};
