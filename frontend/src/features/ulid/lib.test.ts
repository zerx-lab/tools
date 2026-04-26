/**
 * ulid/lib.test — ULID 生成与校验测试
 */

import { describe, it, expect } from "vitest";
import {
	generateUlid,
	generateBatch,
	isValidUlid,
	decodeUlidTime,
} from "./lib";

describe("generateUlid", () => {
	it("生成 26 字符的 ULID", () => {
		const id = generateUlid();
		expect(id).toHaveLength(26);
		expect(isValidUlid(id)).toBe(true);
	});

	it("两次生成结果不同", () => {
		const a = generateUlid();
		const b = generateUlid();
		expect(a).not.toBe(b);
	});
});

describe("generateBatch", () => {
	it("生成指定数量的 ULID", () => {
		const arr = generateBatch(5);
		expect(arr).toHaveLength(5);
		for (const id of arr) {
			expect(isValidUlid(id)).toBe(true);
		}
	});

	it("同毫秒内字典序严格递增 (monotonic)", () => {
		const arr = generateBatch(50);
		for (let i = 1; i < arr.length; i++) {
			expect(arr[i] > arr[i - 1]).toBe(true);
		}
	});

	it("count 为 0 时抛错", () => {
		expect(() => generateBatch(0)).toThrow();
	});

	it("count 超过 1000 时抛错", () => {
		expect(() => generateBatch(1001)).toThrow();
	});

	it("count 非整数时抛错", () => {
		expect(() => generateBatch(1.5)).toThrow();
	});
});

describe("isValidUlid", () => {
	it("合法 ULID 返回 true", () => {
		expect(isValidUlid("01ARZ3NDEKTSV4RRFFQ69G5FAV")).toBe(true);
	});

	it("小写也合法", () => {
		expect(isValidUlid("01arz3ndektsv4rrffq69g5fav")).toBe(true);
	});

	it("长度不为 26 时返回 false", () => {
		expect(isValidUlid("01ARZ3NDEKTSV4RRFFQ69G5FA")).toBe(false);
		expect(isValidUlid("01ARZ3NDEKTSV4RRFFQ69G5FAV0")).toBe(false);
		expect(isValidUlid("")).toBe(false);
	});

	it("含 Crockford 禁用字符 (I L O U) 时返回 false", () => {
		expect(isValidUlid("01ARZ3NDEKTSV4RRFFQ69G5FAI")).toBe(false);
		expect(isValidUlid("01ARZ3NDEKTSV4RRFFQ69G5FAU")).toBe(false);
	});

	it("非字符串返回 false", () => {
		expect(isValidUlid(123 as unknown as string)).toBe(false);
	});
});

describe("decodeUlidTime", () => {
	it("能从 generateUlid 结果中解出接近 now 的时间", () => {
		const before = Date.now();
		const id = generateUlid();
		const after = Date.now();
		const t = decodeUlidTime(id).getTime();
		expect(t).toBeGreaterThanOrEqual(before);
		expect(t).toBeLessThanOrEqual(after);
	});

	it("非法 ULID 抛错", () => {
		expect(() => decodeUlidTime("not-a-ulid")).toThrow();
	});
});
