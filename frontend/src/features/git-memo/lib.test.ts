/**
 * git-memo/lib.test.ts — Git 命令速查测试
 *
 * 覆盖:
 * - 数据集合规模与字段完整性
 * - 分类覆盖
 * - searchGitCommands 在 cmd / desc / category 上的子串匹配
 * - 大小写不敏感
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import { GIT_COMMANDS, searchGitCommands } from "./lib";

describe("GIT_COMMANDS — 数据集合", () => {
	it("至少包含 40 条命令", () => {
		expect(GIT_COMMANDS.length).toBeGreaterThanOrEqual(40);
	});

	it("每条都包含非空 cmd / desc / category", () => {
		for (const g of GIT_COMMANDS) {
			expect(g.cmd.length).toBeGreaterThan(0);
			expect(g.desc.length).toBeGreaterThan(0);
			expect(g.category.length).toBeGreaterThan(0);
		}
	});

	it("覆盖全部 9 个中文分类", () => {
		const cats = new Set(GIT_COMMANDS.map((g) => g.category));
		const expected = [
			"基础",
			"分支",
			"远程",
			"撤销",
			"标签",
			"暂存",
			"日志",
			"高级",
			"配置",
		];
		for (const c of expected) {
			expect(cats.has(c)).toBe(true);
		}
	});

	it("cmd 应当以 git 开头", () => {
		for (const g of GIT_COMMANDS) {
			expect(g.cmd.startsWith("git")).toBe(true);
		}
	});
});

describe("searchGitCommands", () => {
	it("空串返回全部", () => {
		expect(searchGitCommands("").length).toBe(GIT_COMMANDS.length);
	});

	it("仅空白也返回全部", () => {
		expect(searchGitCommands("   ").length).toBe(GIT_COMMANDS.length);
	});

	it("按 cmd 子串匹配 (rebase)", () => {
		const r = searchGitCommands("rebase");
		expect(r.length).toBeGreaterThan(0);
		expect(r.every((g) => /rebase/i.test(g.cmd) || /rebase/i.test(g.desc) || /rebase/i.test(g.example ?? ""))).toBe(true);
	});

	it("按 desc 子串匹配 (中文)", () => {
		const r = searchGitCommands("撤销");
		expect(r.length).toBeGreaterThan(0);
		expect(r.some((g) => g.desc.includes("撤销") || g.category.includes("撤销"))).toBe(true);
	});

	it("按 category 子串匹配", () => {
		const r = searchGitCommands("分支");
		expect(r.length).toBeGreaterThan(0);
		expect(r.some((g) => g.category === "分支")).toBe(true);
	});

	it("大小写不敏感", () => {
		const upper = searchGitCommands("REBASE");
		const lower = searchGitCommands("rebase");
		expect(upper.length).toBe(lower.length);
	});

	it("无匹配返回空数组", () => {
		expect(searchGitCommands("zzz_no_match_xxx")).toEqual([]);
	});

	it("非字符串输入返回空数组", () => {
		expect(searchGitCommands(123 as unknown as string)).toEqual([]);
		expect(searchGitCommands(null as unknown as string)).toEqual([]);
	});

	it("查询 stash 命中 暂存 分类", () => {
		const r = searchGitCommands("stash");
		expect(r.length).toBeGreaterThan(0);
		expect(r.some((g) => g.category === "暂存")).toBe(true);
	});

	it("查询 push 命中 远程 分类", () => {
		const r = searchGitCommands("push");
		expect(r.length).toBeGreaterThan(0);
		expect(r.some((g) => g.category === "远程")).toBe(true);
	});
});
