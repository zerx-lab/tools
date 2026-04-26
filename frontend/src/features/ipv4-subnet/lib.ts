/**
 * ipv4-subnet/lib.ts — IPv4 CIDR 子网计算核心逻辑
 *
 * 设计要点:
 * - 所有 IP 内部以 32 位无符号整数表示, JS 中通过 `>>> 0` 强制转 uint32 防止符号位干扰
 * - parseCidr 是主入口, 解析 "a.b.c.d/n" 形式, 输出全套子网信息
 * - 私有段判定: RFC 1918 (10/8, 172.16/12, 192.168/16) + 回环段 127/8
 * - 边界处理:
 *     /31 — 点对点链路 (RFC 3021), 仅 2 个地址, usableHosts=2 (无网络/广播概念)
 *     /32 — 单主机, usableHosts=1
 *     /0  — 整个 IPv4 空间, hostCount=2^32 (用 number 仍能精确表示)
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface SubnetInfo {
	/** 输入的 CIDR 表示, 例如 "192.168.1.10/24" */
	cidr: string;
	/** 输入的主机地址 (CIDR 中 / 前的部分) */
	address: string;
	/** 子网掩码点分形式 */
	mask: string;
	/** 掩码位数 (0-32) */
	maskBits: number;
	/** 网络地址 (主机位全 0) */
	network: string;
	/** 广播地址 (主机位全 1) */
	broadcast: string;
	/** 第一个可用主机 (一般是 network+1) */
	firstHost: string;
	/** 最后一个可用主机 (一般是 broadcast-1) */
	lastHost: string;
	/** 网段总地址数 (含网络/广播) */
	hostCount: number;
	/** 可用主机数 (一般为 hostCount-2; /31=2; /32=1) */
	usableHosts: number;
	/** 通配符掩码 (取掩码反码) */
	wildcard: string;
	/** 二进制对齐的主机/掩码/网络/广播 (含点分隔以增强可读性) */
	binary: {
		address: string;
		mask: string;
		network: string;
		broadcast: string;
	};
	/** 是否落在 RFC 1918 私有段或 127/8 回环段 */
	isPrivate: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 CIDR 字符串, 返回完整子网信息
 *
 * 解析失败时抛错 (例如非法 IP 段 / 掩码越界).
 */
export const parseCidr = (cidr: string): SubnetInfo => {
	if (typeof cidr !== "string") {
		throw new TypeError("parseCidr 输入必须是字符串");
	}
	const trimmed = cidr.trim();
	if (trimmed.length === 0) {
		throw new Error("CIDR 不能为空");
	}
	// 允许省略 /n (默认 /32 当作单主机)
	const slash = trimmed.indexOf("/");
	const ipPart = slash < 0 ? trimmed : trimmed.slice(0, slash);
	const bitsPart = slash < 0 ? "32" : trimmed.slice(slash + 1);

	const bits = Number(bitsPart);
	if (
		!Number.isInteger(bits) ||
		bits < 0 ||
		bits > 32 ||
		!/^\d+$/.test(bitsPart)
	) {
		throw new Error(`非法掩码位数: "${bitsPart}", 必须是 0-32 之间的整数`);
	}

	const addr = ipToInt(ipPart);
	const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
	const network = (addr & mask) >>> 0;
	const broadcast = (network | (~mask >>> 0)) >>> 0;
	const wildcard = (~mask) >>> 0;

	// 总地址数: /0 时是 2^32, 其余 2^(32-bits)
	const hostCount = bits === 0 ? 2 ** 32 : 2 ** (32 - bits);

	let firstHost: number;
	let lastHost: number;
	let usableHosts: number;
	if (bits === 32) {
		// /32 单主机
		firstHost = addr;
		lastHost = addr;
		usableHosts = 1;
	} else if (bits === 31) {
		// /31 点对点链路 (RFC 3021)
		firstHost = network;
		lastHost = broadcast;
		usableHosts = 2;
	} else {
		firstHost = (network + 1) >>> 0;
		lastHost = (broadcast - 1) >>> 0;
		usableHosts = Math.max(0, hostCount - 2);
	}

	return {
		cidr: `${intToIp(addr)}/${bits}`,
		address: intToIp(addr),
		mask: intToIp(mask),
		maskBits: bits,
		network: intToIp(network),
		broadcast: intToIp(broadcast),
		firstHost: intToIp(firstHost),
		lastHost: intToIp(lastHost),
		hostCount,
		usableHosts,
		wildcard: intToIp(wildcard),
		binary: {
			address: toBinaryDotted(addr),
			mask: toBinaryDotted(mask),
			network: toBinaryDotted(network),
			broadcast: toBinaryDotted(broadcast),
		},
		isPrivate: isPrivateInt(addr),
	};
};

/* ═══════════════════════════════════════════════════════════════
   IP <-> 整数 互转
   ═══════════════════════════════════════════════════════════════ */

/**
 * 点分十进制 IPv4 → 32 位无符号整数
 *
 * 失败抛错 (非 4 段 / 段越界 / 含非数字字符).
 */
export const ipToInt = (ip: string): number => {
	if (typeof ip !== "string") {
		throw new TypeError("ipToInt 输入必须是字符串");
	}
	const parts = ip.trim().split(".");
	if (parts.length !== 4) {
		throw new Error(`非法 IPv4: "${ip}", 必须是 4 段点分形式`);
	}
	let n = 0;
	for (let i = 0; i < 4; i++) {
		const seg = parts[i];
		if (!/^\d{1,3}$/.test(seg)) {
			throw new Error(`非法 IPv4 段: "${seg}", 必须是 0-255 之间的整数`);
		}
		const v = Number(seg);
		if (v < 0 || v > 255) {
			throw new Error(`IPv4 段越界: ${v}, 必须是 0-255`);
		}
		n = ((n << 8) | v) >>> 0;
	}
	return n >>> 0;
};

/**
 * 32 位无符号整数 → 点分十进制 IPv4
 */
export const intToIp = (n: number): string => {
	if (typeof n !== "number" || !Number.isFinite(n)) {
		throw new TypeError("intToIp 输入必须是有限数字");
	}
	const u = (n >>> 0);
	return [
		(u >>> 24) & 0xff,
		(u >>> 16) & 0xff,
		(u >>> 8) & 0xff,
		u & 0xff,
	].join(".");
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 32 位整数 → 二进制点分形式 (例如 "11000000.10101000.00000001.00000001")
 */
const toBinaryDotted = (n: number): string => {
	const u = n >>> 0;
	const segs: string[] = [];
	for (let i = 3; i >= 0; i--) {
		const byte = (u >>> (i * 8)) & 0xff;
		segs.push(byte.toString(2).padStart(8, "0"));
	}
	return segs.join(".");
};

/**
 * 判断 32 位整数是否落在私有段 / 回环段
 *
 * 范围:
 * - 10.0.0.0/8         → 0x0A000000 ~ 0x0AFFFFFF
 * - 172.16.0.0/12      → 0xAC100000 ~ 0xAC1FFFFF
 * - 192.168.0.0/16     → 0xC0A80000 ~ 0xC0A8FFFF
 * - 127.0.0.0/8        → 0x7F000000 ~ 0x7FFFFFFF
 */
const isPrivateInt = (n: number): boolean => {
	const u = n >>> 0;
	if (u >= 0x0a000000 && u <= 0x0affffff) return true;
	if (u >= 0xac100000 && u <= 0xac1fffff) return true;
	if (u >= 0xc0a80000 && u <= 0xc0a8ffff) return true;
	if (u >= 0x7f000000 && u <= 0x7fffffff) return true;
	return false;
};
