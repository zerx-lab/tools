/**
 * url-parser/lib.test.ts — URL 解析测试
 *
 * 覆盖:
 * - 绝对 URL 各部分
 * - 相对 URL + base
 * - query 重复 key 聚合为数组
 * - 用户名 / 密码 / 端口 / hash
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import { parseUrl } from "./lib";

describe("parseUrl — 基础", () => {
	it("解析完整 URL 各部分", () => {
		const r = parseUrl("https://example.com:8080/path/to?x=1#frag");
		expect(r.protocol).toBe("https:");
		expect(r.hostname).toBe("example.com");
		expect(r.port).toBe("8080");
		expect(r.host).toBe("example.com:8080");
		expect(r.pathname).toBe("/path/to");
		expect(r.search).toBe("?x=1");
		expect(r.hash).toBe("#frag");
		expect(r.origin).toBe("https://example.com:8080");
	});

	it("默认端口的 port 为空串", () => {
		const r = parseUrl("https://example.com/foo");
		expect(r.port).toBe("");
		expect(r.host).toBe("example.com");
	});

	it("用户名与密码", () => {
		const r = parseUrl("https://user:pass@example.com/");
		expect(r.username).toBe("user");
		expect(r.password).toBe("pass");
	});

	it("href 为规范化后的形式", () => {
		const r = parseUrl("HTTPS://Example.COM/Foo");
		expect(r.protocol).toBe("https:");
		expect(r.hostname).toBe("example.com");
	});
});

describe("parseUrl — 相对 URL + base", () => {
	it("相对路径 + base → 解析为绝对 URL", () => {
		const r = parseUrl("/foo?a=1", "https://a.com");
		expect(r.href).toBe("https://a.com/foo?a=1");
		expect(r.pathname).toBe("/foo");
	});

	it("相对片段 + base", () => {
		const r = parseUrl("bar", "https://a.com/foo/");
		expect(r.href).toBe("https://a.com/foo/bar");
	});

	it("无 base 解析相对路径 → 抛错", () => {
		expect(() => parseUrl("/foo")).toThrow(/URL 解析失败/);
	});
});

describe("parseUrl — query 处理", () => {
	it("单值 query 为字符串", () => {
		const r = parseUrl("https://a.com/?x=1&y=hello");
		expect(r.query.x).toBe("1");
		expect(r.query.y).toBe("hello");
	});

	it("重复 key 聚合为数组", () => {
		const r = parseUrl("https://a.com/?y=1&y=2&y=3");
		expect(r.query.y).toEqual(["1", "2", "3"]);
	});

	it("混合单值与重复 key", () => {
		const r = parseUrl("https://a.com/?a=1&b=2&b=3&c=4");
		expect(r.query.a).toBe("1");
		expect(r.query.b).toEqual(["2", "3"]);
		expect(r.query.c).toBe("4");
	});

	it("无 query 时返回空对象", () => {
		const r = parseUrl("https://a.com/foo");
		expect(r.query).toEqual({});
	});

	it("百分号编码自动解码", () => {
		const r = parseUrl("https://a.com/?msg=hello%20world");
		expect(r.query.msg).toBe("hello world");
	});
});

describe("parseUrl — 异常", () => {
	it("非字符串输入抛 TypeError", () => {
		expect(() => parseUrl(123 as unknown as string)).toThrow(TypeError);
	});

	it("空串抛错", () => {
		expect(() => parseUrl("")).toThrow();
		expect(() => parseUrl("   ")).toThrow();
	});

	it("非法 URL 抛错", () => {
		expect(() => parseUrl("not a url")).toThrow(/URL 解析失败/);
	});
});
