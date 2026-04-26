/**
 * email-normalize/lib.test.ts — 邮箱归一化测试
 *
 * 覆盖:
 * - lowercase / gmailDots / gmailPlus / cutPlus 各开关
 * - Gmail 与非 Gmail 域名的区别
 * - googlemail.com 等价 gmail.com
 * - isValidEmail 合法性校验
 * - 异常: 非字符串 / 空串
 */

import { describe, it, expect } from "vitest";
import { normalizeEmail, isValidEmail } from "./lib";

describe("normalizeEmail — Gmail 默认全开", () => {
	it("Foo.Bar+work@Gmail.com → foobar@gmail.com", () => {
		expect(normalizeEmail("Foo.Bar+work@Gmail.com")).toBe(
			"foobar@gmail.com",
		);
	});

	it("f.o.o@gmail.com → foo@gmail.com (去点)", () => {
		expect(normalizeEmail("f.o.o@gmail.com")).toBe("foo@gmail.com");
	});

	it("foo+anything@gmail.com → foo@gmail.com (去 +tag)", () => {
		expect(normalizeEmail("foo+anything@gmail.com")).toBe(
			"foo@gmail.com",
		);
	});

	it("googlemail.com 等价于 gmail.com", () => {
		expect(normalizeEmail("F.o.o+x@googlemail.com")).toBe(
			"foo@googlemail.com",
		);
	});

	it("已是规范形式幂等", () => {
		expect(normalizeEmail("foo@gmail.com")).toBe("foo@gmail.com");
	});
});

describe("normalizeEmail — 非 Gmail 域名", () => {
	it("默认 cutPlus=true 仍去 +tag", () => {
		expect(normalizeEmail("Foo.Bar+work@Example.com")).toBe(
			"foo.bar@example.com",
		);
	});

	it("非 Gmail 不去点", () => {
		expect(normalizeEmail("foo.bar@example.com")).toBe(
			"foo.bar@example.com",
		);
	});

	it("cutPlus=false 时保留 +tag", () => {
		expect(
			normalizeEmail("foo+work@example.com", { cutPlus: false }),
		).toBe("foo+work@example.com");
	});
});

describe("normalizeEmail — 开关组合", () => {
	it("lowercase=false 保留大小写", () => {
		expect(
			normalizeEmail("FOO@Example.COM", { lowercase: false }),
		).toBe("FOO@Example.COM");
	});

	it("gmailDots=false 保留点 (Gmail)", () => {
		expect(
			normalizeEmail("f.o.o@gmail.com", { gmailDots: false }),
		).toBe("f.o.o@gmail.com");
	});

	it("gmailPlus=false 保留 +tag (Gmail)", () => {
		expect(
			normalizeEmail("foo+x@gmail.com", {
				gmailPlus: false,
				cutPlus: false,
			}),
		).toBe("foo+x@gmail.com");
	});

	it("全部关闭 → 仅 trim 与小写", () => {
		const out = normalizeEmail("  Foo.Bar+work@Gmail.com  ", {
			lowercase: true,
			gmailDots: false,
			gmailPlus: false,
			cutPlus: false,
		});
		expect(out).toBe("foo.bar+work@gmail.com");
	});

	it("全部关闭 + lowercase=false → 完全保留", () => {
		const out = normalizeEmail("Foo.Bar+work@Gmail.com", {
			lowercase: false,
			gmailDots: false,
			gmailPlus: false,
			cutPlus: false,
		});
		expect(out).toBe("Foo.Bar+work@Gmail.com");
	});
});

describe("normalizeEmail — 边界与异常", () => {
	it("空字符串返回空", () => {
		expect(normalizeEmail("")).toBe("");
		expect(normalizeEmail("   ")).toBe("");
	});

	it("无 @ 仍返回 trim+lowercase 结果", () => {
		expect(normalizeEmail("FOO")).toBe("foo");
	});

	it("@ 在开头或结尾时按原样 (除 lowercase) 返回", () => {
		expect(normalizeEmail("@gmail.com")).toBe("@gmail.com");
		expect(normalizeEmail("foo@")).toBe("foo@");
	});

	it("非字符串抛错", () => {
		expect(() =>
			normalizeEmail(null as unknown as string),
		).toThrow();
	});

	it("trim 前后空白", () => {
		expect(normalizeEmail("  Foo@Gmail.com  ")).toBe("foo@gmail.com");
	});

	it("Gmail 仅 +tag 无本地名时, 退化为 @gmail.com", () => {
		// "+tag@gmail.com" 去 +tag 后本地为空, 函数实现下输出 "@gmail.com"
		expect(normalizeEmail("+tag@gmail.com")).toBe("@gmail.com");
	});
});

describe("isValidEmail — 合法性", () => {
	it("基础合法邮箱", () => {
		expect(isValidEmail("a@b.com")).toBe(true);
		expect(isValidEmail("foo.bar@example.com")).toBe(true);
		expect(isValidEmail("foo+tag@example.co.uk")).toBe(true);
	});

	it("不合法邮箱 → false", () => {
		expect(isValidEmail("")).toBe(false);
		expect(isValidEmail("foo")).toBe(false);
		expect(isValidEmail("foo@")).toBe(false);
		expect(isValidEmail("@bar.com")).toBe(false);
		expect(isValidEmail("foo@bar")).toBe(false);
	});

	it("含空格 → false", () => {
		expect(isValidEmail("foo bar@example.com")).toBe(false);
	});

	it("非字符串 → false", () => {
		expect(isValidEmail(null as unknown as string)).toBe(false);
		expect(isValidEmail(undefined as unknown as string)).toBe(false);
	});

	it("过长 → false", () => {
		const long = "a".repeat(255) + "@b.com";
		expect(isValidEmail(long)).toBe(false);
	});
});
