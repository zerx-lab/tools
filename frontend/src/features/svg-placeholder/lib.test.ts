/**
 * svg-placeholder/lib.test — SVG 占位图生成测试
 */

import { describe, it, expect } from "vitest";
import { generateSvgPlaceholder, svgToDataUrl } from "./lib";

describe("generateSvgPlaceholder", () => {
	it("生成包含 width / height 的 SVG", () => {
		const svg = generateSvgPlaceholder({ width: 320, height: 200 });
		expect(svg).toContain("<svg");
		expect(svg).toContain("</svg>");
		expect(svg).toContain('width="320"');
		expect(svg).toContain('height="200"');
	});

	it("默认文本为 'WIDTHxHEIGHT'", () => {
		const svg = generateSvgPlaceholder({ width: 320, height: 200 });
		expect(svg).toContain(">320x200<");
	});

	it("自定义文本生效", () => {
		const svg = generateSvgPlaceholder({
			width: 100,
			height: 100,
			text: "占位",
		});
		expect(svg).toContain(">占位<");
	});

	it("默认背景色 #1f2937 与前景 #94a3b8", () => {
		const svg = generateSvgPlaceholder({ width: 50, height: 50 });
		expect(svg).toContain('fill="#1f2937"');
		expect(svg).toContain('fill="#94a3b8"');
	});

	it("自定义颜色与字号生效", () => {
		const svg = generateSvgPlaceholder({
			width: 200,
			height: 100,
			bg: "#000000",
			fg: "#ffffff",
			fontSize: 32,
		});
		expect(svg).toContain('fill="#000000"');
		expect(svg).toContain('fill="#ffffff"');
		expect(svg).toContain('font-size="32"');
	});

	it("默认字号约为 height/4", () => {
		const svg = generateSvgPlaceholder({ width: 200, height: 200 });
		expect(svg).toContain('font-size="50"');
	});

	it("文本中的特殊字符会被转义", () => {
		const svg = generateSvgPlaceholder({
			width: 100,
			height: 100,
			text: "<a&b>",
		});
		expect(svg).toContain("&lt;a&amp;b&gt;");
		expect(svg).not.toContain("<a&b>");
	});

	it("非法宽高抛错", () => {
		expect(() =>
			generateSvgPlaceholder({ width: 0, height: 100 }),
		).toThrow();
		expect(() =>
			generateSvgPlaceholder({ width: 100, height: -1 }),
		).toThrow();
	});
});

describe("svgToDataUrl", () => {
	it("返回 data:image/svg+xml;base64, 前缀", () => {
		const svg = generateSvgPlaceholder({ width: 50, height: 50 });
		const url = svgToDataUrl(svg);
		expect(url.startsWith("data:image/svg+xml;base64,")).toBe(true);
	});

	it("base64 部分非空", () => {
		const url = svgToDataUrl("<svg/>");
		const b64 = url.replace(/^data:image\/svg\+xml;base64,/, "");
		expect(b64.length).toBeGreaterThan(0);
	});

	it("非字符串输入抛错", () => {
		expect(() => svgToDataUrl(123 as unknown as string)).toThrow();
	});
});
