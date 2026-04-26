/**
 * text-diff/lib.test — LCS 行级 diff 测试
 */

import { describe, it, expect } from "vitest";
import { diffLines } from "./lib";

describe("diffLines", () => {
	it("两段都为空返回空数组", () => {
		expect(diffLines("", "")).toEqual([]);
	});

	it("完全相同时全部为 equal", () => {
		const r = diffLines("a\nb\nc", "a\nb\nc");
		expect(r).toHaveLength(3);
		for (const line of r) {
			expect(line.op).toBe("equal");
		}
		expect(r[0].left).toBe(1);
		expect(r[0].right).toBe(1);
		expect(r[2].left).toBe(3);
		expect(r[2].right).toBe(3);
	});

	it("a 为空 → 全部 added", () => {
		const r = diffLines("", "x\ny");
		expect(r).toEqual([
			{ op: "added", text: "x", right: 1 },
			{ op: "added", text: "y", right: 2 },
		]);
	});

	it("b 为空 → 全部 removed", () => {
		const r = diffLines("x\ny", "");
		expect(r).toEqual([
			{ op: "removed", text: "x", left: 1 },
			{ op: "removed", text: "y", left: 2 },
		]);
	});

	it("中间一行被替换", () => {
		const r = diffLines("a\nb\nc", "a\nx\nc");
		expect(r).toHaveLength(4);
		expect(r[0]).toMatchObject({ op: "equal", text: "a", left: 1, right: 1 });
		// removed 与 added 的相对顺序由 LCS 回溯决定, 这里只验证集合
		const ops = r.slice(1, 3).map((l) => l.op);
		expect(ops).toContain("removed");
		expect(ops).toContain("added");
		expect(r[3]).toMatchObject({ op: "equal", text: "c", left: 3, right: 3 });
	});

	it("纯新增 (前缀相同)", () => {
		const r = diffLines("a\nb", "a\nb\nc\nd");
		expect(r[0]).toMatchObject({ op: "equal", text: "a" });
		expect(r[1]).toMatchObject({ op: "equal", text: "b" });
		expect(r[2]).toMatchObject({ op: "added", text: "c", right: 3 });
		expect(r[3]).toMatchObject({ op: "added", text: "d", right: 4 });
	});

	it("纯删除 (后缀被去除)", () => {
		const r = diffLines("a\nb\nc\nd", "a\nb");
		expect(r[0]).toMatchObject({ op: "equal", text: "a" });
		expect(r[1]).toMatchObject({ op: "equal", text: "b" });
		expect(r[2]).toMatchObject({ op: "removed", text: "c", left: 3 });
		expect(r[3]).toMatchObject({ op: "removed", text: "d", left: 4 });
	});

	it("CRLF / CR 被归一化", () => {
		const r1 = diffLines("a\r\nb", "a\nb");
		expect(r1.every((l) => l.op === "equal")).toBe(true);
		const r2 = diffLines("a\rb", "a\nb");
		expect(r2.every((l) => l.op === "equal")).toBe(true);
	});

	it("equal 行同时携带 left / right 行号", () => {
		const r = diffLines("a\nb\nc", "a\nb\nc");
		for (const line of r) {
			expect(typeof line.left).toBe("number");
			expect(typeof line.right).toBe("number");
		}
	});

	it("removed 行不带 right; added 行不带 left", () => {
		const r = diffLines("a\nb", "a\nc");
		for (const line of r) {
			if (line.op === "removed") expect(line.right).toBeUndefined();
			if (line.op === "added") expect(line.left).toBeUndefined();
		}
	});

	it("行号严格递增 (按操作侧)", () => {
		const r = diffLines("a\nb\nc\nd\ne", "a\nx\nc\ny\ne");
		let lastLeft = 0;
		let lastRight = 0;
		for (const line of r) {
			if (typeof line.left === "number") {
				expect(line.left).toBeGreaterThan(lastLeft);
				lastLeft = line.left;
			}
			if (typeof line.right === "number") {
				expect(line.right).toBeGreaterThan(lastRight);
				lastRight = line.right;
			}
		}
	});

	it("完全不同的行 → 全部 removed + added", () => {
		const r = diffLines("a\nb", "x\ny");
		const removed = r.filter((l) => l.op === "removed");
		const added = r.filter((l) => l.op === "added");
		expect(removed).toHaveLength(2);
		expect(added).toHaveLength(2);
	});
});
