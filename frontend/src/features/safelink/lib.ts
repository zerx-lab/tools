/**
 * safelink/lib.ts — Outlook / ATP / Proofpoint safelink 解码
 *
 * 设计要点:
 * - 识别常见的安全链接 wrapper 域名:
 *   - *.safelinks.protection.outlook.com  (Microsoft ATP Safe Links)
 *   - *.atp.outlook.com                   (Microsoft ATP 早期变体)
 *   - urldefense.proofpoint.com / urldefense.com (Proofpoint URL Defense)
 *   - *.mimecast.com (Mimecast)
 *   - clicktime.symantec.com (Symantec / Broadcom Click-time URL Protection)
 * - 通过 url 查询参数提取被包裹的真实 URL, decodeURIComponent 还原
 * - Proofpoint v2/v3 使用特殊编码 (u 参数 + - / _ 替换), 这里做基础 v2 解码
 * - 任何失败 (非 safelink / url 参数缺失 / 解码异常) 都返回原 input, 不抛错
 * - isSafelink 仅做形态判断, 不实际解码
 */

/* ═══════════════════════════════════════════════════════════════
   Wrapper 主机识别
   ═══════════════════════════════════════════════════════════════ */

/** 判断 hostname 是否为某 wrapper 域名 (含子域名) */
const hostMatches = (hostname: string, suffix: string): boolean => {
	const h = hostname.toLowerCase();
	const s = suffix.toLowerCase();
	return h === s || h.endsWith("." + s);
};

/** 识别 Outlook / ATP safelink */
const isOutlookSafelink = (u: URL): boolean => {
	return (
		hostMatches(u.hostname, "safelinks.protection.outlook.com") ||
		hostMatches(u.hostname, "atp.outlook.com")
	);
};

/** 识别 Proofpoint URL Defense */
const isProofpoint = (u: URL): boolean => {
	return (
		hostMatches(u.hostname, "urldefense.proofpoint.com") ||
		hostMatches(u.hostname, "urldefense.com") ||
		hostMatches(u.hostname, "urldefense.us")
	);
};

/** 识别 Mimecast 包裹 */
const isMimecast = (u: URL): boolean => {
	return (
		hostMatches(u.hostname, "mimecast.com") ||
		hostMatches(u.hostname, "protect-eu.mimecast.com") ||
		hostMatches(u.hostname, "protect-us.mimecast.com")
	);
};

/** 识别 Symantec Click-time URL Protection */
const isSymantec = (u: URL): boolean => {
	return (
		hostMatches(u.hostname, "clicktime.symantec.com") ||
		hostMatches(u.hostname, "click.email.symantec.com")
	);
};

/* ═══════════════════════════════════════════════════════════════
   Proofpoint v2 解码
   ═══════════════════════════════════════════════════════════════ */

/**
 * Proofpoint v2 URL Defense 解码
 *
 * v2 链接形如:
 *   https://urldefense.proofpoint.com/v2/url?u=ENCODED&d=...&c=...
 *
 * 编码规则:
 * - "-" → "%"
 * - "_" → "/"
 * - decodeURIComponent 还原
 *
 * v3 (urldefense.com/v3/__URL__;XXX) 这里仅做基础剥离, 不展开 b64 mapping
 */
const decodeProofpointV2 = (u: URL): string | null => {
	const inner = u.searchParams.get("u");
	if (!inner) return null;
	try {
		const restored = inner.replace(/-/g, "%").replace(/_/g, "/");
		return decodeURIComponent(restored);
	} catch {
		return null;
	}
};

/**
 * Proofpoint v3 URL Defense 解码 (基础版)
 *
 * v3 链接形如:
 *   https://urldefense.com/v3/__https://example.com/path__;!!XXX!YYY$
 *
 * 仅在 pathname 中提取 __URL__ 部分, 不还原 ! 转义的特殊字节.
 */
const decodeProofpointV3 = (u: URL): string | null => {
	const path = u.pathname;
	const m = /\/v3\/__(.+?)__/.exec(path);
	if (!m) return null;
	try {
		return decodeURIComponent(m[1]);
	} catch {
		return m[1];
	}
};

/* ═══════════════════════════════════════════════════════════════
   主接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 判断输入是否为已知的 safelink 包裹
 *
 * - 仅做主机名匹配, 不做 url 参数 / 路径校验
 * - 非法 URL 直接返回 false
 *
 * @example
 *   isSafelink("https://nam01.safelinks.protection.outlook.com/?url=...")  // true
 *   isSafelink("https://example.com/foo")                                  // false
 */
export const isSafelink = (input: string): boolean => {
	if (typeof input !== "string") return false;
	const trimmed = input.trim();
	if (trimmed.length === 0) return false;
	let u: URL;
	try {
		u = new URL(trimmed);
	} catch {
		return false;
	}
	return (
		isOutlookSafelink(u) ||
		isProofpoint(u) ||
		isMimecast(u) ||
		isSymantec(u)
	);
};

/**
 * 尝试将 safelink 解码为原始 URL
 *
 * - 识别 Outlook / ATP / Proofpoint v2-v3 / Mimecast / Symantec wrapper
 * - 任何失败情况 (非 safelink / 缺 url 参数 / 解码异常) 都返回原 input
 * - 解码后的 URL 不再做二次递归 (避免无限递归)
 *
 * @example
 *   decodeSafelink(
 *     "https://nam01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fx&data=..."
 *   )
 *   // "https://example.com/x"
 */
export const decodeSafelink = (input: string): string => {
	if (typeof input !== "string") return "";
	const trimmed = input.trim();
	if (trimmed.length === 0) return input;

	let u: URL;
	try {
		u = new URL(trimmed);
	} catch {
		return input;
	}

	// Outlook / ATP — 通过 url 查询参数解码
	if (isOutlookSafelink(u)) {
		const inner = u.searchParams.get("url");
		if (!inner) return input;
		try {
			return decodeURIComponent(inner);
		} catch {
			return input;
		}
	}

	// Proofpoint v2 (?u=...) / v3 (/v3/__...__)
	if (isProofpoint(u)) {
		// 优先 v2: 有 u 参数
		if (u.searchParams.has("u")) {
			const decoded = decodeProofpointV2(u);
			if (decoded) return decoded;
		}
		// 退化到 v3 路径解析
		if (u.pathname.includes("/v3/")) {
			const decoded = decodeProofpointV3(u);
			if (decoded) return decoded;
		}
		return input;
	}

	// Mimecast — pathname 末段一般为编码片段, 但官方未公开规则;
	// 通常网页 redirect 才能解开. 这里仅尝试常见的 url query 参数.
	if (isMimecast(u)) {
		const inner =
			u.searchParams.get("url") ?? u.searchParams.get("u");
		if (!inner) return input;
		try {
			return decodeURIComponent(inner);
		} catch {
			return input;
		}
	}

	// Symantec — 多数变体在 url 查询参数中携带原 URL
	if (isSymantec(u)) {
		const inner = u.searchParams.get("url") ?? u.searchParams.get("u");
		if (!inner) return input;
		try {
			return decodeURIComponent(inner);
		} catch {
			return input;
		}
	}

	return input;
};
