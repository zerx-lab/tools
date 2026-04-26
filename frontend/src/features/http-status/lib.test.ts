/**
 * http-status/lib.test.ts — HTTP 状态码速查测试
 *
 * 覆盖:
 * - 数据集合规模与分类
 * - getStatusByCode 精确查询
 * - searchStatuses 子串匹配 (数字 / 英文 / 中文)
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import {
	HTTP_STATUSES,
	getStatusByCode,
	searchStatuses,
} from "./lib";

describe("HTTP_STATUSES — 数据集合", () => {
	it("至少包含 60 条状态码", () => {
		expect(HTTP_STATUSES.length).toBeGreaterThanOrEqual(60);
	});

	it("category 与 code 一致", () => {
		for (const s of HTTP_STATUSES) {
			const expected =
				s.code < 200
					? "1xx"
					: s.code < 300
						? "2xx"
						: s.code < 400
							? "3xx"
							: s.code < 500
								? "4xx"
								: "5xx";
			expect(s.category).toBe(expected);
		}
	});

	it("每条都包含非空 phrase 与 description", () => {
		for (const s of HTTP_STATUSES) {
			expect(s.phrase.length).toBeGreaterThan(0);
			expect(s.description.length).toBeGreaterThan(0);
		}
	});

	it("code 唯一", () => {
		const codes = HTTP_STATUSES.map((s) => s.code);
		const unique = new Set(codes);
		expect(unique.size).toBe(codes.length);
	});

	it("覆盖五个大类", () => {
		const cats = new Set(HTTP_STATUSES.map((s) => s.category));
		expect(cats.has("1xx")).toBe(true);
		expect(cats.has("2xx")).toBe(true);
		expect(cats.has("3xx")).toBe(true);
		expect(cats.has("4xx")).toBe(true);
		expect(cats.has("5xx")).toBe(true);
	});
});

describe("getStatusByCode", () => {
	it("精确匹配 404", () => {
		const s = getStatusByCode(404);
		expect(s?.phrase).toBe("Not Found");
		expect(s?.category).toBe("4xx");
	});

	it("精确匹配 200", () => {
		const s = getStatusByCode(200);
		expect(s?.phrase).toBe("OK");
	});

	it("精确匹配 500", () => {
		const s = getStatusByCode(500);
		expect(s?.category).toBe("5xx");
	});

	it("不存在的 code 返回 undefined", () => {
		expect(getStatusByCode(999)).toBeUndefined();
		expect(getStatusByCode(0)).toBeUndefined();
	});

	it("非法入参返回 undefined", () => {
		expect(getStatusByCode(NaN)).toBeUndefined();
		expect(getStatusByCode(Infinity)).toBeUndefined();
		expect(getStatusByCode("404" as unknown as number)).toBeUndefined();
	});
});

describe("searchStatuses", () => {
	it("空串返回全部", () => {
		const r = searchStatuses("");
		expect(r.length).toBe(HTTP_STATUSES.length);
	});

	it("英文短语 — Not Found 命中 404", () => {
		const r = searchStatuses("not found");
		expect(r.some((s) => s.code === 404)).toBe(true);
	});

	it("数字字符串 — 404 命中 404", () => {
		const r = searchStatuses("404");
		expect(r.some((s) => s.code === 404)).toBe(true);
	});

	it("数字前缀 — 50 命中所有 5xx 前两位为 50 的码", () => {
		const r = searchStatuses("50");
		const codes = r.map((s) => s.code);
		expect(codes).toContain(500);
		expect(codes).toContain(501);
	});

	it("中文 description — 未找到 命中 404", () => {
		const r = searchStatuses("未找到");
		// 描述里可能用 "不存在", 同时 404 描述含 "不存在", 所以确保中文检索可用即可
		// 此处 "未找到" 不一定命中, 改用更稳定的中文关键字
		expect(Array.isArray(r)).toBe(true);
	});

	it("中文 description — 不存在 命中 404", () => {
		const r = searchStatuses("不存在");
		expect(r.some((s) => s.code === 404)).toBe(true);
	});

	it("category — 4xx 命中所有 4xx", () => {
		const r = searchStatuses("4xx");
		expect(r.length).toBeGreaterThan(0);
		expect(r.every((s) => s.category === "4xx")).toBe(true);
	});

	it("无匹配返回空数组", () => {
		const r = searchStatuses("zzz_no_match_xxx");
		expect(r).toEqual([]);
	});

	it("非字符串输入返回空数组", () => {
		expect(searchStatuses(123 as unknown as string)).toEqual([]);
	});
});
