/**
 * color-converter/lib.test.ts — 颜色多格式互转测试
 *
 * 覆盖:
 * - parseColor: 命名色 / hex / rgb / hsl / hsv 自动识别
 * - hexToRgb / rgbToHex 互逆
 * - rgbToHsl / hslToRgb 互逆 (经典锚点 red / green / blue)
 * - rgbToHsv / hsvToRgb 互逆
 * - 异常: 非法输入
 */

import { describe, it, expect } from "vitest";
import {
	parseColor,
	hexToRgb,
	rgbToHex,
	rgbToHsl,
	hslToRgb,
	rgbToHsv,
	hsvToRgb,
} from "./lib";

describe("parseColor — 命名色", () => {
	it("red ↔ #ff0000 ↔ rgb(255,0,0)", () => {
		const r = parseColor("red");
		expect(r.hex).toBe("#ff0000");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("blue / green / black / white 命名色", () => {
		expect(parseColor("blue").hex).toBe("#0000ff");
		expect(parseColor("black").hex).toBe("#000000");
		expect(parseColor("white").hex).toBe("#ffffff");
	});

	it("yellow / orange / purple / pink", () => {
		expect(parseColor("yellow").hex).toBe("#ffff00");
		expect(parseColor("orange").hex).toBe("#ffa500");
		expect(parseColor("purple").hex).toBe("#800080");
		expect(parseColor("pink").hex).toBe("#ffc0cb");
	});

	it("gray 与 grey 等价", () => {
		expect(parseColor("gray").hex).toBe(parseColor("grey").hex);
	});

	it("命名色大小写不敏感", () => {
		expect(parseColor("RED").hex).toBe("#ff0000");
		expect(parseColor("Cyan").hex).toBe("#00ffff");
	});

	it("cyan / magenta", () => {
		expect(parseColor("cyan").hex).toBe("#00ffff");
		expect(parseColor("magenta").hex).toBe("#ff00ff");
	});
});

describe("parseColor — hex", () => {
	it("#ff0000 → 红色", () => {
		const r = parseColor("#ff0000");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("#f00 (3 位) 自动展开", () => {
		const r = parseColor("#f00");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("不带 # 的 6 位 hex", () => {
		const r = parseColor("00ff00");
		expect(r.rgb).toEqual({ r: 0, g: 255, b: 0 });
	});

	it("8 位 hex 忽略 alpha", () => {
		const r = parseColor("#ff000080");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("大写 hex 也合法", () => {
		const r = parseColor("#FF00FF");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 255 });
		expect(r.hex).toBe("#ff00ff"); // 输出统一小写
	});
});

describe("parseColor — rgb()", () => {
	it("rgb(255,0,0) → 红色", () => {
		const r = parseColor("rgb(255,0,0)");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
		expect(r.hex).toBe("#ff0000");
	});

	it("rgb(255 0 0) 空格分隔", () => {
		const r = parseColor("rgb(255 0 0)");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("rgba(255,0,0,0.5) 忽略 alpha", () => {
		const r = parseColor("rgba(255,0,0,0.5)");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("rgb(100%, 0%, 0%) 百分比", () => {
		const r = parseColor("rgb(100%, 0%, 0%)");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("rgb 越界自动 clamp", () => {
		const r = parseColor("rgb(300, -10, 128)");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 128 });
	});
});

describe("parseColor — hsl()", () => {
	it("hsl(0, 100%, 50%) → 红色", () => {
		const r = parseColor("hsl(0, 100%, 50%)");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("hsl(120, 100%, 25%) → 深绿", () => {
		const r = parseColor("hsl(120, 100%, 25%)");
		// 深绿 ≈ #008000
		expect(r.hex).toBe("#008000");
	});

	it("hsl(240, 100%, 50%) → 蓝", () => {
		const r = parseColor("hsl(240, 100%, 50%)");
		expect(r.rgb).toEqual({ r: 0, g: 0, b: 255 });
	});

	it("hsl 0% 饱和度 = 灰阶", () => {
		const r = parseColor("hsl(0, 0%, 50%)");
		expect(r.rgb.r).toBe(r.rgb.g);
		expect(r.rgb.g).toBe(r.rgb.b);
	});
});

describe("parseColor — hsv()", () => {
	it("hsv(0, 100%, 100%) → 红色", () => {
		const r = parseColor("hsv(0, 100%, 100%)");
		expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
	});

	it("hsv(120, 100%, 100%) → 纯绿", () => {
		const r = parseColor("hsv(120, 100%, 100%)");
		expect(r.rgb).toEqual({ r: 0, g: 255, b: 0 });
	});

	it("hsv(240, 100%, 100%) → 纯蓝", () => {
		const r = parseColor("hsv(240, 100%, 100%)");
		expect(r.rgb).toEqual({ r: 0, g: 0, b: 255 });
	});

	it("hsv 0% 饱和 = 灰阶", () => {
		const r = parseColor("hsv(0, 0%, 50%)");
		expect(r.rgb.r).toBe(r.rgb.g);
		expect(r.rgb.g).toBe(r.rgb.b);
	});
});

describe("hexToRgb / rgbToHex 互逆", () => {
	const samples = [
		"#000000",
		"#ffffff",
		"#ff0000",
		"#00ff00",
		"#0000ff",
		"#808080",
		"#abcdef",
	];

	it("互逆性", () => {
		for (const s of samples) {
			expect(rgbToHex(hexToRgb(s))).toBe(s);
		}
	});

	it("非法 hex 抛错", () => {
		expect(() => hexToRgb("xyz")).toThrow();
		expect(() => hexToRgb("#zzz")).toThrow();
		expect(() => hexToRgb("")).toThrow();
	});
});

describe("rgbToHsl / hslToRgb 互逆", () => {
	it("红 (255,0,0) → hsl(0,100,50)", () => {
		const hsl = rgbToHsl({ r: 255, g: 0, b: 0 });
		expect(hsl).toEqual({ h: 0, s: 100, l: 50 });
	});

	it("绿 (0,255,0) → hsl(120,100,50)", () => {
		const hsl = rgbToHsl({ r: 0, g: 255, b: 0 });
		expect(hsl).toEqual({ h: 120, s: 100, l: 50 });
	});

	it("蓝 (0,0,255) → hsl(240,100,50)", () => {
		const hsl = rgbToHsl({ r: 0, g: 0, b: 255 });
		expect(hsl).toEqual({ h: 240, s: 100, l: 50 });
	});

	it("黑白灰 hsl 饱和度 0", () => {
		expect(rgbToHsl({ r: 0, g: 0, b: 0 }).s).toBe(0);
		expect(rgbToHsl({ r: 255, g: 255, b: 255 }).s).toBe(0);
		expect(rgbToHsl({ r: 128, g: 128, b: 128 }).s).toBe(0);
	});

	it("hsl → rgb → hsl 互逆 (锚点)", () => {
		const samples: Array<[number, number, number]> = [
			[0, 100, 50],
			[120, 100, 50],
			[240, 100, 50],
			[0, 0, 50],
			[60, 100, 50],
		];
		for (const [h, s, l] of samples) {
			const back = rgbToHsl(hslToRgb({ h, s, l }));
			// 容许 ±1 的整数舍入
			expect(Math.abs(back.h - h) <= 1 || Math.abs(back.h - h - 360) <= 1).toBe(
				true,
			);
			expect(Math.abs(back.s - s)).toBeLessThanOrEqual(1);
			expect(Math.abs(back.l - l)).toBeLessThanOrEqual(1);
		}
	});
});

describe("rgbToHsv / hsvToRgb 互逆", () => {
	it("红 → hsv(0,100,100)", () => {
		expect(rgbToHsv({ r: 255, g: 0, b: 0 })).toEqual({
			h: 0,
			s: 100,
			v: 100,
		});
	});

	it("绿 → hsv(120,100,100)", () => {
		expect(rgbToHsv({ r: 0, g: 255, b: 0 })).toEqual({
			h: 120,
			s: 100,
			v: 100,
		});
	});

	it("蓝 → hsv(240,100,100)", () => {
		expect(rgbToHsv({ r: 0, g: 0, b: 255 })).toEqual({
			h: 240,
			s: 100,
			v: 100,
		});
	});

	it("黑 → hsv(0,0,0)", () => {
		expect(rgbToHsv({ r: 0, g: 0, b: 0 })).toEqual({
			h: 0,
			s: 0,
			v: 0,
		});
	});

	it("白 → hsv(0,0,100)", () => {
		expect(rgbToHsv({ r: 255, g: 255, b: 255 })).toEqual({
			h: 0,
			s: 0,
			v: 100,
		});
	});

	it("hsv → rgb → hsv 互逆 (锚点)", () => {
		const samples: Array<[number, number, number]> = [
			[0, 100, 100],
			[120, 100, 100],
			[240, 100, 100],
			[60, 100, 100],
			[180, 100, 100],
			[0, 0, 50],
		];
		for (const [h, s, v] of samples) {
			const back = rgbToHsv(hsvToRgb({ h, s, v }));
			expect(Math.abs(back.h - h) <= 1 || Math.abs(back.h - h - 360) <= 1).toBe(
				true,
			);
			expect(Math.abs(back.s - s)).toBeLessThanOrEqual(1);
			expect(Math.abs(back.v - v)).toBeLessThanOrEqual(1);
		}
	});
});

describe("parseColor — 异常", () => {
	it("空字符串抛错", () => {
		expect(() => parseColor("")).toThrow();
		expect(() => parseColor("   ")).toThrow();
	});

	it("非字符串抛错", () => {
		expect(() => parseColor(null as unknown as string)).toThrow();
	});

	it("无法识别格式抛错", () => {
		expect(() => parseColor("garbage")).toThrow();
		expect(() => parseColor("rgb(")).toThrow();
		expect(() => parseColor("hsl()")).toThrow();
	});

	it("非法 hex 抛错", () => {
		expect(() => parseColor("#gg0000")).toThrow();
	});
});

describe("parseColor — 全套互转一致性", () => {
	it("red ↔ #ff0000 ↔ rgb(255,0,0) ↔ hsl(0,100,50) ↔ hsv(0,100,100)", () => {
		const refs = [
			"red",
			"#ff0000",
			"#FF0000",
			"rgb(255,0,0)",
			"hsl(0, 100%, 50%)",
			"hsv(0, 100%, 100%)",
		];
		for (const s of refs) {
			const r = parseColor(s);
			expect(r.rgb).toEqual({ r: 255, g: 0, b: 0 });
			expect(r.hex).toBe("#ff0000");
			expect(r.hsl).toEqual({ h: 0, s: 100, l: 50 });
			expect(r.hsv).toEqual({ h: 0, s: 100, v: 100 });
		}
	});

	it("parseColor 输出 4 种字段都填充", () => {
		const r = parseColor("#336699");
		expect(typeof r.hex).toBe("string");
		expect(typeof r.rgb.r).toBe("number");
		expect(typeof r.hsl.h).toBe("number");
		expect(typeof r.hsv.h).toBe("number");
	});
});
