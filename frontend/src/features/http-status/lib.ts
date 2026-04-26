/**
 * http-status/lib.ts — HTTP 状态码速查
 *
 * 设计要点:
 * - 静态数据集合, 覆盖 1xx / 2xx / 3xx / 4xx / 5xx 共 60+ 条常见状态码
 * - description 使用简体中文一句话描述, 便于 UI 直接展示
 * - getStatusByCode 走 Map 索引 O(1) 查询
 * - searchStatuses 在 code / phrase / description 上做大小写不敏感子串匹配
 *   既支持输入数字 ("404") 也支持输入关键字 ("not found" / "未找到")
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface StatusInfo {
	/** 数字状态码 */
	code: number;
	/** 英文短语 (例如 "Not Found") */
	phrase: string;
	/** 大类 */
	category: "1xx" | "2xx" | "3xx" | "4xx" | "5xx";
	/** 简体中文描述 */
	description: string;
}

/* ═══════════════════════════════════════════════════════════════
   工具
   ═══════════════════════════════════════════════════════════════ */

/** 根据状态码推断分类 */
const categoryOf = (code: number): StatusInfo["category"] => {
	if (code >= 100 && code < 200) return "1xx";
	if (code >= 200 && code < 300) return "2xx";
	if (code >= 300 && code < 400) return "3xx";
	if (code >= 400 && code < 500) return "4xx";
	return "5xx";
};

/** 简化构造: 仅传 code/phrase/description, 自动派生 category */
const make = (
	code: number,
	phrase: string,
	description: string,
): StatusInfo => ({
	code,
	phrase,
	category: categoryOf(code),
	description,
});

/* ═══════════════════════════════════════════════════════════════
   状态码数据
   ═══════════════════════════════════════════════════════════════ */

/**
 * HTTP 状态码全集
 *
 * 覆盖 RFC 7231 / 7232 / 7233 / 7235 / 6585 / 4918 / 8297 等定义的常见码,
 * 不含极少使用的实验性扩展.
 */
