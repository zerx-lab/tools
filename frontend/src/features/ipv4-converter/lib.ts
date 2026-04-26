/**
 * ipv4-converter/lib.ts — IPv4 多进制互转
 *
 * 设计要点:
 * - 自动识别 5 种输入格式:
 *     1. 点分十进制 "192.168.1.1"
 *     2. 单一十进制 "3232235777"
 *     3. 十六进制 "0xC0A80101"
 *     4. 二进制点分 "11000000.10101000.00000001.00000001"
 *     5. 八进制点分 "0o0300.0o0250.0o0001.0o0001"
 * - 内部统一转 32 位无符号整数, 再生成所有目标格式
 * - 失败抛错 (含原因说明)
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface Ipv4Forms {
	/** 点分十进制 (例如 "192.168.1.1") */
	dotted: string;
	/** 单一十进制 (例如 3232235777) */
	decimal: number;
	/** 单一十六进制 (例如 "0xC0A80101") */
	hex: string;
	/** 二进制点分 (例如 "11000000.10101000.00000001.00000001") */
	binary: string;
	/** 八进制点分 (例如 "0o0300.0o0250.0o0001.0o0001") */
	octal: string;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析任意支持的输入格式, 输出全 5 种表达
 */
export const convertIpv4 = (input: string): Ipv4Forms => {
	if (typeof input !== "string") {
		throw new TypeError("convertIpv4 输入必须是字符串");
	}
	const raw = input.trim();
	if (raw.length === 0) {
		throw new Error("IPv4 输入不能为空");
	}
	const n = detectAndParse(raw);
	return formsFromInt(n);
};

/* ═══════════════════════════════════════════════════════════════
   输入识别
   ═══════════════════════════════════════════════════════════════ */

/**
 * 尝试识别输入格式并转 32 位无符号整数
 *
 * 识别顺序:
 * 1. 含 "." → 点分形式 (二进制 / 八进制 / 十进制按段前缀判定)
 * 2. 0x / 0X 开头 → 十六进制
 * 3. 全 0/1 且长度 32 → 紧凑二进制 (无点)
 * 4. 纯十进制数字 → 单一十进制
 * 5. 否则报错
 */
const detectAndParse = (raw: string): number => {
	if (raw.includes(".")) {
		return parseDotted(raw);
	}
	if (/^0[xX][0-9a-fA-F]+$/.test(raw)) {
		const v = Number.parseInt(raw.slice(2), 16);
		return assertUint32(v, raw);
	}
	if (/^[01]{32}$/.test(raw)) {
		return Number.parseInt(raw, 2) >>> 0;
	}
	if (/^\d+$/.test(raw)) {
		const v = Number(raw);
		return assertUint32(v, raw);
	}
	throw new Error(`无法识别的 IPv4 格式: "${raw}"`);
};

/**
 * 解析点分形式 (二进制/八进制/十进制混合识别)
 *
 * 规则:
 * - 必须正好 4 段
 * - 每段独立判定:
 *     "0o" / "0O" 前缀 → 八进制
 *     "0b" / "0B" 前缀 → 二进制
 *     全 0/1 且长度为 8 → 二进制 (兼容 "11000000")
 *     "0x" / "0X" 前缀 → 十六进制
 *     纯 0-9 → 十进制
 */
const parseDotted = (raw: string): number => {
	const parts = raw.split(".");
	if (parts.length !== 4) {
		throw new Error(`点分形式必须是 4 段, 收到 ${parts.length} 段: "${raw}"`);
	}
	let n = 0;
	for (let i = 0; i < 4; i++) {
		const seg = parts[i].trim();
		if (seg.length === 0) {
			throw new Error(`第 ${i + 1} 段为空: "${raw}"`);
		}
		const v = parseSegment(seg, i + 1);
		if (v < 0 || v > 255) {
			throw new Error(`第 ${i + 1} 段越界: ${v} (必须 0-255)`);
		}
		n = ((n << 8) | v) >>> 0;
	}
	return n >>> 0;
};

const parseSegment = (seg: string, idx: number): number => {
	let parsed: number;
	if (/^0[oO][0-7]+$/.test(seg)) {
		parsed = Number.parseInt(seg.slice(2), 8);
	} else if (/^0[bB][01]+$/.test(seg)) {
		parsed = Number.parseInt(seg.slice(2), 2);
	} else if (/^[01]{8}$/.test(seg)) {
		parsed = Number.parseInt(seg, 2);
	} else if (/^0[xX][0-9a-fA-F]+$/.test(seg)) {
		parsed = Number.parseInt(seg.slice(2), 16);
	} else if (/^\d+$/.test(seg)) {
		parsed = Number.parseInt(seg, 10);
	} else {
		throw new Error(`第 ${idx} 段格式无法识别: "${seg}"`);
	}
	if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
		throw new Error(`第 ${idx} 段解析失败: "${seg}"`);
	}
	return parsed;
};

/**
 * 校验数字落在 32 位无符号范围内
 */
const assertUint32 = (n: number, raw: string): number => {
	if (!Number.isFinite(n) || Number.isNaN(n)) {
		throw new Error(`无法解析为数字: "${raw}"`);
	}
	if (n < 0 || n > 0xffffffff) {
		throw new Error(`超出 IPv4 范围 (0 ~ 4294967295): "${raw}"`);
	}
	return n >>> 0;
};

/* ═══════════════════════════════════════════════════════════════
   输出构造
   ═══════════════════════════════════════════════════════════════ */

const formsFromInt = (n: number): Ipv4Forms => {
	const u = n >>> 0;
	const bytes = [
		(u >>> 24) & 0xff,
		(u >>> 16) & 0xff,
		(u >>> 8) & 0xff,
		u & 0xff,
	];
	return {
		dotted: bytes.join("."),
		decimal: u,
		hex: `0x${u.toString(16).toUpperCase().padStart(8, "0")}`,
		binary: bytes.map((b) => b.toString(2).padStart(8, "0")).join("."),
		octal: bytes.map((b) => `0o${b.toString(8).padStart(4, "0")}`).join("."),
	};
};
