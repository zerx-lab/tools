/**
 * xml-formatter/lib.test.ts — XML 格式化 / 压缩测试
 *
 * 覆盖:
 * - 基础格式化 (嵌套缩进)
 * - 自闭合 / 注释 / CDATA / 处理指令保留
 * - 压缩去标签间空白
 * - 含属性的标签
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import { formatXml, minifyXml } from "./lib";

describe("formatXml", () => {
	it("空串 → 空串", () => {
		expect(formatXml("")).toBe("");
		expect(formatXml("   \n  ")).toBe("");
	});

	it("简单嵌套缩进 (默认 2 空格)", () => {
		const xml = "<root><a>1</a><b>2</b></root>";
		const out = formatXml(xml);
		expect(out).toBe("<root>\n  <a>\n    1\n  </a>\n  <b>\n    2\n  </b>\n</root>");
	});

	it("自定义缩进 (4 空格)", () => {
		const xml = "<a><b>1</b></a>";
		const out = formatXml(xml, 4);
		expect(out).toContain("    <b>");
	});

	it("自闭合标签不增加深度", () => {
		const xml = "<root><br/><img/></root>";
		const out = formatXml(xml);
		expect(out).toBe("<root>\n  <br/>\n  <img/>\n</root>");
	});

	it("含属性的标签原样保留", () => {
		const xml = '<root><a id="1" class="x">v</a></root>';
		const out = formatXml(xml);
		expect(out).toContain('<a id="1" class="x">');
	});

	it("注释保留, 不影响深度", () => {
		const xml = "<root><!-- hi --><a>1</a></root>";
		const out = formatXml(xml);
		expect(out).toContain("<!-- hi -->");
		expect(out).toContain("<a>");
	});

	it("处理指令保留 (XML 声明)", () => {
		const xml = '<?xml version="1.0"?><root><a>1</a></root>';
		const out = formatXml(xml);
		expect(out).toContain('<?xml version="1.0"?>');
	});

	it("CDATA 段原样保留", () => {
		const xml = "<root><![CDATA[<raw> & stuff]]></root>";
		const out = formatXml(xml);
		expect(out).toContain("<![CDATA[<raw> & stuff]]>");
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() => formatXml(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("minifyXml", () => {
	it("空串 → 空串", () => {
		expect(minifyXml("")).toBe("");
	});

	it("去除标签间空白", () => {
		const xml = `<root>
  <a>1</a>
  <b>2</b>
</root>`;
		expect(minifyXml(xml)).toBe("<root><a>1</a><b>2</b></root>");
	});

	it("保留文本节点内空白", () => {
		const xml = "<root>\n  <a>hello world</a>\n</root>";
		expect(minifyXml(xml)).toBe("<root><a>hello world</a></root>");
	});

	it("保留注释", () => {
		const xml = "<root>\n  <!-- hi -->\n  <a>1</a>\n</root>";
		const out = minifyXml(xml);
		expect(out).toContain("<!-- hi -->");
		expect(out).toContain("<a>1</a>");
	});

	it("自闭合标签", () => {
		const xml = "<root>\n  <br/>\n  <img/>\n</root>";
		expect(minifyXml(xml)).toBe("<root><br/><img/></root>");
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() => minifyXml(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("formatXml ↔ minifyXml 协作", () => {
	it("minify(format(x)) 与 minify(x) 等价", () => {
		const xml = '<root><a id="1">v</a><b><c/></b></root>';
		expect(minifyXml(formatXml(xml))).toBe(minifyXml(xml));
	});
});
