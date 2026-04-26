/**
 * ipv4-range/lib.ts — IPv4 范围 → CIDR 列表展开
 *
 * 设计要点:
 * - 经典贪心算法: 从 start 开始, 每一步寻找当前位置可对齐的最大 CIDR 块,
 *   且该块右边界不超过 end, 然后把 start 推到块右边界 + 1, 直至超过 end
 * - 单步可对齐块的位数 = min(由 start 末尾连续 0 位数决定的对齐位数, 剩余范围所能容纳的位数)
 * - 全程使用 32 位无符号整数运算 (>>> 0), 用 number 即可 (2^32 仍能精确表示)
 *
 * @example
 *   expandRange("192.168.1.0", "192.168.1.255")     // ["192.168.1.0/24"]
 *   expandRange("192.168.1.0", "192.168.1.0")       // ["192.168.1.0/32"]
 *   expandRange("0.0.0.0", "255.255.255.255")       // ["0.0.0.0/0"]
 *   ipsBetween("192.168.1.0", "192.168.1.255")      // 256
 */

/* ═══════════════════════════════════════════════════════════════
   IP <-> 整数 (本地副本, 与 ipv4-subnet 解耦)
   ═══════════════════════════════════════════════════════════════ */

/**
 * 点分十进制 IPv4 → 32 位无符号整数
 */
const ipToInt = (ip: string): number => {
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
const intToIp = (n: number): string => {
	const u = n >>> 0;
	return [
		(u >>> 24) & 0xff,
		(u >>> 16) & 0xff,
		(u >>> 8) & 0xff,
		u & 0xff,
	].join(".");
};

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把 [start, end] (闭区间) 展开为最少数量的 CIDR 块
 *
 * 算法 (经典贪心):
 *   while cur <= end:
 *     // 由 cur 末尾连续 0 位数决定的最大对齐位数 (避免跨边界)
 *     align = countTrailingZerosOrAll32(cur)
 *     // 由 (end - cur + 1) 容纳得下的最大块位数
 *     room  = floor(log2(end - cur + 1))
 *     bits  = min(align, room)
 *     输出  cur / (32 - bits)
 *     cur  += 2^bits
 *
 * @example
 *   expandRange("192.168.1.0", "192.168.1.255")  // ["192.168.1.0/24"]
 *   expandRange("192.168.1.10", "192.168.1.20")  // 多块
 */
export const expandRange = (start: string, end: string): string[] => {
	const a = ipToInt(start);
	const b = ipToInt(end);
	if (a > b) {
		throw new Error(
			`起始 IP (${start}) 必须小于等于终止 IP (${end})`,
		);
	}
	const out: string[] = [];
	let cur = a;
	// 用 BigInt 表达"剩余地址数"避免 2^32 溢出 number
	while (cur <= b) {
		// 1) 末尾连续 0 位 → 当前位置可作为多大的 CIDR 块的起点
		const align = cur === 0 ? 32 : countTrailingZeros(cur);
		// 2) 剩余空间容得下多大块 (用 BigInt 安全比较)
		const remaining = BigInt(b) - BigInt(cur) + 1n;
		const roomBits = floorLog2BigInt(remaining);
		const bits = Math.min(align, roomBits);
		const blockSize = bits === 32 ? 0x100000000 : 1 << bits;
		out.push(`${intToIp(cur)}/${32 - bits}`);
		cur += blockSize;
		// 当 bits === 32 (整 IPv4 空间) 时 cur 会溢出超过 0xFFFFFFFF, 自然终止循环
		if (bits === 32) break;
	}
	return out;
};

/**
 * 计算闭区间 [start, end] 内的 IP 数量
 *
 * 注意: 全 IPv4 范围时数量为 2^32, number 仍能精确表达
 */
export const ipsBetween = (start: string, end: string): number => {
	const a = ipToInt(start);
	const b = ipToInt(end);
	if (a > b) {
		throw new Error(
			`起始 IP (${start}) 必须小于等于终止 IP (${end})`,
		);
	}
	// b - a 在 number 范围内可能为 2^32 - 1, +1 后为 2^32 仍精确
	return b - a + 1;
};

/* ═══════════════════════════════════════════════════════════════
   位运算辅助
   ═══════════════════════════════════════════════════════════════ */

/**
 * 计算 32 位整数末尾连续 0 的位数
 *
 * 例:
 *   0b...0000 → 4
 *   0b...0001 → 0
 *   0b...1000 → 3
 *
 * 入参不为 0 时使用 (cur === 0 由调用方特判)
 */
const countTrailingZeros = (n: number): number => {
	const u = n >>> 0;
	if (u === 0) return 32;
	let count = 0;
	let v = u;
	while ((v & 1) === 0) {
		v >>>= 1;
		count++;
	}
	return count;
};

/**
 * floor(log2(n)) — 用 BigInt 实现, 避免 2^32 时 number 转换异常
 *
 * @param n 必须 > 0n
 */
const floorLog2BigInt = (n: bigint): number => {
	if (n <= 0n) {
		throw new Error("floorLog2BigInt 输入必须 > 0");
	}
	let bits = 0;
	let v = n;
	while (v > 1n) {
		v >>= 1n;
		bits++;
	}
	return bits;
};
