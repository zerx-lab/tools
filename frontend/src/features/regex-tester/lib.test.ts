/**
 * regex-tester/lib.test.ts — 正则表达式实时测试用例
 *
 * 覆盖:
 * - 基础匹配 / 多匹配
 * - 位置捕获组 / 命名捕获组
 * - flags 自动加 g
 * - 错误正则 → ok: false
 * - 防无限循环 (零宽匹配)
 */

import { describe, it, expect } from "vitest";
import { testRegex } from "./lib";

describe("testRegex — 基础匹配", () => {
	it("\\d+ 匹配多个数字段", () => {
		const r = testRegex("\\d+", "", "abc 123 def 456");
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(2);
		expect(r.matches[0].match).toBe("123");
		expect(r.matches[0].index).toBe(4);
		expect(r.matches[1].match).toBe("456");
		expect(r.matches[1].index).toBe(12);
	});

	it("无匹配 → matches=[]", () => {
		const r = testRegex("xyz", "", "abc def");
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(0);
	});

	it("空文本 → matches=[]", () => {
		const r = testRegex("\\d+", "", "");
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(0);
	});

	it("空 pattern → matches=[]", () => {
		const r = testRegex("", "", "abc");
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(0);
	});
});

describe("testRegex — flags", () => {
	it("无 g flag 也会自动加 g, 收集所有匹配", () => {
		const r = testRegex("a", "", "aaaa");
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(4);
	});

	it("i flag 不区分大小写", () => {
		const r = testRegex("ABC", "i", "abc ABC AbC");
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(3);
	});

	it("m flag 多行模式", () => {
		const r = testRegex("^\\d+", "m", "1\n22\n333");
		expect(r.ok).toBe(true);
		expect(r.matches.map((m) => m.match)).toEqual(["1", "22", "333"]);
	});

	it("用户传入 g 不会导致重复", () => {
		const r = testRegex("a", "g", "aaa");
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(3);
	});

	it("非法 flag → ok=false", () => {
		const r = testRegex("a", "z", "aaa");
		expect(r.ok).toBe(false);
		expect(typeof r.error).toBe("string");
	});
});

describe("testRegex — 捕获组", () => {
	it("位置捕获组 (\\d+)-(\\w+)", () => {
		const r = testRegex("(\\d+)-(\\w+)", "", "1-foo 22-bar");
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(2);
		expect(r.matches[0].groups).toEqual(["1", "foo"]);
		expect(r.matches[1].groups).toEqual(["22", "bar"]);
	});

	it("命名捕获组 (?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})", () => {
		const r = testRegex(
			"(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})",
			"",
			"今天是 2024-01-15, 明天是 2024-01-16",
		);
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(2);
		expect(r.matches[0].namedGroups).toEqual({
			year: "2024",
			month: "01",
			day: "15",
		});
		expect(r.matches[1].namedGroups).toEqual({
			year: "2024",
			month: "01",
			day: "16",
		});
	});

	it("混合命名 + 位置捕获组", () => {
		const r = testRegex("(?<key>\\w+)=(\\w+)", "", "name=foo age=20");
		expect(r.ok).toBe(true);
		expect(r.matches[0].namedGroups).toEqual({ key: "name" });
		expect(r.matches[0].groups).toEqual(["name", "foo"]);
	});

	it("无捕获组时 groups=[]", () => {
		const r = testRegex("\\d+", "", "abc 123");
		expect(r.ok).toBe(true);
		expect(r.matches[0].groups).toEqual([]);
		expect(r.matches[0].namedGroups).toEqual({});
	});

	it("可选捕获组未匹配时填空串", () => {
		const r = testRegex("(\\d+)?-(\\w+)", "", "-foo");
		expect(r.ok).toBe(true);
		expect(r.matches[0].groups[0]).toBe("");
		expect(r.matches[0].groups[1]).toBe("foo");
	});
});

describe("testRegex — 错误处理", () => {
	it("非法正则 → ok=false + error", () => {
		const r = testRegex("[", "", "abc");
		expect(r.ok).toBe(false);
		expect(typeof r.error).toBe("string");
		expect(r.matches).toHaveLength(0);
	});

	it("非字符串输入 → ok=false", () => {
		const r1 = testRegex(null as unknown as string, "", "abc");
		expect(r1.ok).toBe(false);
		const r2 = testRegex("a", null as unknown as string, "abc");
		expect(r2.ok).toBe(false);
		const r3 = testRegex("a", "", null as unknown as string);
		expect(r3.ok).toBe(false);
	});
});

describe("testRegex — 防无限循环", () => {
	it("零宽匹配 a* 不会无限循环", () => {
		const r = testRegex("a*", "", "bbb");
		expect(r.ok).toBe(true);
		// 不会卡住, 一定有限步退出
		expect(r.matches.length).toBeLessThan(1000);
	});

	it("匹配数超过 1000 时被截断", () => {
		// 每个字符都匹配, 文本长度 1500 → 截断到 1000
		const text = "a".repeat(1500);
		const r = testRegex("a", "", text);
		expect(r.ok).toBe(true);
		expect(r.matches.length).toBe(1000);
	});
});

describe("testRegex — 复杂场景", () => {
	it("提取 URL", () => {
		const r = testRegex(
			"https?://[^\\s]+",
			"",
			"看这个 https://example.com 还有 http://foo.bar/baz",
		);
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(2);
	});

	it("提取邮箱含命名组", () => {
		const r = testRegex(
			"(?<user>[\\w.]+)@(?<domain>[\\w.]+)",
			"",
			"a@b.com 和 c.d@e.f.org",
		);
		expect(r.ok).toBe(true);
		expect(r.matches).toHaveLength(2);
		expect(r.matches[0].namedGroups.user).toBe("a");
		expect(r.matches[0].namedGroups.domain).toBe("b.com");
		expect(r.matches[1].namedGroups.user).toBe("c.d");
		expect(r.matches[1].namedGroups.domain).toBe("e.f.org");
	});

	it("中文匹配", () => {
		const r = testRegex("[\\u4e00-\\u9fa5]+", "", "hello 世界 abc 你好");
		expect(r.ok).toBe(true);
		expect(r.matches.map((m) => m.match)).toEqual(["世界", "你好"]);
	});
});
