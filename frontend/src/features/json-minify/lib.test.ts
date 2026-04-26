/**
 * json-minify/lib.test.ts — JSON 压缩工具测试
 *
 * 覆盖:
 * - 基本对象 / 数组压缩
 * - 嵌套结构
 * - 空串与空白
 * - 异常输入
 * - tryMinifyJson 双分支
 */

import { describe, it, expect } from "vitest";
import { minifyJson, tryMinifyJson } from "./lib";

describe("minifyJson", () => {
	it("空字符串 → 空字符串", () => {
		expect(minifyJson("")).toBe("");
		expect(minifyJson("   \n\t  ")).toBe("");
	});

	it("简单对象去空白", () => {
		expect(minifyJson('{ "a": 1, "b": 2 }')).toBe('{"a":1,"b":2}');
	});

	it("数组去空白", () => {
		expect(minifyJson("[\n  1,\n  2,\n  3\n]")).toBe("[1,2,3]");
	});

	it("嵌套结构压缩", () => {
		const src = `{
  "name": "ztool",
  "list": [
    { "id": 1 },
    { "id": 2 }
  ]
}`;
		expect(minifyJson(src)).toBe('{"name":"ztool","list":[{"id":1},{"id":2}]}');
	});

	it("保留字符串内空白", () => {
		expect(minifyJson('{ "msg": "hello world\\n" }')).toBe(
			'{"msg":"hello world\\n"}',
		);
	});

	it("非法 JSON 抛错", () => {
		expect(() => minifyJson("{a:1}")).toThrow();
		expect(() => minifyJson("not json")).toThrow();
	});

	it("非字符串抛 TypeError", () => {
		expect(() => minifyJson(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("tryMinifyJson", () => {
	it("成功路径", () => {
		const r = tryMinifyJson('{ "a": 1 }');
		expect(r.ok).toBe(true);
		expect(r.output).toBe('{"a":1}');
	});

	it("失败路径", () => {
		const r = tryMinifyJson("xxx");
		expect(r.ok).toBe(false);
		expect(r.error).toBeTruthy();
	});

	it("空串视为成功", () => {
		const r = tryMinifyJson("");
		expect(r.ok).toBe(true);
		expect(r.output).toBe("");
	});
});
