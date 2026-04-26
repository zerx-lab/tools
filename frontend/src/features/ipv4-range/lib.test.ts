/**
 * ipv4-range/lib.test.ts — IPv4 范围 → CIDR 列表测试
 *
 * 覆盖:
 * - 整段对齐: /24, /16, /0
 * - 不对齐边界: 多 CIDR 块拆分
 * - 单 IP: start === end
 * - ipsBetween 计数正确
 * - 异常: 倒序 / 非法 IP
 */

import { describe, it, expect } from "vitest";
import { expandRange, ipsBetween } from "./lib";

describe("expandRange — 单一对齐块", () => {
	it("192.168.1.0 → 192.168.1.255 = /24", () => {
		expect(expandRange("192.168.1.0", "192.168.1.255")).toEqual([
			"192.168.1.0/24",
		]);
	});

	it("10.0.0.0 → 10.0.255.255 = /16", () => {
		expect(expandRange("10.0.0.0", "10.0.255.255")).toEqual([
			"10.0.0.0/16",
		]);
	});

	it("0.0.0.0 → 255.255.255.255 = /0", () => {
		expect(expandRange("0.0.0.0", "255.255.255.255")).toEqual([
			"0.0.0.0/0",
		]);
	});

	it("192.168.1.0 → 192.168.1.3 = /30", () => {
		expect(expandRange("192.168.1.0", "192.168.1.3")).toEqual([
			"192.168.1.0/30",
		]);
	});
});

describe("expandRange — 单 IP", () => {
	it("start === end 输出 /32", () => {
		expect(expandRange("192.168.1.10", "192.168.1.10")).toEqual([
			"192.168.1.10/32",
		]);
	});

	it("0.0.0.0 单点", () => {
		expect(expandRange("0.0.0.0", "0.0.0.0")).toEqual(["0.0.0.0/32"]);
	});
});

describe("expandRange — 不对齐范围 → 多块", () => {
	it("192.168.1.10 → 192.168.1.20 拆为多块", () => {
		const blocks = expandRange("192.168.1.10", "192.168.1.20");
		// 必须能完整覆盖且不重叠
		expect(blocks.length).toBeGreaterThan(1);
		expect(blocks.length).toBeLessThanOrEqual(8);
		// 第一块从 .10 起
		expect(blocks[0].startsWith("192.168.1.10/")).toBe(true);
	});

	it("192.168.1.1 → 192.168.1.6 拆为最少块", () => {
		// 1 = /32, 2-3 = /31, 4-6 = /31 + /32 → 共 4 块
		const blocks = expandRange("192.168.1.1", "192.168.1.6");
		expect(blocks).toEqual([
			"192.168.1.1/32",
			"192.168.1.2/31",
			"192.168.1.4/31",
			"192.168.1.6/32",
		]);
	});

	it("跨 /24 边界", () => {
		const blocks = expandRange("192.168.1.128", "192.168.2.127");
		// 128-255 = /25, 2.0-2.127 = /25 → 共 2 块
		expect(blocks).toEqual([
			"192.168.1.128/25",
			"192.168.2.0/25",
		]);
	});
});

describe("expandRange — 异常处理", () => {
	it("起始 > 终止抛错", () => {
		expect(() =>
			expandRange("192.168.1.10", "192.168.1.5"),
		).toThrow();
	});

	it("非法 IP 抛错", () => {
		expect(() => expandRange("256.0.0.0", "192.168.1.1")).toThrow();
		expect(() => expandRange("192.168.1.1", "abc")).toThrow();
	});
});

describe("ipsBetween — 计数", () => {
	it("/24 → 256", () => {
		expect(ipsBetween("192.168.1.0", "192.168.1.255")).toBe(256);
	});

	it("单点 → 1", () => {
		expect(ipsBetween("10.0.0.5", "10.0.0.5")).toBe(1);
	});

	it("/30 → 4", () => {
		expect(ipsBetween("192.168.1.0", "192.168.1.3")).toBe(4);
	});

	it("全 IPv4 范围 → 2^32", () => {
		expect(ipsBetween("0.0.0.0", "255.255.255.255")).toBe(2 ** 32);
	});

	it("起始 > 终止抛错", () => {
		expect(() => ipsBetween("10.0.0.10", "10.0.0.1")).toThrow();
	});
});
