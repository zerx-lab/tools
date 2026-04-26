/**
 * nato/lib.test — NATO 拼读测试
 */

import { describe, it, expect } from "vitest";
import { NATO_MAP, toNato } from "./lib";

describe("NATO_MAP", () => {
	it("包含 26 个字母", () => {
		const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
		for (const l of letters) {
			expect(NATO_MAP[l]).toBeTruthy();
		}
	});

	it("包含 0..9 数字", () => {
		for (let n = 0; n <= 9; n++) {
			expect(NATO_MAP[String(n)]).toBeTruthy();
		}
	});

	it("9 拼读为 Niner (避免与 Five 混淆)", () => {
		expect(NATO_MAP["9"]).toBe("Niner");
	});

	it("常见码字符合 ICAO 标准", () => {
		expect(NATO_MAP.A).toBe("Alpha");
		expect(NATO_MAP.B).toBe("Bravo");
		expect(NATO_MAP.J).toBe("Juliett");
		expect(NATO_MAP.X).toBe("X-ray");
		expect(NATO_MAP.Z).toBe("Zulu");
	});
});

describe("toNato", () => {
	it("基础: 字母转 NATO", () => {
		expect(toNato("ABC")).toBe("Alpha Bravo Charlie");
	});

	it("大小写不敏感", () => {
		expect(toNato("abc")).toBe("Alpha Bravo Charlie");
		expect(toNato("AbC")).toBe("Alpha Bravo Charlie");
	});

	it("数字也参与拼读", () => {
		expect(toNato("911")).toBe("Niner One One");
	});

	it("混合字母与数字", () => {
		expect(toNato("A1")).toBe("Alpha One");
	});

	it("空白字符被跳过", () => {
		expect(toNato("A B")).toBe("Alpha Bravo");
		expect(toNato("A\nB\tC")).toBe("Alpha Bravo Charlie");
	});

	it("未知字符用 [unknown] 占位", () => {
		expect(toNato("A!")).toBe("Alpha [unknown]");
	});

	it("中文字符也被视为未知", () => {
		expect(toNato("A中")).toBe("Alpha [unknown]");
	});

	it("自定义 joiner", () => {
		expect(toNato("ABC", { joiner: " - " })).toBe(
			"Alpha - Bravo - Charlie",
		);
		expect(toNato("AB", { joiner: "\n" })).toBe("Alpha\nBravo");
	});

	it("空字符串返回空字符串", () => {
		expect(toNato("")).toBe("");
	});

	it("非字符串返回空字符串", () => {
		expect(toNato(undefined as unknown as string)).toBe("");
	});

	it("纯空白返回空字符串", () => {
		expect(toNato("   ")).toBe("");
	});
});
