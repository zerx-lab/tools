/**
 * sql-prettify/lib.test.ts — SQL 美化 / 压缩测试
 *
 * 覆盖:
 * - 关键字大写化
 * - 主子句换行
 * - 子句缩进
 * - 字符串字面量保持原样
 * - 注释保持
 * - 压缩去空白
 * - 组合关键字 (GROUP BY / LEFT JOIN)
 */

import { describe, it, expect } from "vitest";
import { prettifySql, minifySql } from "./lib";

describe("prettifySql", () => {
	it("空串 → 空串", () => {
		expect(prettifySql("")).toBe("");
		expect(prettifySql("   \n  ")).toBe("");
	});

	it("关键字大写化", () => {
		const out = prettifySql("select * from users");
		expect(out).toContain("SELECT");
		expect(out).toContain("FROM");
	});

	it("主子句各自换行", () => {
		const out = prettifySql("select id from users where age > 18");
		const lines = out.split("\n");
		expect(lines[0]).toBe("SELECT");
		expect(lines.some((l) => l.startsWith("FROM"))).toBe(true);
		expect(lines.some((l) => l.startsWith("WHERE"))).toBe(true);
	});

	it("子句内容缩进", () => {
		const out = prettifySql("select id from users");
		const lines = out.split("\n");
		// SELECT 之后的 id 应当缩进 (默认 2 空格)
		expect(lines[1].startsWith("  ")).toBe(true);
	});

	it("自定义缩进 (4 空格)", () => {
		const out = prettifySql("select id from users", 4);
		const lines = out.split("\n");
		expect(lines[1].startsWith("    ")).toBe(true);
	});

	it("GROUP BY / ORDER BY 作为单个子句关键字", () => {
		const out = prettifySql(
			"select id from users group by id order by id desc",
		);
		expect(out).toContain("GROUP BY");
		expect(out).toContain("ORDER BY");
		// GROUP BY 单独一行起始
		const lines = out.split("\n");
		expect(lines.some((l) => l.startsWith("GROUP BY"))).toBe(true);
		expect(lines.some((l) => l.startsWith("ORDER BY"))).toBe(true);
	});

	it("LEFT JOIN 合并为单个关键字, 单独一行", () => {
		const out = prettifySql(
			"select * from a left join b on a.id = b.id",
		);
		expect(out).toContain("LEFT JOIN");
		const lines = out.split("\n");
		expect(lines.some((l) => l.startsWith("LEFT JOIN"))).toBe(true);
	});

	it("字符串字面量保持原样 (含关键字也不大写)", () => {
		const out = prettifySql("select 'select from where' as msg");
		expect(out).toContain("'select from where'");
	});

	it("行注释独立成行并保留", () => {
		const out = prettifySql("select 1 -- 注释\nfrom dual");
		expect(out).toContain("-- 注释");
	});

	it("逗号紧贴前一 token, 不在前面加空格", () => {
		const out = prettifySql("select a, b, c from t");
		expect(out).toContain("a, b, c");
	});

	it("函数调用括号紧贴名字", () => {
		const out = prettifySql("select count(*) from t");
		expect(out).toContain("count(*)");
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() => prettifySql(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("minifySql", () => {
	it("空串 → 空串", () => {
		expect(minifySql("")).toBe("");
	});

	it("折叠多余空白", () => {
		const out = minifySql("select   *  from\n  users  ");
		expect(out).toBe("select * from users");
	});

	it("逗号紧贴前一 token", () => {
		const out = minifySql("select a , b , c from t");
		expect(out).toBe("select a, b, c from t");
	});

	it("注释被丢弃", () => {
		const out = minifySql("select 1 -- 注释\nfrom dual");
		expect(out).not.toContain("注释");
		expect(out).toContain("from dual");
	});

	it("字符串字面量原样保留", () => {
		const out = minifySql("select   'a   b'   from t");
		expect(out).toBe("select 'a   b' from t");
	});

	it("函数调用括号紧贴名字", () => {
		const out = minifySql("select count ( * ) from t");
		// "count" 后是空格 → "count" 与 "(" 之间无空格规则按 lastCh 判定
		// 这里 lastCh 为 "t" (字母) → 紧贴
		expect(out).toContain("count(");
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() => minifySql(123 as unknown as string)).toThrow(TypeError);
	});
});
