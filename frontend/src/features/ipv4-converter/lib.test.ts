/**
 * ipv4-converter/lib.test.ts — IPv4 多进制互转测试
 *
 * 覆盖:
 * - 5 种输入格式自动识别
 * - 互逆性: dotted → decimal → dotted
 * - 边界: 0.0.0.0 / 255.255.255.255
 * - 异常: 越界 / 非法格式
 */

import { describe, it, expect } from "vitest";
import { convertIpv4 } from "./lib";

describe("convertIpv4 — 点分十进制", () => {
	it("192.168.1.1 解析正确", () => {
		const r = convertIpv4("192.168.1.1");
		expect(r.dotted).toBe("192.168.1.1");
		expect(r.decimal).toBe(3232235777);
		expect(r.hex).toBe("0xC0A80101");
		expect(r.binary).toBe(
			"11000000.10101000.00000001.00000001",
		);
		expect(r.octal).toBe("0o0300.0o0250.0o0001.0o0001");
	});

	it("0.0.0.0 → 全 0", () => {
		const r = convertIpv4("0.0.0.0");
		expect(r.decimal).toBe(0);
		expect(r.hex).toBe("0x00000000");
		expect(r.binary).toBe(
			"00000000.00000000.00000000.00000000",
		);
	});

	it("255.255.255.255 → 全 1", () => {
		const r = convertIpv4("255.255.255.255");
		expect(r.decimal).toBe(0xffffffff >>> 0);
		expect(r.hex).toBe("0xFFFFFFFF");
		expect(r.binary).toBe(
			"11111111.11111111.11111111.11111111",
		);
	});
});

describe("convertIpv4 — 单一十进制", () => {
	it("3232235777 → 192.168.1.1", () => {
		const r = convertIpv4("3232235777");
		expect(r.dotted).toBe("192.168.1.1");
	});

	it("0 → 0.0.0.0", () => {
		const r = convertIpv4("0");
		expect(r.dotted).toBe("0.0.0.0");
	});

	it("4294967295 → 255.255.255.255", () => {
		const r = convertIpv4("4294967295");
		expect(r.dotted).toBe("255.255.255.255");
	});

	it("超出 32 位抛错", () => {
		expect(() => convertIpv4("4294967296")).toThrow();
	});
});

describe("convertIpv4 — 十六进制", () => {
	it("0xC0A80101 → 192.168.1.1", () => {
		const r = convertIpv4("0xC0A80101");
		expect(r.dotted).toBe("192.168.1.1");
	});

	it("0x7F000001 → 127.0.0.1", () => {
		const r = convertIpv4("0x7F000001");
		expect(r.dotted).toBe("127.0.0.1");
	});

	it("小写 0xff 也支持", () => {
		const r = convertIpv4("0xffffffff");
		expect(r.dotted).toBe("255.255.255.255");
	});
});

describe("convertIpv4 — 二进制点分", () => {
	it("11000000.10101000.00000001.00000001 → 192.168.1.1", () => {
		const r = convertIpv4(
			"11000000.10101000.00000001.00000001",
		);
		expect(r.dotted).toBe("192.168.1.1");
	});

	it("纯二进制段会被识别为二进制", () => {
		const r = convertIpv4(
			"00000000.00000000.00000000.00000001",
		);
		expect(r.decimal).toBe(1);
	});
});

describe("convertIpv4 — 八进制点分", () => {
	it("0o0300.0o0250.0o0001.0o0001 → 192.168.1.1", () => {
		const r = convertIpv4("0o0300.0o0250.0o0001.0o0001");
		expect(r.dotted).toBe("192.168.1.1");
	});
});

describe("convertIpv4 — 异常处理", () => {
	it("空字符串抛错", () => {
		expect(() => convertIpv4("")).toThrow();
		expect(() => convertIpv4("   ")).toThrow();
	});

	it("段越界抛错", () => {
		expect(() => convertIpv4("256.0.0.0")).toThrow();
		expect(() => convertIpv4("999.1.1.1")).toThrow();
	});

	it("段数错误抛错", () => {
		expect(() => convertIpv4("1.2.3")).toThrow();
		expect(() => convertIpv4("1.2.3.4.5")).toThrow();
	});

	it("无法识别的格式抛错", () => {
		expect(() => convertIpv4("hello world")).toThrow();
		expect(() => convertIpv4("0xZZ")).toThrow();
	});
});

describe("convertIpv4 — 互逆性", () => {
	const samples = [
		"0.0.0.0",
		"127.0.0.1",
		"192.168.1.1",
		"10.0.0.1",
		"255.255.255.255",
		"8.8.8.8",
		"172.16.0.1",
	];

	it("点分 → 十进制 → 点分还原", () => {
		for (const s of samples) {
			const r1 = convertIpv4(s);
			const r2 = convertIpv4(String(r1.decimal));
			expect(r2.dotted).toBe(s);
		}
	});

	it("点分 → 十六进制 → 点分还原", () => {
		for (const s of samples) {
			const r1 = convertIpv4(s);
			const r2 = convertIpv4(r1.hex);
			expect(r2.dotted).toBe(s);
		}
	});

	it("点分 → 二进制点分 → 点分还原", () => {
		for (const s of samples) {
			const r1 = convertIpv4(s);
			const r2 = convertIpv4(r1.binary);
			expect(r2.dotted).toBe(s);
		}
	});
});
