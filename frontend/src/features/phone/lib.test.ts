/**
 * phone/lib.test.ts — 简易电话号码解析测试
 *
 * 覆盖:
 * - 6 国 (CN/US/JP/GB/DE/FR) 各自的合法/非法
 * - +前缀 / 00 国际前缀 / 本地形式 + defaultCountry
 * - e164 / formatted / areaCode / valid 字段
 * - 异常: 非字符串 / 空串 / 未知前缀
 */

import { describe, it, expect } from "vitest";
import { parsePhone } from "./lib";

describe("parsePhone — 中国 +86", () => {
	it("+8613812345678 valid=true", () => {
		const r = parsePhone("+8613812345678");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("CN");
		expect(r.e164).toBe("+8613812345678");
		expect(r.formatted).toBe("138 1234 5678");
	});

	it("13812345678 + defaultCountry CN valid", () => {
		const r = parsePhone("13812345678", "CN");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("CN");
		expect(r.e164).toBe("+8613812345678");
	});

	it("含分隔符 138-1234-5678 valid", () => {
		const r = parsePhone("138-1234-5678", "CN");
		expect(r.valid).toBe(true);
		expect(r.formatted).toBe("138 1234 5678");
	});

	it("非 1[3-9] 开头 → invalid", () => {
		const r = parsePhone("12812345678", "CN");
		expect(r.valid).toBe(false);
	});

	it("位数错误 → invalid", () => {
		const r = parsePhone("138123456", "CN");
		expect(r.valid).toBe(false);
	});

	it("0086 国际前缀也能识别", () => {
		const r = parsePhone("008613812345678");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("CN");
	});
});

describe("parsePhone — 美国 +1", () => {
	it("+14155551234 valid", () => {
		const r = parsePhone("+14155551234");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("US");
		expect(r.formatted).toBe("(415) 555-1234");
		expect(r.areaCode).toBe("415");
	});

	it("415-555-1234 + defaultCountry US valid", () => {
		const r = parsePhone("415-555-1234", "US");
		expect(r.valid).toBe(true);
		expect(r.e164).toBe("+14155551234");
	});

	it("(415) 555-1234 含括号 valid", () => {
		const r = parsePhone("(415) 555-1234", "US");
		expect(r.valid).toBe(true);
	});

	it("首位 1 (NXX 必须 N=2-9) → invalid", () => {
		const r = parsePhone("+11155551234");
		expect(r.valid).toBe(false);
	});

	it("位数不足 → invalid", () => {
		const r = parsePhone("415-555", "US");
		expect(r.valid).toBe(false);
	});
});

describe("parsePhone — 日本 +81", () => {
	it("+819012345678 (移动) valid", () => {
		const r = parsePhone("+819012345678");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("JP");
		expect(r.formatted).toBe("090-1234-5678");
	});

	it("09012345678 + defaultCountry JP valid", () => {
		const r = parsePhone("09012345678", "JP");
		expect(r.valid).toBe(true);
		expect(r.e164).toBe("+819012345678");
	});

	it("东京 03 固话 +81312345678 valid", () => {
		const r = parsePhone("+81312345678");
		expect(r.valid).toBe(true);
		expect(r.formatted).toBe("03-1234-5678");
	});

	it("位数不足 → invalid", () => {
		const r = parsePhone("+8190123", "JP" as const);
		expect(r.valid).toBe(false);
	});
});

describe("parsePhone — 英国 +44", () => {
	it("+447911123456 移动 valid", () => {
		const r = parsePhone("+447911123456");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("GB");
		expect(r.formatted).toContain("07911");
	});

	it("07911 123456 + defaultCountry GB valid", () => {
		const r = parsePhone("07911 123456", "GB");
		expect(r.valid).toBe(true);
		expect(r.e164).toBe("+447911123456");
	});

	it("位数不足 → invalid", () => {
		const r = parsePhone("+4412345", "GB");
		expect(r.valid).toBe(false);
	});
});

describe("parsePhone — 德国 +49", () => {
	it("+4915123456789 移动 valid", () => {
		const r = parsePhone("+4915123456789");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("DE");
	});

	it("030 12345678 柏林 + defaultCountry DE valid", () => {
		const r = parsePhone("030 12345678", "DE");
		expect(r.valid).toBe(true);
		expect(r.e164).toBe("+493012345678");
	});

	it("位数太短 → invalid", () => {
		const r = parsePhone("+4912345", "DE");
		expect(r.valid).toBe(false);
	});
});

describe("parsePhone — 法国 +33", () => {
	it("+33123456789 valid", () => {
		const r = parsePhone("+33123456789");
		expect(r.valid).toBe(true);
		expect(r.country).toBe("FR");
		expect(r.formatted).toBe("01 23 45 67 89");
	});

	it("0123456789 + defaultCountry FR valid", () => {
		const r = parsePhone("0123456789", "FR");
		expect(r.valid).toBe(true);
		expect(r.e164).toBe("+33123456789");
	});

	it("位数不足 → invalid", () => {
		const r = parsePhone("+331234", "FR");
		expect(r.valid).toBe(false);
	});

	it("首位 0 (国际形式不允许) → invalid", () => {
		// "+33012345678" 主体为 "012345678", 首位 0 不符 [1-9]
		const r = parsePhone("+33012345678");
		expect(r.valid).toBe(false);
	});
});

describe("parsePhone — 异常与边界", () => {
	it("空字符串 → invalid 不抛错", () => {
		const r = parsePhone("");
		expect(r.valid).toBe(false);
		expect(r.country).toBe("");
	});

	it("非字符串 → invalid 不抛错", () => {
		const r = parsePhone(null as unknown as string);
		expect(r.valid).toBe(false);
	});

	it("未知 + 前缀 → invalid", () => {
		const r = parsePhone("+9991234567");
		expect(r.valid).toBe(false);
	});

	it("默认国家为 CN", () => {
		const r = parsePhone("13812345678");
		expect(r.country).toBe("CN");
		expect(r.valid).toBe(true);
	});

	it("trim 前后空白", () => {
		const r = parsePhone("  +8613812345678  ");
		expect(r.valid).toBe(true);
	});

	it("areaCode 字段 (US)", () => {
		const r = parsePhone("+14155551234");
		expect(r.areaCode).toBe("415");
	});
});
