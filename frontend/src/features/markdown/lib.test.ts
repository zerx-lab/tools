/**
 * markdown/lib.test.ts — Markdown → HTML 转换与净化测试
 *
 * 覆盖:
 * - 基础 Markdown 转换 (标题 / 段落 / 列表 / 代码块)
 * - 空串
 * - 净化: <script> 完全剥离
 * - 净化: on* 事件属性剥离
 * - markdownToHtmlUnsafe 不净化但 marked 自身仍会处理
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import { markdownToHtml, markdownToHtmlUnsafe } from "./lib";

describe("markdownToHtml — 基础转换", () => {
	it("空串 → 空串", () => {
		expect(markdownToHtml("")).toBe("");
	});

	it("一级标题", () => {
		const html = markdownToHtml("# Hello");
		expect(html).toContain("<h1");
		expect(html).toContain("Hello");
		expect(html).toContain("</h1>");
	});

	it("段落", () => {
		const html = markdownToHtml("hello world");
		expect(html).toContain("<p>");
		expect(html).toContain("hello world");
	});

	it("无序列表", () => {
		const html = markdownToHtml("- a\n- b\n- c");
		expect(html).toContain("<ul>");
		expect(html).toContain("<li>a</li>");
		expect(html).toContain("<li>b</li>");
		expect(html).toContain("<li>c</li>");
	});

	it("代码块", () => {
		const html = markdownToHtml("```\ncode\n```");
		expect(html).toContain("<pre>");
		expect(html).toContain("<code");
		expect(html).toContain("code");
	});

	it("行内代码与粗体", () => {
		const html = markdownToHtml("**bold** and `code`");
		expect(html).toContain("<strong>bold</strong>");
		expect(html).toContain("<code>code</code>");
	});

	it("链接", () => {
		const html = markdownToHtml("[ztool](https://example.com)");
		expect(html).toContain('href="https://example.com"');
		expect(html).toContain("ztool");
	});
});

describe("markdownToHtml — 净化 (sanitize)", () => {
	it("<script> 标签被完全剥离", () => {
		const html = markdownToHtml("<script>alert(1)</script>");
		expect(html).not.toContain("<script");
		expect(html).not.toContain("alert(1)");
	});

	it("段落中嵌入的 <script> 也被剥离", () => {
		const html = markdownToHtml("hello <script>alert('x')</script> world");
		expect(html).not.toContain("<script");
		expect(html).not.toMatch(/alert\(/);
		expect(html).toContain("hello");
		expect(html).toContain("world");
	});

	it("on* 事件属性被剥离", () => {
		const html = markdownToHtml('<img src="x" onerror="alert(1)" />');
		expect(html).not.toMatch(/onerror/i);
	});

	it("javascript: 协议链接被剥离 / 改写", () => {
		const html = markdownToHtml("[click](javascript:alert(1))");
		// DOMPurify 会移除整个 href 或改写, 这里只断言不含可执行的 javascript: 协议
		expect(html).not.toMatch(/href\s*=\s*"javascript:/i);
	});

	it("正常的 <strong> / <em> 等标签保留", () => {
		const html = markdownToHtml("**bold** *italic*");
		expect(html).toContain("<strong>bold</strong>");
		expect(html).toContain("<em>italic</em>");
	});
});

describe("markdownToHtmlUnsafe", () => {
	it("空串 → 空串", () => {
		expect(markdownToHtmlUnsafe("")).toBe("");
	});

	it("基础转换可用", () => {
		const html = markdownToHtmlUnsafe("# Hello");
		expect(html).toContain("<h1");
		expect(html).toContain("Hello");
	});

	it("不做 DOMPurify 净化 — <script> 透传", () => {
		const html = markdownToHtmlUnsafe("<script>alert(1)</script>");
		// marked 默认会把裸 HTML 透传 (在 GitHub 风格下), 这里仅断言与 sanitize 版本不同
		expect(html).toContain("<script");
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() =>
			markdownToHtmlUnsafe(123 as unknown as string),
		).toThrow(TypeError);
	});

	it("非字符串输入 (sanitize 版) 也抛 TypeError", () => {
		expect(() =>
			markdownToHtml(123 as unknown as string),
		).toThrow(TypeError);
	});
});
