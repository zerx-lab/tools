/**
 * random-port/lib.test — 随机端口生成测试
 */

import { describe, it, expect } from "vitest";
import { COMMON_PORTS, generatePorts } from "./lib";

describe("COMMON_PORTS", () => {
	it("包含至少 30 个常用端口", () => {
		expect(COMMON_PORTS.size).toBeGreaterThanOrEqual(30);
	});

	it("包含 80 / 443 / 22 / 3306 / 6379 等高频端口", () => {
		expect(COMMON_PORTS.has(80)).toBe(true);
		expect(COMMON_PORTS.has(443)).toBe(true);
		expect(COMMON_PORTS.has(22)).toBe(true);
		expect(COMMON_PORTS.has(3306)).toBe(true);
		expect(COMMON_PORTS.has(6379)).toBe(true);
		expect(COMMON_PORTS.has(27017)).toBe(true);
	});
});

describe("generatePorts", () => {
	it("默认生成 1 个端口, 在 1024..65535 内", () => {
		const ports = generatePorts();
		expect(ports).toHaveLength(1);
		expect(ports[0]).toBeGreaterThanOrEqual(1024);
		expect(ports[0]).toBeLessThanOrEqual(65535);
	});

	it("count=5 生成 5 个不重复端口", () => {
		const ports = generatePorts({ count: 5 });
		expect(ports).toHaveLength(5);
		expect(new Set(ports).size).toBe(5);
	});

	it("avoidCommon=true 时不会命中 COMMON_PORTS", () => {
		// 多次抽样以提高覆盖率
		for (let i = 0; i < 50; i++) {
			const ports = generatePorts({ count: 3 });
			for (const p of ports) {
				expect(COMMON_PORTS.has(p)).toBe(false);
			}
		}
	});

	it("自定义区间生效", () => {
		const ports = generatePorts({
			count: 10,
			min: 30000,
			max: 30100,
			avoidCommon: false,
		});
		for (const p of ports) {
			expect(p).toBeGreaterThanOrEqual(30000);
			expect(p).toBeLessThanOrEqual(30100);
		}
	});

	it("avoidCommon=false 允许选中常用端口区间", () => {
		// 把区间限定在仅含 80 的窗口, 关闭避开 — 必然返回 80
		const ports = generatePorts({
			count: 1,
			min: 80,
			max: 80,
			avoidCommon: false,
		});
		expect(ports).toEqual([80]);
	});

	it("count 非正整数抛错", () => {
		expect(() => generatePorts({ count: 0 })).toThrow();
		expect(() => generatePorts({ count: -1 })).toThrow();
		expect(() => generatePorts({ count: 1.5 })).toThrow();
	});

	it("非法区间抛错", () => {
		expect(() => generatePorts({ min: 0 })).toThrow();
		expect(() => generatePorts({ max: 70000 })).toThrow();
		expect(() => generatePorts({ min: 9000, max: 8000 })).toThrow();
	});

	it("区间容量不足抛错", () => {
		// [80, 80] 唯一端口被 avoidCommon 排除 → 容量 0
		expect(() =>
			generatePorts({ count: 1, min: 80, max: 80, avoidCommon: true }),
		).toThrow();
	});
});
