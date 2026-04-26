/**
 * mac-address/lib — MAC 地址生成 / 校验 / 归一化
 *
 * 设计要点:
 * - 6 字节随机, 默认 locally administered (第一字节 b1=1) 与 unicast (b0=0),
 *   避免与真实硬件地址冲突的同时, 仍是合法可用的 MAC
 * - 支持四种分隔符:
 *   - ":"  → AA:BB:CC:DD:EE:FF (默认, IEEE 推荐)
 *   - "-"  → AA-BB-CC-DD-EE-FF (Windows ipconfig 风格)
 *   - "."  → AABB.CCDD.EEFF    (Cisco 风格, 4 字节一组)
 *   - ""   → AABBCCDDEEFF      (无分隔, 适合配置文件)
 * - prefix 用于固定前 N 字节 (例如 OUI), 形如 "00:1A:2B" / "001A2B"
 * - 校验函数同时接受四种格式, 用于"粘进来什么都能识别"的体验
 *
 * 注意: 随机源使用 globalThis.crypto.getRandomValues, 保证密码学强度;
 *       jsdom 测试环境下也已有该 API.
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** MAC 输出格式选项 */
export interface MacOpts {
	/** 是否输出大写 hex, 默认 true */
	uppercase?: boolean;
	/** 分隔符: ":" (默认) / "-" / "." (Cisco) / "" (无分隔) */
	separator?: ":" | "-" | "." | "";
	/** 前缀 (固定前 N 字节), 例如 "00:1A:2B" 表示前 3 字节固定 */
	prefix?: string;
}

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把任意分隔的 MAC 字符串解析为 6 字节 Uint8Array
 *
 * 接受以下形态 (大小写均可):
 *   AA:BB:CC:DD:EE:FF
 *   AA-BB-CC-DD-EE-FF
 *   AABB.CCDD.EEFF
 *   AABBCCDDEEFF
 *
 * 解析失败抛错.
 */
const parseToBytes = (s: string): Uint8Array => {
	if (typeof s !== "string") {
		throw new Error("MAC 必须是字符串");
	}
	// 去除常见分隔符 (: - . 空白)
	const hex = s.trim().replace(/[:\-.\s]/g, "");
	if (hex.length !== 12) {
		throw new Error(`MAC 长度异常 (期望 12 个 hex, 实得 ${hex.length})`);
	}
	if (!/^[0-9a-fA-F]{12}$/.test(hex)) {
		throw new Error("MAC 含有非 hex 字符");
	}
	const out = new Uint8Array(6);
	for (let i = 0; i < 6; i++) {
		out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	}
	return out;
};

/**
 * 6 字节 → 按 opts 格式化的字符串
 *
 * 集中处理 uppercase + separator 的组合, 让 generateMac /
 * normalizeMac 共用同一份输出逻辑.
 */
const bytesToFormatted = (bytes: Uint8Array, opts?: MacOpts): string => {
	const upper = opts?.uppercase ?? true;
	const sep = opts?.separator ?? ":";
	const groups: string[] = [];
	for (let i = 0; i < bytes.length; i++) {
		const h = bytes[i].toString(16).padStart(2, "0");
		groups.push(upper ? h.toUpperCase() : h);
	}
	if (sep === ".") {
		// Cisco 风格: 4 个 hex 一组, 共 3 组
		const flat = groups.join("");
		return `${flat.slice(0, 4)}.${flat.slice(4, 8)}.${flat.slice(8, 12)}`;
	}
	if (sep === "") return groups.join("");
	return groups.join(sep);
};

/**
 * 取系统密码学随机字节
 *
 * 抽出来便于将来 mock; 当前直接走 globalThis.crypto.
 */
const getRandomBytes = (n: number): Uint8Array => {
	const out = new Uint8Array(n);
	if (
		typeof globalThis.crypto !== "undefined" &&
		typeof globalThis.crypto.getRandomValues === "function"
	) {
		globalThis.crypto.getRandomValues(out);
	} else {
		// 兜底 — 测试环境 setup 已确保 crypto 可用, 此分支极少触发
		for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   生成
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成一个随机 MAC 地址
 *
 * - 无 prefix 时: 第一字节强制为 locally administered + unicast
 *   (b1=1, b0=0), 避免冒充硬件 OUI
 * - 有 prefix 时: 严格使用 prefix, 不再修改高位
 *
 * @example
 *   generateMac()                                 // "AE:1F:.."
 *   generateMac({ separator: "-", uppercase: false })
 *   generateMac({ prefix: "00:1A:2B" })
 */
export const generateMac = (opts?: MacOpts): string => {
	const bytes = getRandomBytes(6);

	if (opts?.prefix) {
		const pre = parsePrefix(opts.prefix);
		for (let i = 0; i < pre.length; i++) bytes[i] = pre[i];
	} else {
		// 第一字节: 强制 locally administered (bit1=1) + unicast (bit0=0)
		bytes[0] = (bytes[0] & 0xfc) | 0x02;
	}
	return bytesToFormatted(bytes, opts);
};

/**
 * 解析 prefix 字符串, 返回前 N 字节 (1..6)
 *
 * 形如 "00:1A:2B" / "00-1A-2B" / "001A2B" 都接受.
 */
const parsePrefix = (prefix: string): Uint8Array => {
	const hex = prefix.trim().replace(/[:\-.\s]/g, "");
	if (hex.length === 0 || hex.length % 2 !== 0 || hex.length > 12) {
		throw new Error(`prefix 长度非法: "${prefix}"`);
	}
	if (!/^[0-9a-fA-F]+$/.test(hex)) {
		throw new Error(`prefix 含非 hex 字符: "${prefix}"`);
	}
	const n = hex.length / 2;
	const out = new Uint8Array(n);
	for (let i = 0; i < n; i++) {
		out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   校验
   ═══════════════════════════════════════════════════════════════ */

/**
 * 是否为合法 MAC 字符串
 *
 * 接受 4 种常见格式 (见 parseToBytes 注释).
 */
export const isValidMac = (s: string): boolean => {
	try {
		parseToBytes(s);
		return true;
	} catch {
		return false;
	}
};

/* ═══════════════════════════════════════════════════════════════
   归一化
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把任意格式 MAC 转换为指定格式
 *
 * @throws 输入非法 MAC 时抛错
 *
 * @example
 *   normalizeMac("aa-bb-cc-dd-ee-ff")                 // "AA:BB:CC:DD:EE:FF"
 *   normalizeMac("AABBCCDDEEFF", { separator: "." })  // "AABB.CCDD.EEFF"
 */
export const normalizeMac = (s: string, opts?: MacOpts): string => {
	const bytes = parseToBytes(s);
	return bytesToFormatted(bytes, opts);
};
