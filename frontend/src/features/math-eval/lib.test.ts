/**
 * math-eval/lib.test.ts — 数学表达式求值测试
 *
 * 覆盖:
 * - 基础四则与优先级
 * - 函数调用 (单参 / 多参)
 * - 常量 pi / e
 * - 一元负号
 * - 错误位置 ("at column N")
 * - tryEvaluate 不抛错
 */

import { describe, it, expect } from "vitest";
import { evaluateMath, tryEvaluate } from "./lib";

describe("evaluateMath — 基础四则", () => {
	it("2+3*4 = 14", () => {
		expect(evaluateMath("2+3*4")).toBe(14);
	});

	it("(2+3)*4 = 20", () => {
		expect(evaluateMath("(2+3)*4")).toBe(20);
	});

	it("10-3-2 左结合 = 5", () => {
		expect(evaluateMath("10-3-2")).toBe(5);
	});

	it("8/4/2 左结合 = 1", () => {
		expect(evaluateMath("8/4/2")).toBe(1);
	});

	it("2^3^2 右结合 = 512", () => {
		// 2^(3^2) = 2^9 = 512
		expect(evaluateMath("2^3^2")).toBe(512);
	});

	it("10 % 3 = 1", () => {
		expect(evaluateMath("10 % 3")).toBe(1);
	});

	it("小数 1.5 + 0.25 = 1.75", () => {
		expect(evaluateMath("1.5 + 0.25")).toBe(1.75);
	});

	it("科学计数 1.5e2 = 150", () => {
		expect(evaluateMath("1.5e2")).toBe(150);
	});

	it(".5 + .5 = 1", () => {
		expect(evaluateMath(".5 + .5")).toBe(1);
	});
});

describe("evaluateMath — 一元负号", () => {
	it("-5 = -5", () => {
		expect(evaluateMath("-5")).toBe(-5);
	});

	it("-(2+3) = -5", () => {
		expect(evaluateMath("-(2+3)")).toBe(-5);
	});

	it("3 + -2 = 1", () => {
		expect(evaluateMath("3 + -2")).toBe(1);
	});

	it("--3 = 3 (双重负号)", () => {
		expect(evaluateMath("--3")).toBe(3);
	});

	it("+5 = 5 (一元正号)", () => {
		expect(evaluateMath("+5")).toBe(5);
	});
});

describe("evaluateMath — 函数", () => {
	it("sqrt(16) = 4", () => {
		expect(evaluateMath("sqrt(16)")).toBe(4);
	});

	it("abs(-5) = 5", () => {
		expect(evaluateMath("abs(-5)")).toBe(5);
	});

	it("sin(pi/2) ≈ 1", () => {
		expect(evaluateMath("sin(pi/2)")).toBeCloseTo(1, 9);
	});

	it("cos(0) = 1", () => {
		expect(evaluateMath("cos(0)")).toBe(1);
	});

	it("log(100) = 2 (以 10 为底)", () => {
		expect(evaluateMath("log(100)")).toBeCloseTo(2, 9);
	});

	it("ln(e) = 1 (自然对数)", () => {
		expect(evaluateMath("ln(e)")).toBeCloseTo(1, 9);
	});

	it("exp(0) = 1", () => {
		expect(evaluateMath("exp(0)")).toBe(1);
	});

	it("floor(3.7) = 3", () => {
		expect(evaluateMath("floor(3.7)")).toBe(3);
	});

	it("ceil(3.2) = 4", () => {
		expect(evaluateMath("ceil(3.2)")).toBe(4);
	});

	it("round(3.5) = 4", () => {
		expect(evaluateMath("round(3.5)")).toBe(4);
	});

	it("min(3, 1, 2) = 1", () => {
		expect(evaluateMath("min(3, 1, 2)")).toBe(1);
	});

	it("max(3, 1, 2) = 3", () => {
		expect(evaluateMath("max(3, 1, 2)")).toBe(3);
	});

	it("min(7) 单参合法", () => {
		expect(evaluateMath("min(7)")).toBe(7);
	});

	it("嵌套 sqrt(abs(-16)) = 4", () => {
		expect(evaluateMath("sqrt(abs(-16))")).toBe(4);
	});

	it("max(min(2,3), 1) = 2", () => {
		expect(evaluateMath("max(min(2,3), 1)")).toBe(2);
	});
});

