/**
 * date-time/lib.test.ts — 日期时间多格式互转测试
 *
 * 覆盖:
 * - parseDate: 数字 / 字符串数字 / ISO / 异常
 * - dateToForms: 6 种字段填充正确
 * - 互逆: parseDate(dateToForms(d).iso) 还原
 */

import { describe, it, expect } from "vitest";
import { parseDate, dateToForms } from "./lib";

describe("parseDate — 数字 / 字符串数字", () => {
	it("number 毫秒时间戳", () => {
		const d = parseDate(1705320000000);
		expect(d.getTime()).toBe(1705320000000);
	});

	it("10 位数字字符串 → 秒级时间戳", () => {
		const d = parseDate("1705320000");
		expect(d.getTime()).toBe(1705320000 * 1000);
	});

	it("13 位数字字符串 → 毫秒级时间戳", () => {
		const d = parseDate("1705320000000");
		expect(d.getTime()).toBe(1705320000000);
	});

	it("0 → 1970-01-01T00:00:00.000Z", () => {
		const d = parseDate(0);
		expect(d.toISOString()).toBe("1970-01-01T00:00:00.000Z");
	});

	it("数字字符串 0 → 同上 (按秒处理)", () => {
		const d = parseDate("0");
		expect(d.getTime()).toBe(0);
	});

	it("负数时间戳 (1970 之前)", () => {
		const d = parseDate(-1000);
		expect(d.getTime()).toBe(-1000);
	});
});

describe("parseDate — 字符串日期", () => {
	it("ISO 8601 字符串", () => {
		const d = parseDate("2024-01-15T12:00:00Z");
		expect(d.toISOString()).toBe("2024-01-15T12:00:00.000Z");
	});

	it("ISO 含毫秒", () => {
		const d = parseDate("2024-01-15T12:00:00.456Z");
		expect(d.toISOString()).toBe("2024-01-15T12:00:00.456Z");
	});

	it("RFC 2822 字符串", () => {
		const d = parseDate("Mon, 15 Jan 2024 12:00:00 GMT");
		expect(d.toISOString()).toBe("2024-01-15T12:00:00.000Z");
	});

	it("trim 前后空白", () => {
		const d = parseDate("  2024-01-15T12:00:00Z  ");
		expect(d.toISOString()).toBe("2024-01-15T12:00:00.000Z");
	});
});

describe("parseDate — 异常", () => {
	it("空字符串抛错", () => {
		expect(() => parseDate("")).toThrow();
		expect(() => parseDate("   ")).toThrow();
	});

	it("非法日期字符串抛错", () => {
		expect(() => parseDate("not-a-date")).toThrow();
	});

	it("NaN / Infinity 抛错", () => {
		expect(() => parseDate(NaN)).toThrow();
		expect(() => parseDate(Infinity)).toThrow();
	});

	it("非字符串非数字抛错", () => {
		expect(() => parseDate(null as unknown as string)).toThrow();
		expect(() => parseDate({} as unknown as string)).toThrow();
	});
});

describe("dateToForms — 字段填充", () => {
	it("UTC 锚点 2024-01-15T12:00:00Z", () => {
		const d = new Date("2024-01-15T12:00:00Z");
		const f = dateToForms(d);
		expect(f.unixMs).toBe(1705320000000);
		expect(f.unixSec).toBe(1705320000);
		expect(f.iso).toBe("2024-01-15T12:00:00.000Z");
		expect(f.utc).toBe(d.toUTCString());
		expect(f.rfc2822).toBe(d.toUTCString());
		// local 形式: YYYY-MM-DD HH:MM:SS (与时区相关, 这里只校验格式)
		expect(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(f.local)).toBe(true);
	});

	it("epoch 0 → unix 全 0 + ISO 1970-01-01", () => {
		const d = new Date(0);
		const f = dateToForms(d);
		expect(f.unixMs).toBe(0);
		expect(f.unixSec).toBe(0);
		expect(f.iso).toBe("1970-01-01T00:00:00.000Z");
	});

	it("含毫秒 unixSec 是向下取整", () => {
		const d = new Date(1705320000456);
		const f = dateToForms(d);
		expect(f.unixSec).toBe(1705320000);
		expect(f.unixMs).toBe(1705320000456);
	});

	it("非 Date 实例抛错", () => {
		expect(() =>
			dateToForms("2024-01-15" as unknown as Date),
		).toThrow();
	});

	it("Invalid Date 抛错", () => {
		expect(() => dateToForms(new Date("not-a-date"))).toThrow();
	});
});

describe("date-time — 互逆性", () => {
	it("parseDate(dateToForms(d).iso) 还原", () => {
		const d = new Date("2024-06-15T08:30:45.123Z");
		const f = dateToForms(d);
		const back = parseDate(f.iso);
		expect(back.getTime()).toBe(d.getTime());
	});

	it("parseDate(unixMs 字符串) 还原", () => {
		const d = new Date(1705320000456);
		const f = dateToForms(d);
		const back = parseDate(String(f.unixMs));
		expect(back.getTime()).toBe(d.getTime());
	});

	it("parseDate(unixSec 字符串) 还原 (秒级精度)", () => {
		const d = new Date(1705320000000);
		const f = dateToForms(d);
		const back = parseDate(String(f.unixSec));
		expect(back.getTime()).toBe(d.getTime());
	});

	it("parseDate(rfc2822) 还原 (秒级精度)", () => {
		const d = new Date("2024-01-15T12:00:00Z");
		const f = dateToForms(d);
		const back = parseDate(f.rfc2822);
		// RFC 2822 不含毫秒, 所以只校验秒级一致
		expect(Math.floor(back.getTime() / 1000)).toBe(
			Math.floor(d.getTime() / 1000),
		);
	});
});
