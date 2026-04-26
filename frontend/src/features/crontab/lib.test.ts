/**
 * crontab/lib.test.ts — Cron 表达式解析 + 下次触发时间预测测试
 *
 * 覆盖:
 * - parseCron: 5 段 / 别名 / @reboot / 异常
 * - describeCron: 中文描述
 * - nextTriggerTimes: 已知时刻起算正确预测
 * - 字段语法: 星号 / 步进 (星号斜杠 n) / a-b / a,b,c / 1-10 步进 2
 */

import { describe, it, expect } from "vitest";
import { parseCron, describeCron, nextTriggerTimes } from "./lib";

describe("parseCron — 基础", () => {
	it("5 段表达式正确拆分", () => {
		const p = parseCron("*/5 * * * *");
		expect(p.minute).toBe("*/5");
		expect(p.hour).toBe("*");
		expect(p.dayOfMonth).toBe("*");
		expect(p.month).toBe("*");
		expect(p.dayOfWeek).toBe("*");
	});

	it("额外空白被规范化", () => {
		const p = parseCron("  0   9   *   *   1-5  ");
		expect(p.minute).toBe("0");
		expect(p.hour).toBe("9");
		expect(p.dayOfWeek).toBe("1-5");
	});

	it("@daily 展开为 0 0 * * *", () => {
		const p = parseCron("@daily");
		expect(p.minute).toBe("0");
		expect(p.hour).toBe("0");
		expect(p.dayOfMonth).toBe("*");
		expect(p.month).toBe("*");
		expect(p.dayOfWeek).toBe("*");
	});

	it("@hourly / @weekly / @monthly / @yearly", () => {
		expect(parseCron("@hourly").minute).toBe("0");
		expect(parseCron("@weekly").dayOfWeek).toBe("0");
		expect(parseCron("@monthly").dayOfMonth).toBe("1");
		expect(parseCron("@yearly").month).toBe("1");
	});

	it("@reboot 返回占位结构", () => {
		const p = parseCron("@reboot");
		expect(p.minute).toBe("@reboot");
	});
});

describe("parseCron — 异常", () => {
	it("空字符串抛错", () => {
		expect(() => parseCron("")).toThrow();
		expect(() => parseCron("   ")).toThrow();
	});

	it("段数错误抛错", () => {
		expect(() => parseCron("* * * *")).toThrow();
		expect(() => parseCron("* * * * * *")).toThrow();
	});

	it("非法字段值抛错", () => {
		expect(() => parseCron("60 * * * *")).toThrow(); // 分钟越界
		expect(() => parseCron("* 24 * * *")).toThrow(); // 小时越界
		expect(() => parseCron("* * 32 * *")).toThrow(); // 日越界
		expect(() => parseCron("* * * 13 *")).toThrow(); // 月越界
		expect(() => parseCron("* * * * 8")).toThrow(); // 周越界
	});

	it("非法语法抛错", () => {
		expect(() => parseCron("abc * * * *")).toThrow();
		expect(() => parseCron("*/0 * * * *")).toThrow(); // 步进 0
		expect(() => parseCron("5-2 * * * *")).toThrow(); // 反向区间
	});
});

describe("parseCron — 字段语法", () => {
	it("*/n 步进合法", () => {
		expect(() => parseCron("*/5 * * * *")).not.toThrow();
		expect(() => parseCron("*/15 * * * *")).not.toThrow();
	});

	it("a-b 区间合法", () => {
		expect(() => parseCron("0 9-17 * * *")).not.toThrow();
	});

	it("a,b,c 列表合法", () => {
		expect(() => parseCron("0,15,30,45 * * * *")).not.toThrow();
	});

	it("a-b/n 区间步进合法", () => {
		expect(() => parseCron("1-10/2 * * * *")).not.toThrow();
	});

	it("dayOfWeek 7 等价 0 (周日)", () => {
		expect(() => parseCron("0 0 * * 7")).not.toThrow();
	});
});

