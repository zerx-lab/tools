/**
 * json-toml/lib.test.ts — JSON ↔ TOML 互转测试
 *
 * 覆盖:
 * - 基础对象序列化
 * - TOML → JSON 解析
 * - 顶层非对象抛错
 * - 空串与异常输入
 * - 互逆性
 */

import { describe, it, expect } from "vitest";
import { jsonToToml, tomlToJson } from "./lib";

describe("jsonToToml", () => {
	it("简单键值对", () => {
		const toml = jsonToToml({ name: "ztool", version: "0.1.0" });
		expect(toml).toContain('name = "ztool"');
		expect(toml).toContain('version = "0.1.0"');
	});

	it("数字与布尔", () => {
		const toml = jsonToToml({ count: 3, enabled: true });
		expect(toml).toContain("count = 3");
		expect(toml).toContain("enabled = true");
	});

	it("嵌套对象 → 子表", () => {
		const toml = jsonToToml({ user: { name: "li", age: 20 } });
		expect(toml).toContain("[user]");
		expect(toml).toContain('name = "li"');
		expect(toml).toContain("age = 20");
	});

	it("数组值", () => {
		const toml = jsonToToml({ tags: ["a", "b", "c"] });
		expect(toml).toMatch(/tags\s*=\s*\[/);
	});

	it("顶层非对象 → 抛 TypeError", () => {
		expect(() => jsonToToml([1, 2, 3])).toThrow(TypeError);
		expect(() => jsonToToml("hello")).toThrow(TypeError);
		expect(() => jsonToToml(123)).toThrow(TypeError);
		expect(() => jsonToToml(null)).toThrow(TypeError);
	});
});

describe("tomlToJson", () => {
	it("空串 → 空对象", () => {
		expect(tomlToJson("")).toEqual({});
		expect(tomlToJson("   \n  ")).toEqual({});
	});

	it("基础键值对", () => {
		expect(tomlToJson('a = 1\nb = "x"')).toEqual({ a: 1, b: "x" });
	});

	it("子表", () => {
		const r = tomlToJson('[user]\nname = "li"\nage = 20');
		expect(r).toEqual({ user: { name: "li", age: 20 } });
	});

	it("数组", () => {
		const r = tomlToJson("nums = [1, 2, 3]") as Record<string, unknown>;
		expect(r.nums).toEqual([1, 2, 3]);
	});

	it("非法 TOML 抛错", () => {
		expect(() => tomlToJson("a = ")).toThrow();
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() => tomlToJson(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("jsonToToml ↔ tomlToJson 互逆", () => {
	it("基础对象互逆", () => {
		const data = { name: "ztool", version: "0.1.0", enabled: true, count: 3 };
		expect(tomlToJson(jsonToToml(data))).toEqual(data);
	});

	it("嵌套子表互逆", () => {
		const data = {
			package: { name: "z", version: "1.0.0" },
			deps: { react: "18", vite: "5" },
		};
		expect(tomlToJson(jsonToToml(data))).toEqual(data);
	});

	it("含数组互逆", () => {
		const data = { tags: ["a", "b", "c"], scores: [1, 2, 3] };
		expect(tomlToJson(jsonToToml(data))).toEqual(data);
	});
});
