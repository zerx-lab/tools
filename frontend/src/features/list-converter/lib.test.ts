/**
 * list-converter/lib.test.ts — 列表转换测试
 *
 * 覆盖:
 * - trim / removeEmpty / unique / sort 各模式 / reverse / 大小写
 * - 处理顺序: trim → removeEmpty → 大小写 → unique → sort → reverse
 * - 自然序 ("item2" < "item10")
 * - 异常: 非字符串输入
 */

import { describe, it, expect } from "vitest";
import { transformList } from "./lib";

describe("transformList — 拆行", () => {
	it("空字符串 → 单个空字符串行", () => {
		expect(transformList("")).toEqual([""]);
	});

	it("单行 → 单元素", () => {
		expect(transformList("a")).toEqual(["a"]);
	});

	it("\\n 拆行", () => {
		expect(transformList("a\nb\nc")).toEqual(["a", "b", "c"]);
	});

	it("\\r\\n 拆行", () => {
		expect(transformList("a\r\nb\r\nc")).toEqual(["a", "b", "c"]);
	});

	it("混合 \\n / \\r\\n / \\r 拆行", () => {
		expect(transformList("a\nb\r\nc\rd")).toEqual(["a", "b", "c", "d"]);
	});
});

describe("transformList — trim / removeEmpty", () => {
	it("trim 去掉每行前后空白", () => {
		expect(transformList("  a  \n b \nc", { trim: true })).toEqual([
			"a",
			"b",
			"c",
		]);
	});

	it("removeEmpty 移除空行", () => {
		expect(transformList("a\n\nb\n\nc", { removeEmpty: true })).toEqual([
			"a",
			"b",
			"c",
		]);
	});

	it("trim + removeEmpty 协同 (空白行也算空)", () => {
		expect(
			transformList("a\n   \nb\n\t\nc", {
				trim: true,
				removeEmpty: true,
			}),
		).toEqual(["a", "b", "c"]);
	});

	it("无 trim 时纯空白行不被 removeEmpty 移除", () => {
		expect(
			transformList("a\n   \nb", { removeEmpty: true }),
		).toEqual(["a", "   ", "b"]);
	});
});

describe("transformList — unique", () => {
	it("去重保留首次出现位置", () => {
		expect(transformList("c\na\nb\na\nc", { unique: true })).toEqual([
			"c",
			"a",
			"b",
		]);
	});

	it("unique 在大小写转换之后", () => {
		// "A" 与 "a" lowercase 后等价 → 去重为 1 个
		expect(
			transformList("A\na\nB", { lowercase: true, unique: true }),
		).toEqual(["a", "b"]);
	});

	it("unique 不影响顺序 (无 sort 时)", () => {
		expect(transformList("3\n1\n2\n1\n3", { unique: true })).toEqual([
			"3",
			"1",
			"2",
		]);
	});
});

describe("transformList — sort", () => {
	it("asc 字典序升序", () => {
		expect(transformList("c\na\nb", { sort: "asc" })).toEqual([
			"a",
			"b",
			"c",
		]);
	});

	it("desc 字典序降序", () => {
		expect(transformList("a\nc\nb", { sort: "desc" })).toEqual([
			"c",
			"b",
			"a",
		]);
	});

	it("natural 自然序 (item2 < item10)", () => {
		expect(
			transformList("item10\nitem2\nitem1", { sort: "natural" }),
		).toEqual(["item1", "item2", "item10"]);
	});

	it("none 保持原顺序", () => {
		expect(transformList("c\na\nb", { sort: "none" })).toEqual([
			"c",
			"a",
			"b",
		]);
	});

	it("默认无 sort", () => {
		expect(transformList("c\na\nb")).toEqual(["c", "a", "b"]);
	});
});

describe("transformList — reverse", () => {
	it("reverse 整体反转", () => {
		expect(transformList("a\nb\nc", { reverse: true })).toEqual([
			"c",
			"b",
			"a",
		]);
	});

	it("sort + reverse = 排序后反转 (等价于 desc)", () => {
		expect(
			transformList("c\na\nb", { sort: "asc", reverse: true }),
		).toEqual(["c", "b", "a"]);
	});
});

describe("transformList — 大小写", () => {
	it("lowercase 全部转小写", () => {
		expect(transformList("A\nB\nC", { lowercase: true })).toEqual([
			"a",
			"b",
			"c",
		]);
	});

	it("uppercase 全部转大写", () => {
		expect(transformList("a\nb\nc", { uppercase: true })).toEqual([
			"A",
			"B",
			"C",
		]);
	});

	it("lowercase 与 uppercase 同时启用 → lowercase 优先", () => {
		expect(
			transformList("A\nB", { lowercase: true, uppercase: true }),
		).toEqual(["a", "b"]);
	});
});

describe("transformList — 处理顺序", () => {
	it("trim → removeEmpty → lowercase → unique → sort → reverse 全流水", () => {
		const input = "  C  \n a \n\n B \n A \n c \n";
		// 1) split: [" C ", " a ", "", " B ", " A ", " c ", ""]
		// 2) trim:  ["C", "a", "", "B", "A", "c", ""]
		// 3) removeEmpty: ["C", "a", "B", "A", "c"]
		// 4) lowercase: ["c", "a", "b", "a", "c"]
		// 5) unique:    ["c", "a", "b"]
		// 6) sort asc:  ["a", "b", "c"]
		// 7) reverse:   ["c", "b", "a"]
		expect(
			transformList(input, {
				trim: true,
				removeEmpty: true,
				lowercase: true,
				unique: true,
				sort: "asc",
				reverse: true,
			}),
		).toEqual(["c", "b", "a"]);
	});
});

describe("transformList — 异常与边界", () => {
	it("非字符串输入 → 空数组", () => {
		expect(transformList(null as unknown as string)).toEqual([]);
		expect(transformList(undefined as unknown as string)).toEqual([]);
	});

	it("空选项对象 → 仅拆行", () => {
		expect(transformList("a\nb\n", {})).toEqual(["a", "b", ""]);
	});

	it("空选项 + removeEmpty → 末尾空行被移除", () => {
		expect(transformList("a\nb\n", { removeEmpty: true })).toEqual([
			"a",
			"b",
		]);
	});

	it("自然序中文混合", () => {
		const out = transformList("文件10\n文件2\n文件1", { sort: "natural" });
		expect(out).toEqual(["文件1", "文件2", "文件10"]);
	});
});
