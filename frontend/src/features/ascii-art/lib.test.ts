/**
 * ascii-art/lib.test — 5 行 block ASCII 艺术字测试
 */

import { describe, it, expect } from "vitest";
import { toAsciiArt } from "./lib";

describe("toAsciiArt", () => {
	it("返回 5 行字符串", () => {
		const out = toAsciiArt("A");
		expect(out.split("\n")).toHaveLength(5);
	});

	it("空字符串返回 5 行空内容", () => {
		const out = toAsciiArt("");
		expect(out.split("\n")).toHaveLength(5);
	});

	it("A-Z 各字符均不抛错且为 5 行", () => {
		for (let i = 0; i < 26; i++) {
			const ch = String.fromCharCode(65 + i);
			const out = toAsciiArt(ch);
			expect(out.split("\n")).toHaveLength(5);
		}
	});

	it("0-9 各字符均不抛错且为 5 行", () => {
		for (let i = 0; i <= 9; i++) {
			const out = toAsciiArt(String(i));
			expect(out.split("\n")).toHaveLength(5);
		}
	});

	it("大小写不敏感", () => {
		expect(toAsciiArt("a")).toBe(toAsciiArt("A"));
		expect(toAsciiArt("hello")).toBe(toAsciiArt("HELLO"));
	});

	it("多字符之间用空白分隔, 各行长度对齐", () => {
		const out = toAsciiArt("AB");
		const rows = out.split("\n");
		const len = rows[0].length;
		// 5 列字形 + 1 列间隔 + 5 列字形 = 11
		expect(len).toBe(11);
		for (const r of rows) {
			expect(r.length).toBe(len);
		}
	});

	it("常见标点 ! ? . , : - 与空格不抛错", () => {
		const symbols = "!?.,:- ";
		const out = toAsciiArt(symbols);
		expect(out.split("\n")).toHaveLength(5);
	});

	it("输出仅含 # 与空白", () => {
		const out = toAsciiArt("HELLO 123!");
		const stripped = out.replace(/[#\s]/g, "");
		expect(stripped).toBe("");
	});

	it("未知字符 (中文 / emoji) 用空白块替代, 不抛错", () => {
		const out = toAsciiArt("中");
		const rows = out.split("\n");
		expect(rows).toHaveLength(5);
		// 5 列空白
		for (const r of rows) {
			expect(r.length).toBe(5);
			expect(/^\s+$/.test(r)).toBe(true);
		}
	});

	it("混合字母 + 未知字符也按 5 行返回", () => {
		const out = toAsciiArt("A中B");
		const rows = out.split("\n");
		expect(rows).toHaveLength(5);
		// 5 + 1 + 5 + 1 + 5 = 17
		expect(rows[0].length).toBe(17);
	});

	it("font 参数传 'block' 与默认一致", () => {
		expect(toAsciiArt("AB", "block")).toBe(toAsciiArt("AB"));
	});

	it("非字符串输入返回 5 行空内容", () => {
		const out = toAsciiArt(undefined as unknown as string);
		expect(out.split("\n")).toHaveLength(5);
	});

	it("字母 A 的字形含 # 像素", () => {
		const out = toAsciiArt("A");
		expect(out).toContain("#");
	});
});
