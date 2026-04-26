/**
 * ipv4-subnet/lib.test.ts — IPv4 子网计算测试
 *
 * 覆盖:
 * - happy: /0, /8, /16, /24, /30 主流掩码
 * - 边界: /31 (点对点) / /32 (单主机)
 * - 私有段判定: 10/8, 172.16/12, 192.168/16, 127/8
 * - ipToInt / intToIp 互逆
 * - 异常: 非法掩码 / 非法段
 */

import { describe, it, expect } from "vitest";
import { parseCidr, ipToInt, intToIp } from "./lib";

describe("ipToInt / intToIp 互逆", () => {
	it("0.0.0.0 ↔ 0", () => {
		expect(ipToInt("0.0.0.0")).toBe(0);
		expect(intToIp(0)).toBe("0.0.0.0");
	});

	it("255.255.255.255 ↔ 0xFFFFFFFF", () => {
		expect(ipToInt("255.255.255.255")).toBe(0xffffffff >>> 0);
		expect(intToIp(0xffffffff)).toBe("255.255.255.255");
	});

	it("192.168.1.1 互逆", () => {
		const n = ipToInt("192.168.1.1");
		expect(n).toBe(0xc0a80101 >>> 0);
		expect(intToIp(n)).toBe("192.168.1.1");
	});

	it("非法 IP 抛错", () => {
		expect(() => ipToInt("256.0.0.0")).toThrow();
		expect(() => ipToInt("1.2.3")).toThrow();
		expect(() => ipToInt("a.b.c.d")).toThrow();
		expect(() => ipToInt("")).toThrow();
	});

	it("整数高位 1 不被符号位扭曲", () => {
		// 240.0.0.0 高位为 1, 验证 >>> 0 处理正确
		const n = ipToInt("240.0.0.0");
		expect(n).toBeGreaterThan(0);
		expect(intToIp(n)).toBe("240.0.0.0");
	});
});

describe("parseCidr — /24 经典内网", () => {
	it("192.168.1.10/24 字段正确", () => {
		const r = parseCidr("192.168.1.10/24");
		expect(r.maskBits).toBe(24);
		expect(r.mask).toBe("255.255.255.0");
		expect(r.network).toBe("192.168.1.0");
		expect(r.broadcast).toBe("192.168.1.255");
		expect(r.firstHost).toBe("192.168.1.1");
		expect(r.lastHost).toBe("192.168.1.254");
		expect(r.hostCount).toBe(256);
		expect(r.usableHosts).toBe(254);
		expect(r.wildcard).toBe("0.0.0.255");
		expect(r.isPrivate).toBe(true);
	});

	it("/24 二进制对齐含点分隔符", () => {
		const r = parseCidr("192.168.1.10/24");
		expect(r.binary.address).toBe(
			"11000000.10101000.00000001.00001010",
		);
		expect(r.binary.mask).toBe(
			"11111111.11111111.11111111.00000000",
		);
	});
});

describe("parseCidr — /16 与 /8", () => {
	it("172.16.0.5/16 私有段, 65536 地址", () => {
		const r = parseCidr("172.16.0.5/16");
		expect(r.maskBits).toBe(16);
		expect(r.network).toBe("172.16.0.0");
		expect(r.broadcast).toBe("172.16.255.255");
		expect(r.hostCount).toBe(65536);
		expect(r.usableHosts).toBe(65534);
		expect(r.isPrivate).toBe(true);
	});

	it("10.0.0.1/8 私有段", () => {
		const r = parseCidr("10.0.0.1/8");
		expect(r.network).toBe("10.0.0.0");
		expect(r.broadcast).toBe("10.255.255.255");
		expect(r.usableHosts).toBe(16777214);
		expect(r.isPrivate).toBe(true);
	});

	it("8.8.8.8/24 公网段, isPrivate=false", () => {
		const r = parseCidr("8.8.8.8/24");
		expect(r.isPrivate).toBe(false);
	});

	it("127.0.0.1/8 回环段算 private", () => {
		const r = parseCidr("127.0.0.1/8");
		expect(r.isPrivate).toBe(true);
	});
});

describe("parseCidr — /30 边界", () => {
	it("192.168.1.0/30 仅 4 地址 / 2 可用", () => {
		const r = parseCidr("192.168.1.0/30");
		expect(r.hostCount).toBe(4);
		expect(r.usableHosts).toBe(2);
		expect(r.network).toBe("192.168.1.0");
		expect(r.firstHost).toBe("192.168.1.1");
		expect(r.lastHost).toBe("192.168.1.2");
		expect(r.broadcast).toBe("192.168.1.3");
	});
});

describe("parseCidr — /31 点对点 (RFC 3021)", () => {
	it("/31 仅 2 地址, usableHosts=2", () => {
		const r = parseCidr("192.168.1.0/31");
		expect(r.hostCount).toBe(2);
		expect(r.usableHosts).toBe(2);
		expect(r.firstHost).toBe("192.168.1.0");
		expect(r.lastHost).toBe("192.168.1.1");
	});

	it("/31 wildcard = 0.0.0.1", () => {
		const r = parseCidr("10.0.0.0/31");
		expect(r.wildcard).toBe("0.0.0.1");
	});
});

describe("parseCidr — /32 单主机", () => {
	it("/32 单主机, usableHosts=1", () => {
		const r = parseCidr("192.168.1.10/32");
		expect(r.hostCount).toBe(1);
		expect(r.usableHosts).toBe(1);
		expect(r.network).toBe("192.168.1.10");
		expect(r.broadcast).toBe("192.168.1.10");
		expect(r.firstHost).toBe("192.168.1.10");
		expect(r.lastHost).toBe("192.168.1.10");
		expect(r.mask).toBe("255.255.255.255");
	});
});

describe("parseCidr — /0 全互联网", () => {
	it("/0 hostCount=2^32", () => {
		const r = parseCidr("0.0.0.0/0");
		expect(r.hostCount).toBe(2 ** 32);
		expect(r.mask).toBe("0.0.0.0");
		expect(r.network).toBe("0.0.0.0");
		expect(r.broadcast).toBe("255.255.255.255");
		expect(r.wildcard).toBe("255.255.255.255");
	});
});

describe("parseCidr — 异常处理", () => {
	it("非法掩码位抛错", () => {
		expect(() => parseCidr("192.168.1.1/33")).toThrow();
		expect(() => parseCidr("192.168.1.1/-1")).toThrow();
		expect(() => parseCidr("192.168.1.1/abc")).toThrow();
	});

	it("非法 IP 抛错", () => {
		expect(() => parseCidr("999.0.0.1/24")).toThrow();
		expect(() => parseCidr("/24")).toThrow();
	});

	it("空字符串抛错", () => {
		expect(() => parseCidr("")).toThrow();
		expect(() => parseCidr("   ")).toThrow();
	});

	it("省略 / 时按 /32 处理", () => {
		const r = parseCidr("192.168.1.1");
		expect(r.maskBits).toBe(32);
		expect(r.usableHosts).toBe(1);
	});
});
