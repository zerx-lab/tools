/**
 * json-yaml/lib.test.ts — JSON ↔ YAML 互转测试
 *
 * 覆盖:
 * - 基础对象 / 数组序列化
 * - YAML → JSON 解析
 * - 空串 / 仅空白
 * - 异常输入
 * - 互逆性
 */

import { describe, it, expect } from "vitest";
import { jsonToYaml, yamlToJson } from "./lib";

describe("jsonToYaml", () => {
	it("简单对象序列化", () => {
		const yaml = jsonToYaml({ a: 1, b: 2 });
		expect(yaml).toContain("a: 1");
		expect(yaml).toContain("b: 2");
	});

	it("嵌套结构使用块风格", () => {
		const yaml = jsonToYaml({ list: [1, 2, 3] });
		expect(yaml).toContain("list:");
		expect(yaml).toContain("- 1");
	});

	it("字符串值保留原始内容", () => {
		const yaml = jsonToYaml({ name: "ztool" });
		expect(yaml).toContain("name: ztool");
	});

	it("数组顶层", () => {
		const yaml = jsonToYaml([1, 2, 3]);
		expect(yaml).toContain("- 1");
		expect(yaml).toContain("- 2");
		expect(yaml).toContain("- 3");
	});

	it("null 与 boolean", () => {
		const yaml = jsonToYaml({ a: null, b: true, c: false });
		expect(yaml).toMatch(/a:\s*null/);
		expect(yaml).toMatch(/b:\s*true/);
		expect(yaml).toMatch(/c:\s*false/);
	});
});

describe("yamlToJson", () => {
	it("空串 → null", () => {
		expect(yamlToJson("")).toBeNull();
		expect(yamlToJson("   \n  ")).toBeNull();
	});

	it("基础键值对", () => {
		expect(yamlToJson("a: 1\nb: 2")).toEqual({ a: 1, b: 2 });
	});

	it("数组", () => {
		expect(yamlToJson("- 1\n- 2\n- 3")).toEqual([1, 2, 3]);
	});

	it("嵌套结构", () => {
		const r = yamlToJson("user:\n  name: li\n  age: 20");
		expect(r).toEqual({ user: { name: "li", age: 20 } });
	});

	it("非法 YAML 抛错", () => {
		// 缩进不一致 / 不闭合的 flow 等
		expect(() => yamlToJson("a: [1, 2")).toThrow();
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() => yamlToJson(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("jsonToYaml ↔ yamlToJson 互逆", () => {
	it("对象互逆", () => {
		const data = { name: "ztool", version: "0.1.0", enabled: true };
		expect(yamlToJson(jsonToYaml(data))).toEqual(data);
	});

	it("数组互逆", () => {
		const data = [1, 2, 3, 4];
		expect(yamlToJson(jsonToYaml(data))).toEqual(data);
	});

	it("嵌套结构互逆", () => {
		const data = {
			users: [
				{ name: "li", age: 20 },
				{ name: "chen", age: 22 },
			],
			settings: { theme: "dark", lang: "zh" },
		};
		expect(yamlToJson(jsonToYaml(data))).toEqual(data);
	});

	it("null / boolean / 数字混合互逆", () => {
		const data = { a: null, b: true, c: 1.5, d: -3 };
		expect(yamlToJson(jsonToYaml(data))).toEqual(data);
	});
});
