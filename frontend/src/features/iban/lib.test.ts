/**
 * iban/lib.test.ts — IBAN mod-97 校验测试
 *
 * 覆盖:
 * - 经典样例 (GB82 WEST 1234 5698 7654 32) 应 valid=true
 * - 多国合法 IBAN (DE / FR / NL 等)
 * - 校验位错 / 字符集错 / 长度错 → valid=false
 * - parseIban 永不抛错
 * - formatted 按 4 字符分组
 */

import { describe, it, expect } from "vitest";
import { parseIban, isValidIban } from "./lib";

describe("parseIban — 合法 IBAN", () => {
	it("GB82 WEST 1234 5698 7654 32 (经典样例)", () => {
		const r = parseIban("GB82 WEST 1234 5698 7654 32");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("GB");
		expect(r.checkDigits).toBe("82");
		expect(r.bban).toBe("WEST12345698765432");
		expect(r.formatted).toBe("GB82 WEST 1234 5698 7654 32");
	});

	it("无空格紧凑形式也合法", () => {
		const r = parseIban("GB82WEST12345698765432");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("GB");
	});

	it("德国 DE89 3704 0044 0532 0130 00", () => {
		const r = parseIban("DE89 3704 0044 0532 0130 00");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("DE");
		expect(r.checkDigits).toBe("89");
	});

	it("法国 FR14 2004 1010 0505 0001 3M02 606", () => {
		const r = parseIban("FR1420041010050500013M02606");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("FR");
	});

	it("荷兰 NL91 ABNA 0417 1643 00", () => {
		const r = parseIban("NL91 ABNA 0417 1643 00");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("NL");
	});

	it("比利时 BE68 5390 0754 7034", () => {
		const r = parseIban("BE68 5390 0754 7034");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("BE");
	});

	it("小写输入会被转大写校验", () => {
		const r = parseIban("gb82west12345698765432");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("GB");
	});

	it("含连字符也能被规范化", () => {
		const r = parseIban("GB82-WEST-1234-5698-7654-32");
		expect(r.valid).toBe(true);
	});
});

describe("parseIban — 非法 IBAN", () => {
	it("校验位错误 → valid=false", () => {
		const r = parseIban("GB00WEST12345698765432");
		expect(r.valid).toBe(false);
		// 但仍能识别出国家码与校验位字段
		expect(r.country).toBe("GB");
		expect(r.checkDigits).toBe("00");
	});

	it("含非法字符 → valid=false", () => {
		const r = parseIban("GB82WEST1234@698765432");
		expect(r.valid).toBe(false);
	});

	it("长度过短 → valid=false", () => {
		const r = parseIban("GB82WEST");
		expect(r.valid).toBe(false);
	});

	it("长度过长 → valid=false", () => {
		const r = parseIban("GB82WEST" + "1".repeat(40));
		expect(r.valid).toBe(false);
	});

	it("结构错 (前 2 不是字母) → valid=false", () => {
		const r = parseIban("1282WEST12345698765432");
		expect(r.valid).toBe(false);
	});

	it("结构错 (3-4 位不是数字) → valid=false", () => {
		const r = parseIban("GBABWEST12345698765432");
		expect(r.valid).toBe(false);
	});

	it("空字符串 → valid=false", () => {
		const r = parseIban("");
		expect(r.valid).toBe(false);
		expect(r.country).toBe("");
	});

	it("非字符串 → valid=false 不抛错", () => {
		const r = parseIban(null as unknown as string);
		expect(r.valid).toBe(false);
	});

	it("纯空白 → valid=false", () => {
		const r = parseIban("   ");
		expect(r.valid).toBe(false);
	});
});

describe("parseIban — formatted 字段", () => {
	it("每 4 字符空格分隔", () => {
		const r = parseIban("GB82WEST12345698765432");
		expect(r.formatted).toBe("GB82 WEST 1234 5698 7654 32");
	});

	it("非法字符也会保留 formatted (供 UI 显示)", () => {
		const r = parseIban("GB82WEST1234@698765432");
		expect(r.formatted.length).toBeGreaterThan(0);
	});
});

describe("isValidIban — 简化接口", () => {
	it("合法 → true", () => {
		expect(isValidIban("GB82 WEST 1234 5698 7654 32")).toBe(true);
		expect(isValidIban("DE89 3704 0044 0532 0130 00")).toBe(true);
	});

	it("非法 → false", () => {
		expect(isValidIban("GB00WEST12345698765432")).toBe(false);
		expect(isValidIban("")).toBe(false);
		expect(isValidIban("garbage")).toBe(false);
	});

	it("不抛错 (永远返回 boolean)", () => {
		expect(() => isValidIban(undefined as unknown as string)).not.toThrow();
		expect(isValidIban(undefined as unknown as string)).toBe(false);
	});
});
