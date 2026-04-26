/**
 * uuid/lib.test — UUID 生成与校验测试
 */

import { describe, it, expect } from "vitest";
import {
	generateUuid,
	generateBatch,
	isValidUuid,
	getUuidVersion,
} from "./lib";

describe("generateUuid", () => {
	it("生成 v4 UUID 长度为 36 且格式合法", () => {
		const id = generateUuid("v4");
		expect(id).toHaveLength(36);
		expect(isValidUuid(id)).toBe(true);
	});

	it("生成 v1 UUID 合法", () => {
		const id = generateUuid("v1");
		expect(isValidUuid(id)).toBe(true);
		expect(getUuidVersion(id)).toBe(1);
	});

	it("生成 v7 UUID 合法且版本号正确", () => {
		const id = generateUuid("v7");
		expect(isValidUuid(id)).toBe(true);
		expect(getUuidVersion(id)).toBe(7);
	});

	it("生成 nil UUID 为全零", () => {
		expect(generateUuid("nil")).toBe(
			"00000000-0000-0000-0000-000000000000",
		);
	});

	it("两次 v4 生成结果不同", () => {
		expect(generateUuid("v4")).not.toBe(generateUuid("v4"));
	});

	it("不支持的版本抛错", () => {
		expect(() =>
			generateUuid("v9" as unknown as "v4"),
		).toThrow();
	});
});

describe("generateBatch", () => {
	it("生成指定数量的 v4 UUID, 全部合法且互不相同", () => {
		const arr = generateBatch("v4", 5);
		expect(arr).toHaveLength(5);
		for (const id of arr) {
			expect(isValidUuid(id)).toBe(true);
		}
		expect(new Set(arr).size).toBe(5);
	});

	it("v7 批量生成全部合法", () => {
		const arr = generateBatch("v7", 3);
		for (const id of arr) {
			expect(getUuidVersion(id)).toBe(7);
		}
	});

	it("count=0 抛错", () => {
		expect(() => generateBatch("v4", 0)).toThrow();
	});

	it("count > 1000 抛错", () => {
		expect(() => generateBatch("v4", 1001)).toThrow();
	});

	it("count 非整数抛错", () => {
		expect(() => generateBatch("v4", 1.5)).toThrow();
	});

	it("nil 批量生成全部为 NIL", () => {
		const arr = generateBatch("nil", 3);
		for (const id of arr) {
			expect(id).toBe("00000000-0000-0000-0000-000000000000");
		}
	});
});

describe("isValidUuid", () => {
	it("合法 UUID 返回 true", () => {
		expect(isValidUuid("9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d")).toBe(true);
	});

	it("NIL UUID 返回 true", () => {
		expect(isValidUuid("00000000-0000-0000-0000-000000000000")).toBe(true);
	});

	it("大写也合法", () => {
		expect(isValidUuid("9B1DEB4D-3B7D-4BAD-9BDD-2B0D7B3DCB6D")).toBe(true);
	});

	it("缺少分隔符返回 false", () => {
		expect(isValidUuid("9b1deb4d3b7d4bad9bdd2b0d7b3dcb6d")).toBe(false);
	});

	it("含非 hex 字符返回 false", () => {
		expect(isValidUuid("9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6z")).toBe(false);
	});

	it("空字符串返回 false", () => {
		expect(isValidUuid("")).toBe(false);
	});

	it("非字符串返回 false", () => {
		expect(isValidUuid(123 as unknown as string)).toBe(false);
	});
});

describe("getUuidVersion", () => {
	it("v4 → 4", () => {
		expect(getUuidVersion(generateUuid("v4"))).toBe(4);
	});

	it("v1 → 1", () => {
		expect(getUuidVersion(generateUuid("v1"))).toBe(1);
	});

	it("v7 → 7", () => {
		expect(getUuidVersion(generateUuid("v7"))).toBe(7);
	});

	it("NIL → null", () => {
		expect(getUuidVersion("00000000-0000-0000-0000-000000000000")).toBeNull();
	});

	it("非法字符串 → null", () => {
		expect(getUuidVersion("not-a-uuid")).toBeNull();
	});
});
