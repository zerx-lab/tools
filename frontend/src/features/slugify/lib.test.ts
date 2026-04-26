/**
 * slugify/lib.test — Slug 生成测试
 */

import { describe, it, expect } from "vitest";
import { slugify } from "./lib";

describe("slugify", () => {
	it("基础: 空白与标点折叠为 -", () => {
		expect(slugify("Hello, World!")).toBe("hello-world");
	});

	it("默认 lowercase=true", () => {
		expect(slugify("Hello World")).toBe("hello-world");
	});

	it("lowercase=false 保留大小写", () => {
		expect(slugify("Hello World", { lowercase: false })).toBe("Hello-World");
	});

	it("自定义分隔符", () => {
		expect(slugify("foo bar baz", { separator: "_" })).toBe("foo_bar_baz");
		expect(slugify("foo bar", { separator: "." })).toBe("foo.bar");
	});

	it("去除重音字符 (café → cafe)", () => {
		expect(slugify("café au lait")).toBe("cafe-au-lait");
		expect(slugify("naïve résumé")).toBe("naive-resume");
	});

	it("折叠多个连续空白与标点", () => {
		expect(slugify("foo    bar")).toBe("foo-bar");
		expect(slugify("foo!!!---bar")).toBe("foo-bar");
	});

	it("去除首尾分隔符", () => {
		expect(slugify("---hello world---")).toBe("hello-world");
		expect(slugify("   spaced   ")).toBe("spaced");
	});

	it("strict=true 移除非 ASCII 字母数字", () => {
		expect(slugify("a@b#c$d", { strict: true })).toBe("abcd");
		expect(slugify("café", { strict: true })).toBe("cafe");
	});

	it("strict=false 保留 unicode 字母 (中文等)", () => {
		expect(slugify("你好 世界")).toBe("你好-世界");
	});

	it("空字符串返回空字符串", () => {
		expect(slugify("")).toBe("");
	});

	it("纯标点返回空字符串", () => {
		expect(slugify("!!!---???")).toBe("");
	});

	it("非字符串输入返回空字符串", () => {
		expect(slugify(undefined as unknown as string)).toBe("");
	});

	it("数字保留", () => {
		expect(slugify("Article 42 — The Answer")).toBe("article-42-the-answer");
	});
});
