/**
 * qr-code/lib.test — QR 码生成测试
 */

import { describe, it, expect } from "vitest";
import { generateQrDataUrl, generateQrSvg } from "./lib";

describe("generateQrDataUrl", () => {
	it("返回 PNG dataURL 前缀", async () => {
		const url = await generateQrDataUrl("hello");
		expect(url.startsWith("data:image/png;base64,")).toBe(true);
	});

	it("base64 部分非空", async () => {
		const url = await generateQrDataUrl("https://example.com");
		const b64 = url.replace(/^data:image\/png;base64,/, "");
		expect(b64.length).toBeGreaterThan(20);
	});

	it("空字符串抛错", async () => {
		await expect(generateQrDataUrl("")).rejects.toThrow();
	});

	it("不同纠错级别都能生成", async () => {
		const levels: Array<"L" | "M" | "Q" | "H"> = ["L", "M", "Q", "H"];
		for (const level of levels) {
			const url = await generateQrDataUrl("test", { level });
			expect(url.startsWith("data:image/png;base64,")).toBe(true);
		}
	});

	it("自定义颜色不抛错", async () => {
		const url = await generateQrDataUrl("color", {
			foreground: "#222222",
			background: "#eeeeee",
		});
		expect(url.startsWith("data:image/png;base64,")).toBe(true);
	});
});

describe("generateQrSvg", () => {
	it("返回 SVG 字符串", async () => {
		const svg = await generateQrSvg("hello");
		expect(svg).toContain("<svg");
		expect(svg).toContain("</svg>");
	});

	it("空字符串抛错", async () => {
		await expect(generateQrSvg("")).rejects.toThrow();
	});

	it("可指定纠错级别", async () => {
		const svg = await generateQrSvg("hello", { level: "H" });
		expect(svg).toContain("<svg");
	});
});
