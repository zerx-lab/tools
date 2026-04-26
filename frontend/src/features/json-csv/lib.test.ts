/**
 * json-csv/lib.test.ts — JSON 数组 ↔ CSV 测试
 *
 * 覆盖:
 * - 基础对象数组 → CSV
 * - 含逗号 / 引号 / 换行 字段的转义
 * - CSV → JSON 解析
 * - header=false 模式
 * - 自定义 delimiter
 * - 互逆性
 */

import { describe, it, expect } from "vitest";
import { jsonToCsv, csvToJson } from "./lib";

describe("jsonToCsv", () => {
	it("空数组 → 空串", () => {
		expect(jsonToCsv([])).toBe("");
	});

	it("简单对象数组", () => {
		const csv = jsonToCsv([
			{ a: 1, b: "x" },
			{ a: 2, b: "y" },
		]);
		expect(csv).toBe("a,b\r\n1,x\r\n2,y");
	});

	it("含逗号字段使用双引号包裹", () => {
		const csv = jsonToCsv([{ a: "y,z" }]);
		expect(csv).toBe('a\r\n"y,z"');
	});

	it("含双引号的字段把内部双引号转义为两个", () => {
		const csv = jsonToCsv([{ a: 'he said "hi"' }]);
		expect(csv).toBe('a\r\n"he said ""hi"""');
	});

	it("含换行的字段使用双引号包裹", () => {
		const csv = jsonToCsv([{ a: "line1\nline2" }]);
		expect(csv).toBe('a\r\n"line1\nline2"');
	});

	it("缺失 key 输出空字段", () => {
		const csv = jsonToCsv([{ a: 1, b: 2 }, { a: 3 }]);
		expect(csv).toBe("a,b\r\n1,2\r\n3,");
	});

	it("自定义 delimiter (;)", () => {
		const csv = jsonToCsv([{ a: 1, b: 2 }], { delimiter: ";" });
		expect(csv).toBe("a;b\r\n1;2");
	});

	it("header=false 不输出表头", () => {
		const csv = jsonToCsv([{ a: 1, b: 2 }], { header: false });
		expect(csv).toBe("1,2");
	});

	it("非数组输入抛错", () => {
		expect(() =>
			jsonToCsv({} as unknown as unknown[]),
		).toThrow(TypeError);
	});
});

describe("csvToJson", () => {
	it("空串 → 空数组", () => {
		expect(csvToJson("")).toEqual([]);
	});

	it("基础解析", () => {
		const r = csvToJson("a,b\r\n1,2\r\n3,4");
		expect(r).toEqual([
			{ a: "1", b: "2" },
			{ a: "3", b: "4" },
		]);
	});

	it("解析带双引号包裹的字段", () => {
		const r = csvToJson('a,b\r\n"y,z","he said ""hi"""');
		expect(r).toEqual([{ a: "y,z", b: 'he said "hi"' }]);
	});

	it("解析字段内换行", () => {
		const r = csvToJson('a,b\r\n"line1\nline2",x');
		expect(r).toEqual([{ a: "line1\nline2", b: "x" }]);
	});

	it("\\n 与 \\r\\n 行分隔符均支持", () => {
		const r = csvToJson("a,b\n1,2\n3,4");
		expect(r).toEqual([
			{ a: "1", b: "2" },
			{ a: "3", b: "4" },
		]);
	});

	it("header=false 使用 col1/col2", () => {
		const r = csvToJson("1,2\r\n3,4", { header: false });
		expect(r).toEqual([
			{ col1: "1", col2: "2" },
			{ col1: "3", col2: "4" },
		]);
	});

	it("自定义 delimiter (;)", () => {
		const r = csvToJson("a;b\r\n1;2", { delimiter: ";" });
		expect(r).toEqual([{ a: "1", b: "2" }]);
	});
});

describe("jsonToCsv ↔ csvToJson 互逆", () => {
	it("含特殊字符字段互逆 (字符串值, 全部转为 string)", () => {
		const data = [
			{ name: "li,ming", note: 'he said "hi"' },
			{ name: "chen", note: "line1\nline2" },
		];
		const csv = jsonToCsv(data);
		const back = csvToJson(csv);
		expect(back).toEqual([
			{ name: "li,ming", note: 'he said "hi"' },
			{ name: "chen", note: "line1\nline2" },
		]);
	});

	it("数字字段经互逆变为字符串 (CSV 无类型)", () => {
		const data = [{ a: 1, b: 2 }];
		const csv = jsonToCsv(data);
		const back = csvToJson(csv);
		expect(back).toEqual([{ a: "1", b: "2" }]);
	});
});
