/**
 * case-converter/lib.test — 命名风格转换测试
 */

import { describe, it, expect } from "vitest";
import { convertCase, splitWords } from "./lib";

describe("splitWords", () => {
	it("驼峰拆分", () => {
		expect(splitWords("helloWorld")).toEqual(["hello", "World"]);
	});

	it("PascalCase 拆分", () => {
		expect(splitWords("HelloWorld")).toEqual(["Hello", "World"]);
	});

	it("全大写缩写 + Pascal", () => {
		expect(splitWords("XMLParser")).toEqual(["XML", "Parser"]);
	});

	it("snake / kebab / dot / path 混合分隔符", () => {
		expect(splitWords("foo_bar-baz.qux/zap")).toEqual([
			"foo",
			"bar",
			"baz",
			"qux",
			"zap",
		]);
	});

	it("字母数字边界拆分", () => {
		expect(splitWords("foo2bar")).toEqual(["foo", "2", "bar"]);
		expect(splitWords("v123abc")).toEqual(["v", "123", "abc"]);
	});

	it("空字符串返回空数组", () => {
		expect(splitWords("")).toEqual([]);
	});

	it("纯分隔符返回空数组", () => {
		expect(splitWords("___---")).toEqual([]);
	});

	it("单词混合空白", () => {
		expect(splitWords("  hello   world  ")).toEqual(["hello", "world"]);
	});
});

describe("convertCase", () => {
	const sample = "helloWorldFoo";

	it("camel", () => {
		expect(convertCase("hello_world", "camel")).toBe("helloWorld");
		expect(convertCase("HELLO-WORLD", "camel")).toBe("helloWorld");
	});

	it("pascal", () => {
		expect(convertCase("hello world", "pascal")).toBe("HelloWorld");
		expect(convertCase(sample, "pascal")).toBe("HelloWorldFoo");
	});

	it("snake", () => {
		expect(convertCase(sample, "snake")).toBe("hello_world_foo");
	});

	it("constant", () => {
		expect(convertCase(sample, "constant")).toBe("HELLO_WORLD_FOO");
	});

	it("kebab", () => {
		expect(convertCase(sample, "kebab")).toBe("hello-world-foo");
	});

	it("train", () => {
		expect(convertCase(sample, "train")).toBe("Hello-World-Foo");
	});

	it("dot", () => {
		expect(convertCase(sample, "dot")).toBe("hello.world.foo");
	});

	it("path", () => {
		expect(convertCase(sample, "path")).toBe("hello/world/foo");
	});

	it("title", () => {
		expect(convertCase(sample, "title")).toBe("Hello World Foo");
	});

	it("sentence — 仅首词首字母大写", () => {
		expect(convertCase(sample, "sentence")).toBe("Hello world foo");
	});

	it("lower / upper 保留空白与标点", () => {
		expect(convertCase("Hello, World!", "lower")).toBe("hello, world!");
		expect(convertCase("Hello, World!", "upper")).toBe("HELLO, WORLD!");
	});

	it("空输入返回空字符串", () => {
		expect(convertCase("", "camel")).toBe("");
		expect(convertCase("___", "snake")).toBe("");
	});

	it("XMLParser → 各种风格", () => {
		expect(convertCase("XMLParser", "snake")).toBe("xml_parser");
		expect(convertCase("XMLParser", "kebab")).toBe("xml-parser");
		expect(convertCase("XMLParser", "camel")).toBe("xmlParser");
	});
});
