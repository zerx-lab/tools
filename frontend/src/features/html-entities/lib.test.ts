/**
 * html-entities/lib.test.ts — HTML 实体编/解码测试
 *
 * 覆盖:
 * - happy: 5 个 HTML 关键字符 / 命名实体 / 数字实体
 * - 边界: 空串 / 已编码字符串重复编码 / & 优先替换
 * - 异常: 未知实体 / 非法码点 — 不抛错保持原样
 * - 大输入: 100k 行级
 * - 互逆: encode → decode 还原
 */
import { describe, it, expect } from "vitest";
import { encodeHtml, decodeHtml } from "./lib";

describe("encodeHtml", () => {
	it("空字符串 → 空字符串", () => {
		expect(encodeHtml("")).toBe("");
	});

	it("编码全部 5 个关键字符", () => {
		expect(encodeHtml(`<a href="x">&'</a>`)).toBe(
			"&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;",
		);
	});

	it("& 字符首先被替换 (避免后续二次转义)", () => {
		// & 必须先转义, 否则后续 < 转义产生的 &lt; 中的 & 会被再次替换
		expect(encodeHtml("&<")).toBe("&amp;&lt;");
	});

	it("非关键字符原样保留", () => {
		expect(encodeHtml("hello 你好 😀 abc 123")).toBe("hello 你好 😀 abc 123");
	});

	it("单引号编码为 &#39; 而非 &apos;", () => {
		// HTML4 中没有 &apos;, 用 &#39; 才能在所有浏览器/邮件客户端兼容
		expect(encodeHtml("'")).toBe("&#39;");
	});

	it("非字符串输入抛错", () => {
		expect(() => encodeHtml(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("decodeHtml", () => {
	it("空字符串 → 空字符串", () => {
		expect(decodeHtml("")).toBe("");
	});

	it("解码 5 个基础命名实体", () => {
		expect(decodeHtml("&lt;a&gt;&amp;&quot;&#39;")).toBe(`<a>&"'`);
		expect(decodeHtml("&apos;")).toBe("'");
	});

	it("解码十进制数字实体", () => {
		expect(decodeHtml("&#65;&#66;&#67;")).toBe("ABC");
		expect(decodeHtml("&#20013;&#25991;")).toBe("中文");
	});

	it("解码十六进制数字实体 (大小写不敏感)", () => {
		expect(decodeHtml("&#x4e2d;&#x6587;")).toBe("中文");
		expect(decodeHtml("&#X4E2D;&#X6587;")).toBe("中文");
	});

	it("解码扩展命名实体", () => {
		expect(decodeHtml("&nbsp;")).toBe("\u00a0");
		expect(decodeHtml("&copy;&reg;&trade;")).toBe("©®™");
		expect(decodeHtml("&hellip;&mdash;&ndash;")).toBe("…—–");
		expect(decodeHtml("&lsquo;a&rsquo; &ldquo;b&rdquo;")).toBe("‘a’ “b”");
	});

	it("解码超出 BMP 的码点 (emoji)", () => {
		// 😀 = U+1F600
		expect(decodeHtml("&#x1F600;")).toBe("😀");
		expect(decodeHtml("&#128512;")).toBe("😀");
	});

	it("未知命名实体保持原样", () => {
		expect(decodeHtml("&unknown;")).toBe("&unknown;");
		expect(decodeHtml("&xyz;")).toBe("&xyz;");
	});

	it("非法码点保持原样 (不抛错)", () => {
		// 超出 0x10FFFF
		expect(decodeHtml("&#x110000;")).toBe("&#x110000;");
		// 代理区码点
		expect(decodeHtml("&#xD800;")).toBe("&#xD800;");
	});

	it("混合实体与普通文本", () => {
		expect(decodeHtml("a&amp;b&#32;c&#x20;d")).toBe("a&b c d");
	});

	it("非字符串输入抛错", () => {
		expect(() => decodeHtml(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("encode ↔ decode 互逆性", () => {
	it("HTML 标签互逆", () => {
		const text = `<div class="x" data-v='y'>Hello & welcome</div>`;
		expect(decodeHtml(encodeHtml(text))).toBe(text);
	});

	it("中文 + emoji 不被 encode 影响, decode 后等价", () => {
		const text = "你好 😀 <world>";
		expect(decodeHtml(encodeHtml(text))).toBe(text);
	});

	it("仅含关键字符的字符串互逆", () => {
		const text = `<>&"'`;
		const encoded = encodeHtml(text);
		expect(encoded).toBe("&lt;&gt;&amp;&quot;&#39;");
		expect(decodeHtml(encoded)).toBe(text);
	});

	it("大输入 (100k 字符) 互逆", () => {
		const text = `<script>alert('x')</script>`.repeat(4000);
		expect(decodeHtml(encodeHtml(text))).toBe(text);
	});

	it("特殊字符全集互逆", () => {
		const text = "\t\n line break \r & < > \" ' © ® ™ … — – ' ' \" \"";
		expect(decodeHtml(encodeHtml(text))).toBe(text);
	});
});
