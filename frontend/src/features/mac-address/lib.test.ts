/**
 * mac-address/lib.test — MAC 地址生成与校验测试
 */

import { describe, it, expect } from "vitest";
import { generateMac, isValidMac, normalizeMac } from "./lib";

describe("generateMac", () => {
	it("默认生成大写 + 冒号分隔的 17 字符 MAC", () => {
		const mac = generateMac();
		expect(mac).toMatch(/^[0-9A-F]{2}(:[0-9A-F]{2}){5}$/);
	});

	it("默认 MAC 为本地管理 (b1=1) 且单播 (b0=0)", () => {
		for (let i = 0; i < 20; i++) {
			const mac = generateMac();
			const firstByte = parseInt(mac.slice(0, 2), 16);
			expect((firstByte & 0x02) >> 1).toBe(1); // locally administered
			expect(firstByte & 0x01).toBe(0); // unicast
		}
	});

	it("separator='-' 输出短横分隔", () => {
		const mac = generateMac({ separator: "-" });
		expect(mac).toMatch(/^[0-9A-F]{2}(-[0-9A-F]{2}){5}$/);
	});

	it("separator='.' 输出 Cisco 风格", () => {
		const mac = generateMac({ separator: "." });
		expect(mac).toMatch(/^[0-9A-F]{4}\.[0-9A-F]{4}\.[0-9A-F]{4}$/);
	});

	it("separator='' 输出无分隔", () => {
		const mac = generateMac({ separator: "" });
		expect(mac).toMatch(/^[0-9A-F]{12}$/);
	});

	it("uppercase=false 输出小写", () => {
		const mac = generateMac({ uppercase: false });
		expect(mac).toMatch(/^[0-9a-f]{2}(:[0-9a-f]{2}){5}$/);
	});

	it("prefix 固定前 3 字节", () => {
		const mac = generateMac({ prefix: "00:1A:2B" });
		expect(mac.startsWith("00:1A:2B:")).toBe(true);
	});

	it("两次生成结果不同", () => {
		const a = generateMac();
		const b = generateMac();
		expect(a).not.toBe(b);
	});
});

describe("isValidMac", () => {
	it("接受冒号分隔形式", () => {
		expect(isValidMac("AA:BB:CC:DD:EE:FF")).toBe(true);
	});

	it("接受短横分隔形式", () => {
		expect(isValidMac("aa-bb-cc-dd-ee-ff")).toBe(true);
	});

	it("接受 Cisco 点分形式", () => {
		expect(isValidMac("AABB.CCDD.EEFF")).toBe(true);
	});

	it("接受无分隔形式", () => {
		expect(isValidMac("AABBCCDDEEFF")).toBe(true);
	});

	it("长度不足返回 false", () => {
		expect(isValidMac("AA:BB:CC:DD:EE")).toBe(false);
	});

	it("含非 hex 字符返回 false", () => {
		expect(isValidMac("ZZ:BB:CC:DD:EE:FF")).toBe(false);
	});

	it("空字符串返回 false", () => {
		expect(isValidMac("")).toBe(false);
	});

	it("非字符串返回 false", () => {
		expect(isValidMac(123 as unknown as string)).toBe(false);
	});
});

describe("normalizeMac", () => {
	it("混合格式归一化为默认 (大写冒号)", () => {
		expect(normalizeMac("aa-bb-cc-dd-ee-ff")).toBe("AA:BB:CC:DD:EE:FF");
	});

	it("可指定输出分隔符", () => {
		expect(
			normalizeMac("AABBCCDDEEFF", { separator: "." }),
		).toBe("AABB.CCDD.EEFF");
		expect(
			normalizeMac("AA:BB:CC:DD:EE:FF", { separator: "-" }),
		).toBe("AA-BB-CC-DD-EE-FF");
		expect(
			normalizeMac("AA:BB:CC:DD:EE:FF", { separator: "" }),
		).toBe("AABBCCDDEEFF");
	});

	it("uppercase=false 输出小写", () => {
		expect(
			normalizeMac("AA:BB:CC:DD:EE:FF", { uppercase: false }),
		).toBe("aa:bb:cc:dd:ee:ff");
	});

	it("非法输入抛错", () => {
		expect(() => normalizeMac("not-a-mac")).toThrow();
	});
});
