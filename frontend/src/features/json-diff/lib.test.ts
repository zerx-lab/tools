/**
 * json-diff/lib.test.ts — JSON 结构化对比测试
 *
 * 覆盖:
 * - 完全相等折叠为 equal
 * - 对象 added / removed / changed
 * - 数组下标 added / removed
 * - 嵌套路径正确生成
 * - diffJsonText 解析错误抛错
 */

import { describe, it, expect } from "vitest";
import { diffJson, diffJsonText, type DiffEntry } from "./lib";

describe("diffJson — 基础", () => {
	it("两侧完全相等 → 单条 equal (path=$)", () => {
		const r = diffJson({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] });
		expect(r).toHaveLength(1);
		expect(r[0].status).toBe("equal");
		expect(r[0].path).toBe("$");
	});

	it("根级原始值不同 → changed", () => {
		const r = diffJson(1, 2);
		expect(r).toEqual<DiffEntry[]>([
			{ path: "$", status: "changed", left: 1, right: 2 },
		]);
	});

	it("根级类型不同 → changed", () => {
		const r = diffJson({ a: 1 }, [1]);
		expect(r).toHaveLength(1);
		expect(r[0].status).toBe("changed");
	});
});

describe("diffJson — 对象", () => {
	it("added / removed / changed 同时出现, 按 key 排序", () => {
		const r = diffJson(
			{ keep: 1, drop: 2, change: 3 },
			{ keep: 1, change: 4, addNew: 5 },
		);
		// 排序后: addNew, change, drop, keep
		expect(r.map((e) => [e.path, e.status])).toEqual([
			["$.addNew", "added"],
			["$.change", "changed"],
			["$.drop", "removed"],
			["$.keep", "equal"],
		]);
		const change = r.find((e) => e.path === "$.change");
		expect(change?.left).toBe(3);
		expect(change?.right).toBe(4);
	});

	it("嵌套对象路径用点号", () => {
		const r = diffJson(
			{ user: { name: "li", age: 20 } },
			{ user: { name: "li", age: 21 } },
		);
		const changed = r.find((e) => e.status === "changed");
		expect(changed?.path).toBe("$.user.age");
	});

	it("非法 JS 标识符的 key 用中括号字符串", () => {
		const r = diffJson({ "a-b": 1 }, { "a-b": 2 });
		expect(r[0].path).toBe('$["a-b"]');
	});
});

describe("diffJson — 数组", () => {
	it("数组下标使用中括号", () => {
		const r = diffJson([1, 2, 3], [1, 9, 3]);
		const changed = r.find((e) => e.status === "changed");
		expect(changed?.path).toBe("$[1]");
	});

	it("右侧更长 → 多余项 added", () => {
		const r = diffJson([1, 2], [1, 2, 3, 4]);
		const added = r.filter((e) => e.status === "added");
		expect(added.map((e) => e.path)).toEqual(["$[2]", "$[3]"]);
		expect(added[0].right).toBe(3);
	});

	it("左侧更长 → 多余项 removed", () => {
		const r = diffJson([1, 2, 3, 4], [1, 2]);
		const removed = r.filter((e) => e.status === "removed");
		expect(removed.map((e) => e.path)).toEqual(["$[2]", "$[3]"]);
	});

	it("数组中嵌套对象路径正确", () => {
		const r = diffJson(
			{ users: [{ name: "li" }, { name: "chen" }] },
			{ users: [{ name: "li" }, { name: "wang" }] },
		);
		const changed = r.find((e) => e.status === "changed");
		expect(changed?.path).toBe("$.users[1].name");
		expect(changed?.left).toBe("chen");
		expect(changed?.right).toBe("wang");
	});
});

describe("diffJsonText", () => {
	it("两段合法 JSON → 走 diffJson", () => {
		const r = diffJsonText('{"a":1}', '{"a":2}');
		expect(r).toHaveLength(1);
		expect(r[0].status).toBe("changed");
	});

	it("左侧非法 JSON → 抛错", () => {
		expect(() => diffJsonText("xxx", "{}")).toThrow(/左侧/);
	});

	it("右侧非法 JSON → 抛错", () => {
		expect(() => diffJsonText("{}", "xxx")).toThrow(/右侧/);
	});
});