describe("describeCron — 中文描述", () => {
	it("@daily → 含 0 时 0 分", () => {
		const d = describeCron("@daily");
		expect(d).toContain("0 时");
		expect(d).toContain("0 分");
	});

	it("*/5 * * * * → 含 '每 5 分钟'", () => {
		const d = describeCron("*/5 * * * *");
		expect(d).toContain("每 5 分钟");
	});

	it("0 9 * * 1-5 → 含 9 时 0 分 + 周一至周五", () => {
		const d = describeCron("0 9 * * 1-5");
		expect(d).toContain("9 时");
		expect(d).toContain("0 分");
		expect(d).toContain("周一");
		expect(d).toContain("周五");
	});

	it("@hourly → 描述含 0 分 + 每小时", () => {
		const d = describeCron("@hourly");
		expect(d).toContain("每小时");
		expect(d).toContain("0 分");
	});

	it("* * * * * → 每分钟", () => {
		expect(describeCron("* * * * *")).toBe("每分钟");
	});

	it("@reboot → 启动时触发提示", () => {
		const d = describeCron("@reboot");
		expect(d).toContain("启动");
		expect(d).toContain("无法预测");
	});

	it("0 0 1 1 * → 含 一月 + 1 日", () => {
		const d = describeCron("0 0 1 1 *");
		expect(d).toContain("一月");
		expect(d).toContain("1 日");
	});
});

describe("nextTriggerTimes — 基础预测", () => {
	it("@hourly 从 2024-01-01 00:30:00 起 → 下 3 次为整点", () => {
		const from = new Date("2024-01-01T00:30:00");
		const next = nextTriggerTimes("@hourly", 3, from);
		expect(next).toHaveLength(3);
		expect(next[0].getMinutes()).toBe(0);
		expect(next[0].getHours()).toBe(1);
		expect(next[1].getHours()).toBe(2);
		expect(next[2].getHours()).toBe(3);
	});

	it("*/5 * * * * 每 5 分钟一次", () => {
		const from = new Date("2024-01-01T00:00:00");
		const next = nextTriggerTimes("*/5 * * * *", 4, from);
		expect(next.map((d) => d.getMinutes())).toEqual([5, 10, 15, 20]);
	});

	it("0 9 * * 1-5 工作日 9 点", () => {
		// 2024-01-01 是周一
		const from = new Date("2024-01-01T00:00:00");
		const next = nextTriggerTimes("0 9 * * 1-5", 5, from);
		expect(next).toHaveLength(5);
		// 全部是 9:00, 全部是周一到周五 (1-5)
		for (const d of next) {
			expect(d.getHours()).toBe(9);
			expect(d.getMinutes()).toBe(0);
			const dow = d.getDay();
			expect(dow >= 1 && dow <= 5).toBe(true);
		}
	});

	it("@daily 从 2024-01-01 12:00:00 → 下次为次日 00:00", () => {
		const from = new Date("2024-01-01T12:00:00");
		const next = nextTriggerTimes("@daily", 1, from);
		expect(next[0].getDate()).toBe(2);
		expect(next[0].getHours()).toBe(0);
		expect(next[0].getMinutes()).toBe(0);
	});

	it("@monthly 从月中 → 下次为下月 1 号 00:00", () => {
		const from = new Date("2024-01-15T12:00:00");
		const next = nextTriggerTimes("@monthly", 1, from);
		expect(next[0].getMonth()).toBe(1); // 2 月 (0-based)
		expect(next[0].getDate()).toBe(1);
		expect(next[0].getHours()).toBe(0);
	});

	it("@yearly 从年中 → 下次为次年 1/1 00:00", () => {
		const from = new Date("2024-06-15T12:00:00");
		const next = nextTriggerTimes("@yearly", 1, from);
		expect(next[0].getFullYear()).toBe(2025);
		expect(next[0].getMonth()).toBe(0);
		expect(next[0].getDate()).toBe(1);
	});

	it("0,30 * * * * 半小时一次", () => {
		const from = new Date("2024-01-01T00:00:00");
		const next = nextTriggerTimes("0,30 * * * *", 4, from);
		expect(next.map((d) => d.getMinutes())).toEqual([30, 0, 30, 0]);
	});
});

describe("nextTriggerTimes — 异常", () => {
	it("@reboot 抛错", () => {
		expect(() => nextTriggerTimes("@reboot", 1)).toThrow(/无法预测/);
	});

	it("count 非正整数抛错", () => {
		expect(() => nextTriggerTimes("@daily", 0)).toThrow();
		expect(() => nextTriggerTimes("@daily", -1)).toThrow();
		expect(() => nextTriggerTimes("@daily", 1.5)).toThrow();
	});

	it("非法表达式抛错", () => {
		expect(() => nextTriggerTimes("60 * * * *", 1)).toThrow();
	});
});

describe("nextTriggerTimes — count 数量", () => {
	it("返回数量等于 count", () => {
		const next = nextTriggerTimes("@hourly", 10);
		expect(next).toHaveLength(10);
	});

	it("严格递增", () => {
		const next = nextTriggerTimes("@hourly", 5);
		for (let i = 1; i < next.length; i++) {
			expect(next[i].getTime()).toBeGreaterThan(next[i - 1].getTime());
		}
	});
});
