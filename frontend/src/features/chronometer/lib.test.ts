/**
 * chronometer/lib.test.ts — 高精度秒表 + 圈速计算测试
 *
 * 覆盖:
 * - computeLaps: 空 / 单 checkpoint / 多 checkpoint
 * - cumMs / lapMs 字段正确性
 * - formatTime: 0 / ms / 复合 / NaN / 负数
 */

import { describe, it, expect } from "vitest";
import { computeLaps, formatTime } from "./lib";

describe("computeLaps — 基础", () => {
	it("空数组 → 空圈", () => {
		expect(computeLaps([])).toEqual([]);
	});

	it("仅 start (1 个 checkpoint) → 空圈", () => {
		expect(computeLaps([1000])).toEqual([]);
	});

	it("start + 1 lap → 1 圈", () => {
		const laps = computeLaps([1000, 1500]);
		expect(laps).toEqual([{ lap: 1, cumMs: 500, lapMs: 500 }]);
	});

	it("start + 多 lap, cumMs 与 lapMs 计算正确", () => {
		const laps = computeLaps([1000, 1500, 2300, 2800]);
		expect(laps).toEqual([
			{ lap: 1, cumMs: 500, lapMs: 500 },
			{ lap: 2, cumMs: 1300, lapMs: 800 },
			{ lap: 3, cumMs: 1800, lapMs: 500 },
		]);
	});

	it("start = 0 时 cumMs = checkpoint", () => {
		const laps = computeLaps([0, 100, 250, 500]);
		expect(laps[0].cumMs).toBe(100);
		expect(laps[1].cumMs).toBe(250);
		expect(laps[2].cumMs).toBe(500);
	});

	it("圈编号从 1 起递增", () => {
		const laps = computeLaps([0, 100, 200, 300, 400]);
		expect(laps.map((l) => l.lap)).toEqual([1, 2, 3, 4]);
	});

	it("非数字 checkpoint 抛错", () => {
		expect(() =>
			computeLaps([0, NaN as unknown as number, 100]),
		).toThrow();
		expect(() =>
			computeLaps([0, "100" as unknown as number]),
		).toThrow();
	});

	it("非数组输入抛错", () => {
		expect(() => computeLaps(null as unknown as number[])).toThrow();
	});

	it("浮点 checkpoint (performance.now 风格)", () => {
		const laps = computeLaps([1000.5, 1500.25, 2000.125]);
		expect(laps[0].lapMs).toBeCloseTo(499.75, 6);
		expect(laps[1].lapMs).toBeCloseTo(499.875, 6);
	});
});

describe("formatTime — 基础", () => {
	it("0 ms → 00:00:00.000", () => {
		expect(formatTime(0, true)).toBe("00:00:00.000");
	});

	it("0 ms 不带 ms → 00:00:00", () => {
		expect(formatTime(0, false)).toBe("00:00:00");
	});

	it("83456 ms → 00:01:23.456", () => {
		expect(formatTime(83456, true)).toBe("00:01:23.456");
	});

	it("83456 ms 不带 ms → 00:01:23", () => {
		expect(formatTime(83456, false)).toBe("00:01:23");
	});

	it("3661000 ms → 01:01:01.000", () => {
		expect(formatTime(3661000, true)).toBe("01:01:01.000");
	});

	it("3600000 ms → 01:00:00", () => {
		expect(formatTime(3600000, false)).toBe("01:00:00");
	});

	it("默认 withMs = true", () => {
		expect(formatTime(1234)).toBe("00:00:01.234");
	});
});

describe("formatTime — 边界", () => {
	it("超过 99h 仍能显示 (100:00:00)", () => {
		const ms = 100 * 3_600_000;
		expect(formatTime(ms, false)).toBe("100:00:00");
	});

	it("毫秒补齐 3 位", () => {
		expect(formatTime(5, true)).toBe("00:00:00.005");
		expect(formatTime(50, true)).toBe("00:00:00.050");
	});

	it("负数前面加 '-'", () => {
		expect(formatTime(-1234, true)).toBe("-00:00:01.234");
	});

	it("NaN → 占位符", () => {
		expect(formatTime(NaN, true)).toBe("--:--:--.---");
		expect(formatTime(NaN, false)).toBe("--:--:--");
	});

	it("Infinity → ∞", () => {
		expect(formatTime(Infinity, true)).toBe("∞");
	});

	it("整秒不显示多余毫秒位", () => {
		expect(formatTime(1000, true)).toBe("00:00:01.000");
		expect(formatTime(1000, false)).toBe("00:00:01");
	});
});

describe("formatTime — 互逆性 (与 lap cumMs 对齐)", () => {
	it("computeLaps 输出可直接喂给 formatTime", () => {
		const laps = computeLaps([0, 1234, 5678]);
		expect(formatTime(laps[0].cumMs, true)).toBe("00:00:01.234");
		expect(formatTime(laps[1].cumMs, true)).toBe("00:00:05.678");
	});
});