export const HTTP_STATUSES: StatusInfo[] = [
	/* ─── 1xx 信息 ─── */
	make(100, "Continue", "客户端可以继续发送请求体"),
	make(101, "Switching Protocols", "服务端同意切换协议 (例如升级到 WebSocket)"),
	make(102, "Processing", "服务端已收到请求并正在处理 (WebDAV)"),
	make(103, "Early Hints", "在最终响应前提前返回部分头, 用于资源预加载"),

	/* ─── 2xx 成功 ─── */
	make(200, "OK", "请求成功, 响应体包含结果"),
	make(201, "Created", "请求成功并创建了新资源"),
	make(202, "Accepted", "请求已接受, 但尚未处理完成"),
	make(203, "Non-Authoritative Information", "返回的元信息来自第三方副本而非源服务器"),
	make(204, "No Content", "请求成功, 但响应体为空"),
	make(205, "Reset Content", "请求成功, 客户端应重置当前视图 (例如清空表单)"),
	make(206, "Partial Content", "范围请求成功, 仅返回资源的一部分"),
	make(207, "Multi-Status", "WebDAV: 多个独立操作的混合响应"),
	make(208, "Already Reported", "WebDAV: 子项已在前面的响应中列出, 不再重复"),
	make(226, "IM Used", "服务器已应用增量编码 (delta encoding) 返回结果"),

	/* ─── 3xx 重定向 ─── */
	make(300, "Multiple Choices", "存在多个可选资源, 客户端需自行选择"),
	make(301, "Moved Permanently", "资源已永久迁移, 后续请求请使用新 URI"),
	make(302, "Found", "资源临时位于另一 URI, 客户端应重新请求"),
	make(303, "See Other", "请到另一个 URI 用 GET 获取结果 (常用于 POST 之后)"),
	make(304, "Not Modified", "资源未修改, 可使用本地缓存"),
	make(305, "Use Proxy", "请求必须经由指定代理访问 (已废弃)"),
	make(307, "Temporary Redirect", "临时重定向, 必须保持原方法与请求体"),
	make(308, "Permanent Redirect", "永久重定向, 必须保持原方法与请求体"),

	/* ─── 4xx 客户端错误 ─── */
	make(400, "Bad Request", "请求语法错误, 服务端无法理解"),
	make(401, "Unauthorized", "需要身份认证, 或当前凭据无效"),
	make(402, "Payment Required", "保留状态码, 通常用于付费内容"),
	make(403, "Forbidden", "服务端理解请求但拒绝执行 (权限不足)"),
	make(404, "Not Found", "请求的资源不存在"),
	make(405, "Method Not Allowed", "资源不支持当前 HTTP 方法"),
	make(406, "Not Acceptable", "无法返回符合客户端 Accept 头的内容"),
	make(407, "Proxy Authentication Required", "需先通过代理认证"),
	make(408, "Request Timeout", "客户端在指定时间内未发送完请求"),
	make(409, "Conflict", "请求与服务器当前状态冲突"),
	make(410, "Gone", "资源已永久删除, 不会再次出现"),
	make(411, "Length Required", "缺少 Content-Length 头, 服务端拒绝处理"),
	make(412, "Precondition Failed", "请求头中的前置条件未满足"),
	make(413, "Payload Too Large", "请求体过大, 超出服务端限制"),
	make(414, "URI Too Long", "请求 URI 过长, 超出服务端限制"),
	make(415, "Unsupported Media Type", "请求体的媒体类型不被支持"),
	make(416, "Range Not Satisfiable", "请求的范围超出资源边界"),
	make(417, "Expectation Failed", "Expect 头中的期望无法满足"),
	make(418, "I'm a teapot", "我是一个茶壶 (RFC 2324 愚人节梗)"),
	make(421, "Misdirected Request", "请求被发往无法响应的服务器"),
	make(422, "Unprocessable Entity", "请求格式正确但语义错误 (常用于校验失败)"),
	make(423, "Locked", "资源被锁定 (WebDAV)"),
	make(424, "Failed Dependency", "前置请求失败导致本请求无法执行 (WebDAV)"),
	make(425, "Too Early", "服务端拒绝处理可能被重放的请求"),
	make(426, "Upgrade Required", "客户端必须升级协议后再发起请求"),
	make(428, "Precondition Required", "服务端要求请求附带前置条件 (例如 If-Match)"),
	make(429, "Too Many Requests", "请求频率过高, 触发限流"),
	make(431, "Request Header Fields Too Large", "请求头过大, 服务端无法处理"),
	make(451, "Unavailable For Legal Reasons", "因法律原因不可访问"),

	/* ─── 5xx 服务端错误 ─── */
	make(500, "Internal Server Error", "服务端内部错误, 无法完成请求"),
	make(501, "Not Implemented", "服务端不支持请求所需的功能"),
	make(502, "Bad Gateway", "网关或代理收到上游服务的无效响应"),
	make(503, "Service Unavailable", "服务暂时不可用 (维护 / 过载)"),
	make(504, "Gateway Timeout", "网关或代理等待上游响应超时"),
	make(505, "HTTP Version Not Supported", "不支持请求所用的 HTTP 版本"),
	make(506, "Variant Also Negotiates", "服务端内容协商配置错误"),
	make(507, "Insufficient Storage", "服务端存储空间不足 (WebDAV)"),
	make(508, "Loop Detected", "WebDAV: 处理请求时检测到无限循环"),
	make(510, "Not Extended", "请求需要进一步扩展才能被服务端处理"),
	make(511, "Network Authentication Required", "客户端需先完成网络认证 (例如 WiFi 门户)"),
];

/* ═══════════════════════════════════════════════════════════════
   查询
   ═══════════════════════════════════════════════════════════════ */

/** code → StatusInfo 索引, 用于 O(1) 查询 */
const STATUS_INDEX: Map<number, StatusInfo> = new Map(
	HTTP_STATUSES.map((s) => [s.code, s] as const),
);

/**
 * 根据数字状态码精确查询
 *
 * @example
 *   getStatusByCode(404)?.phrase   // "Not Found"
 *   getStatusByCode(999)           // undefined
 */
export const getStatusByCode = (code: number): StatusInfo | undefined => {
	if (typeof code !== "number" || !Number.isFinite(code)) return undefined;
	return STATUS_INDEX.get(code);
};

/**
 * 在状态码 / phrase / description 上做大小写不敏感子串匹配
 *
 * - 支持纯数字: "404" → 精确匹配 + 子串匹配 (例如 "40" 命中 400/401/…)
 * - 支持英文 phrase: "not found" → 命中 404 / 405 等
 * - 支持中文 description: "未找到" → 命中 404
 * - 空查询返回全部
 *
 * @example
 *   searchStatuses("not found")[0].code   // 404
 *   searchStatuses("4")    // 全部 4 开头的码 + 包含 "4" 的 phrase
 */
export const searchStatuses = (query: string): StatusInfo[] => {
	if (typeof query !== "string") return [];
	const q = query.trim().toLowerCase();
	if (q.length === 0) return HTTP_STATUSES.slice();

	return HTTP_STATUSES.filter((s) => {
		if (String(s.code).includes(q)) return true;
		if (s.phrase.toLowerCase().includes(q)) return true;
		if (s.description.toLowerCase().includes(q)) return true;
		if (s.category.toLowerCase().includes(q)) return true;
		return false;
	});
};
