/**
 * json-xml/lib.test.ts — JSON ↔ XML 互转测试
 *
 * 覆盖:
 * - 简单对象互转
 * - 含属性的 XML 解析
 * - 数组 / 多个同名子元素聚合
 * - 互逆性 (jsonToXml → xmlToJson)
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import { jsonToXml, xmlToJson } from "./lib";

describe("jsonToXml", () => {
	it("单 key 对象 → 直接以 key 为根", () => {
		const xml = jsonToXml({ user: { name: "li" } });
		expect(xml).toContain("<user>");
		expect(xml).toContain("<name>li</name>");
		expect(xml).toContain("</user>");
	});

	it("多 key 对象 → 默认 root 包裹", () => {
		const xml = jsonToXml({ a: 1, b: 2 });
		expect(xml).toMatch(/<root>/);
		expect(xml).toMatch(/<a>1<\/a>/);
		expect(xml).toMatch(/<b>2<\/b>/);
	});

	it("自定义 rootName", () => {
		const xml = jsonToXml({ a: 1, b: 2 }, "data");
		expect(xml).toContain("<data>");
		expect(xml).toContain("</data>");
	});

	it("数组顶层用 root 包裹", () => {
		const xml = jsonToXml([1, 2, 3]);
		expect(xml).toContain("<root>");
	});

	it("原始值顶层用 root 包裹", () => {
		const xml = jsonToXml("hello");
		expect(xml).toContain("<root>hello</root>");
	});
});

describe("xmlToJson", () => {
	it("空串 → null", () => {
		expect(xmlToJson("")).toBeNull();
	});

	it("解析简单元素", () => {
		const r = xmlToJson("<user><name>li</name></user>") as Record<
			string,
			unknown
		>;
		expect(r).toHaveProperty("user");
		const user = r.user as Record<string, unknown>;
		expect(user.name).toBe("li");
	});

	it("属性以 @_ 前缀保留", () => {
		const r = xmlToJson('<user id="1"><name>li</name></user>') as Record<
			string,
			unknown
		>;
		const user = r.user as Record<string, unknown>;
		expect(user["@_id"]).toBe("1");
		expect(user.name).toBe("li");
	});

	it("同名兄弟元素聚合为数组", () => {
		const r = xmlToJson(
			"<list><item>1</item><item>2</item><item>3</item></list>",
		) as Record<string, unknown>;
		const list = r.list as Record<string, unknown>;
		expect(Array.isArray(list.item)).toBe(true);
		expect((list.item as unknown[]).length).toBe(3);
	});

	it("非字符串输入抛错", () => {
		expect(() => xmlToJson(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("jsonToXml ↔ xmlToJson 互逆", () => {
	it("简单嵌套对象互逆", () => {
		const data = { user: { name: "li", age: "20" } };
		const xml = jsonToXml(data);
		const back = xmlToJson(xml);
		expect(back).toEqual(data);
	});

	it("多 key 对象互逆 (经过 root 包裹)", () => {
		const data = { a: "1", b: "2" };
		const xml = jsonToXml(data);
		const back = xmlToJson(xml) as Record<string, unknown>;
		expect(back.root).toEqual(data);
	});

	it("含属性的对象互逆", () => {
		const data = { item: { "@_id": "1", "#text": "hello" } };
		const xml = jsonToXml(data);
		const back = xmlToJson(xml);
		expect(back).toEqual(data);
	});
});
