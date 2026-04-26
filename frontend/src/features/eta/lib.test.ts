/**
 * eta/lib.test.ts — 进度 + 速率 → 剩余时间估算测试
 *
 * 覆盖:
 * - calculateEta: 正常 / 完成 / 零速率 / 零总量
 * - formatDuration: 0 / ms / s / m / h / d / 复合 / Infinity / NaN / 负数
 * - 异常: 负数输入
 */

import { describe, it, expect } from "vitest";
import { calculateEta, formatDuration } from "./lib";

describe("calculateEta — 正常场景", () => {
	it("50/100, 用了 10 秒 → rate=5, 剩余 10 秒", () => {
		const r = calculateEta({ processed: 50, total: 100, elapsedSec: 10 });
		expect(r.ratePerSec).toBe(5);
		expect(r.remainingSec).toBe(10);
		expect(r.percent).toBe(50);
		expect(r.etaDate).toBeInstanceOf(Date);
	});

	it("25/100, 用了 5 秒 → rate=5, 剩余 15 秒", () => {
		const r = calculateEta({ processed: 25, total: 100, elapsedSec: 5 });
		expect(r.ratePerSec).toBe(5);
		expect(r.remainingSec).toBe(15);
		expect(r.percent).toBe(25);
	});

	it("已完成 100/100 → 剩余 0 秒", () => {
		const r = calculateEta({ processed: 100, total: 100, elapsedSec: 60 });
		expect(r.remainingSec).toBe(0);
		expect(r.percent).toBe(100);
	});

	it("超过总量 110/100 → 剩余 0 (不为负)", () => {
		const r = calculateEta({ processed: 110, total: 100, elapsedSec: 60 });
		expect(r.remainingSec).toBe(0);
		expect(r.percent).toBeCloseTo(110, 9);
	});

	it("etaDate 大致等于 now + remainingSec*1000", () => {
		const r = calculateEta({ processed: 50, total: 100, elapsedSec: 10 });
		const now = Date.now();
		const eta = r.etaDate.getTime();
		// 允许 100ms 抖动
		expect(Math.abs(eta - (now + 10_000))).toBeLessThan(200);
	});
});

describe("calculateEta — 边界场景", () => {
	it("processed=0, elapsedSec>0 → rate=0, 剩余 Infinity", () => {
		const r = calculateEta({ processed: 0, total: 100, elapsedSec: 5 });
		expect(r.ratePerSec).toBe(0);
		expect(r.remainingSec).toBe(Infinity);
		expect(r.percent).toBe(0);
	});

	it("elapsedSec=0 → rate=0, 剩余 Infinity", () => {
		const r = calculateEta({ processed: 50, total: 100, elapsedSec: 0 });
		expect(r.ratePerSec).toBe(0);
		expect(r.remainingSec).toBe(Infinity);
	});

	it("total=0 → percent=0, 剩余 0", () => {
		const r = calculateEta({ processed: 0, total: 0, elapsedSec: 5 });
		expect(r.percent).toBe(0);
		expect(r.remainingSec).toBe(0);
	});
});

describe("calculateEta — 异常处理", () => {
	it("负数 processed 抛错", () => {
		expect(() =>
			calculateEta({ processed: -1, total: 100, elapsedSec: 5 }),
		).toThrow();
	});

	it("负数 total 抛错", () => {
		expect(() =>
			calculateEta({ processed: 50, total: -1, elapsedSec: 5 }),
		).toThrow();
	});

	it("负数 elapsedSec 抛错", () => {
		expect(() =>
			calculateEta({ processed: 50, total: 100, elapsedSec: -1 }),
		).toThrow();
	});

	it("非有限数抛错", () => {
		expect(() =>
			calculateEta({ processed: NaN, total: 100, elapsedSec: 5 }),
		).toThrow();
		expect(() =>
			calculateEta({ processed: 50, total: Infinity, elapsedSec: 5 }),
		).toThrow();
	});
});

describe("formatDuration — 基础", () => {
	it("0 → 0s", () => {
		expect(formatDuration(0)).toBe("0s");
	});

	it("1 → 1s", () => {
		expect(formatDuration(1)).toBe("1s");
	});

	it("60 → 1m", () => {
		expect(formatDuration(60)).toBe("1m");
	});

	it("65 → 1m 5s", () => {
		expect(formatDuration(65)).toBe("1m 5s");
	});

	it("3600 → 1h", () => {
		expect(formatDuration(3600)).toBe("1h");
	});

	it("3661 → 1h 1m 1s", () => {
		expect(formatDuration(3661)).toBe("1h 1m 1s");
	});

	it("86400 → 1d", () => {
		expect(formatDuration(86400)).toBe("1d");
	});

	it("90061 → 1d 1h 1m 1s", () => {
		expect(formatDuration(90061)).toBe("1d 1h 1m 1s");
	});

	it("省略 0 段 — 3600 不显示 0m / 0s", () => {
		expect(formatDuration(3600)).toBe("1h");
		expect(formatDuration(3600 + 60)).toBe("1h 1m");
	});
});

describe("formatDuration — 毫秒级", () => {
	it("0.45 → 450ms", () => {
		expect(formatDuration(0.45)).toBe("450ms");
	});

	it("0.001 → 1ms", () => {
		expect(formatDuration(0.001)).toBe("1ms");
	});

	it("0.0001 → 0s (毫秒舍入到 0)", () => {
		expect(formatDuration(0.0001)).toBe("0s");
	});
});

describe("formatDuration — 特殊值", () => {
	it("Infinity → ∞", () => {
		expect(formatDuration(Infinity)).toBe("∞");
	});

	it("NaN → —", () => {
		expect(formatDuration(NaN)).toBe("—");
	});

	it("负数 -65 → -1m 5s", () => {
		expect(formatDuration(-65)).toBe("-1m 5s");
	});
});