describe("evaluateMath — 常量", () => {
	it("pi ≈ 3.14159…", () => {
		expect(evaluateMath("pi")).toBeCloseTo(Math.PI, 9);
	});

	it("e ≈ 2.71828…", () => {
		expect(evaluateMath("e")).toBeCloseTo(Math.E, 9);
	});

	it("常量参与运算 2*pi", () => {
		expect(evaluateMath("2*pi")).toBeCloseTo(2 * Math.PI, 9);
	});

	it("大小写不敏感 PI / E", () => {
		expect(evaluateMath("PI")).toBeCloseTo(Math.PI, 9);
		expect(evaluateMath("E")).toBeCloseTo(Math.E, 9);
	});
});

describe("evaluateMath — 复杂表达式", () => {
	it("(1+2)*(3+4) = 21", () => {
		expect(evaluateMath("(1+2)*(3+4)")).toBe(21);
	});

	it("2^10 = 1024", () => {
		expect(evaluateMath("2^10")).toBe(1024);
	});

	it("sqrt(2)^2 ≈ 2", () => {
		expect(evaluateMath("sqrt(2)^2")).toBeCloseTo(2, 9);
	});

	it("空白容忍 ' 1  +  2 '", () => {
		expect(evaluateMath(" 1  +  2 ")).toBe(3);
	});
});

describe("evaluateMath — 错误处理", () => {
	it("空表达式抛错", () => {
		expect(() => evaluateMath("")).toThrow();
		expect(() => evaluateMath("   ")).toThrow();
	});

	it("非法字符报含位置错误", () => {
		expect(() => evaluateMath("1 + @")).toThrow(/column/);
	});

	it("未闭合括号抛错", () => {
		expect(() => evaluateMath("(1+2")).toThrow();
	});

	it("多余右括号抛错", () => {
		expect(() => evaluateMath("1+2)")).toThrow();
	});

	it("除以 0 抛错", () => {
		expect(() => evaluateMath("1/0")).toThrow(/除以 0/);
	});

	it("模 0 抛错", () => {
		expect(() => evaluateMath("1%0")).toThrow();
	});

	it("未知函数抛错", () => {
		expect(() => evaluateMath("foo(1)")).toThrow();
	});

	it("函数实参数错误抛错", () => {
		expect(() => evaluateMath("sin(1,2)")).toThrow();
		expect(() => evaluateMath("sqrt()")).toThrow();
	});

	it("min / max 空参抛错", () => {
		expect(() => evaluateMath("min()")).toThrow();
	});

	it("函数后必须跟 ( ", () => {
		expect(() => evaluateMath("sin + 1")).toThrow();
	});

	it("非法逗号抛错", () => {
		expect(() => evaluateMath("1,2")).toThrow();
	});
});

describe("tryEvaluate — 不抛错版本", () => {
	it("成功返回 ok=true + value", () => {
		const r = tryEvaluate("1+2");
		expect(r.ok).toBe(true);
		expect(r.value).toBe(3);
	});

	it("失败返回 ok=false + error", () => {
		const r = tryEvaluate("1+");
		expect(r.ok).toBe(false);
		expect(typeof r.error).toBe("string");
	});

	it("空串失败", () => {
		const r = tryEvaluate("");
		expect(r.ok).toBe(false);
	});

	it("error 含 column 位置信息 (非法字符场景)", () => {
		const r = tryEvaluate("1 + @");
		expect(r.ok).toBe(false);
		expect(r.error).toMatch(/column/);
	});
});
