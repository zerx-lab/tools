/**
 * user-agent/lib.test.ts — User-Agent 解析测试
 *
 * 覆盖:
 * - Chrome / Firefox / Safari / Edge 浏览器识别
 * - 引擎识别 (Blink / WebKit / Gecko)
 * - 操作系统识别 (Windows / macOS / iOS / Android / Linux)
 * - 设备类型 (mobile / tablet / desktop)
 * - 爬虫识别
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import { parseUserAgent } from "./lib";

describe("parseUserAgent — 浏览器识别", () => {
	it("Chrome (Windows)", () => {
		const ua =
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
		const r = parseUserAgent(ua);
		expect(r.browser.name).toBe("Chrome");
		expect(r.browser.version).toMatch(/^120\./);
	});

	it("Firefox (Linux)", () => {
		const ua =
			"Mozilla/5.0 (X11; Linux x86_64; rv:115.0) Gecko/20100101 Firefox/115.0";
		const r = parseUserAgent(ua);
		expect(r.browser.name).toBe("Firefox");
		expect(r.browser.version).toMatch(/^115/);
	});

	it("Safari (macOS) — 不会被识别为 Chrome", () => {
		const ua =
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
		const r = parseUserAgent(ua);
		expect(r.browser.name).toBe("Safari");
		expect(r.browser.version).toBe("17.0");
	});

	it("Edge (Chromium) — 优先级高于 Chrome", () => {
		const ua =
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.2210.91";
		const r = parseUserAgent(ua);
		expect(r.browser.name).toBe("Edge");
		expect(r.browser.version).toMatch(/^120\./);
	});

	it("Opera (OPR/)", () => {
		const ua =
			"Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36 OPR/106.0.0.0";
		const r = parseUserAgent(ua);
		expect(r.browser.name).toBe("Opera");
	});

	it("IE 11 (Trident)", () => {
		const ua =
			"Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko";
		const r = parseUserAgent(ua);
		expect(r.browser.name).toBe("Internet Explorer");
		expect(r.browser.version).toBe("11.0");
	});
});

describe("parseUserAgent — 引擎识别", () => {
	it("Chrome → Blink", () => {
		const ua =
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
		const r = parseUserAgent(ua);
		expect(r.engine.name).toBe("Blink");
	});

	it("Firefox → Gecko", () => {
		const ua =
			"Mozilla/5.0 (X11; Linux x86_64; rv:115.0) Gecko/20100101 Firefox/115.0";
		const r = parseUserAgent(ua);
		expect(r.engine.name).toBe("Gecko");
	});

	it("Safari → WebKit", () => {
		const ua =
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
		const r = parseUserAgent(ua);
		expect(r.engine.name).toBe("WebKit");
	});

	it("IE → Trident", () => {
		const ua =
			"Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko";
		const r = parseUserAgent(ua);
		expect(r.engine.name).toBe("Trident");
	});
});

describe("parseUserAgent — 操作系统识别", () => {
	it("Windows 10/11 (NT 10.0)", () => {
		const ua =
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36";
		const r = parseUserAgent(ua);
		expect(r.os.name).toBe("Windows");
		expect(r.os.version).toBe("10/11");
	});

	it("macOS (下划线 → 点分版本号)", () => {
		const ua =
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15";
		const r = parseUserAgent(ua);
		expect(r.os.name).toBe("macOS");
		expect(r.os.version).toBe("10.15.7");
	});

	it("iOS (iPhone)", () => {
		const ua =
			"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1";
		const r = parseUserAgent(ua);
		expect(r.os.name).toBe("iOS");
		expect(r.os.version).toBe("17.0");
	});

	it("Android (含版本)", () => {
		const ua =
			"Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36";
		const r = parseUserAgent(ua);
		expect(r.os.name).toBe("Android");
		expect(r.os.version).toBe("13");
	});

	it("Linux (无具体版本)", () => {
		const ua =
			"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36";
		const r = parseUserAgent(ua);
		expect(r.os.name).toBe("Linux");
	});
});

describe("parseUserAgent — 设备类型", () => {
	it("桌面 Chrome 默认 desktop", () => {
		const ua =
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36";
		const r = parseUserAgent(ua);
		expect(r.device.type).toBe("desktop");
	});

	it("iPhone → mobile + Apple", () => {
		const ua =
			"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1";
		const r = parseUserAgent(ua);
		expect(r.device.type).toBe("mobile");
		expect(r.device.vendor).toBe("Apple");
	});

	it("iPad → tablet + Apple", () => {
		const ua =
			"Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1";
		const r = parseUserAgent(ua);
		expect(r.device.type).toBe("tablet");
		expect(r.device.vendor).toBe("Apple");
	});

	it("Android Mobile → mobile", () => {
		const ua =
			"Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36";
		const r = parseUserAgent(ua);
		expect(r.device.type).toBe("mobile");
	});

	it("Android (无 Mobile 关键字) → tablet", () => {
		const ua =
			"Mozilla/5.0 (Linux; Android 13; SM-T970) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36";
		const r = parseUserAgent(ua);
		expect(r.device.type).toBe("tablet");
	});
});

describe("parseUserAgent — 爬虫识别", () => {
	it("Googlebot", () => {
		const r = parseUserAgent(
			"Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
		);
		expect(r.isBot).toBe(true);
	});

	it("bingbot", () => {
		const r = parseUserAgent(
			"Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
		);
		expect(r.isBot).toBe(true);
	});

	it("curl", () => {
		const r = parseUserAgent("curl/8.4.0");
		expect(r.isBot).toBe(true);
	});

	it("普通 Firefox 不视为 bot", () => {
		const ua =
			"Mozilla/5.0 (X11; Linux x86_64; rv:115.0) Gecko/20100101 Firefox/115.0";
		const r = parseUserAgent(ua);
		expect(r.isBot).toBe(false);
	});
});

describe("parseUserAgent — 异常", () => {
	it("非字符串输入抛 TypeError", () => {
		expect(() => parseUserAgent(123 as unknown as string)).toThrow(TypeError);
	});

	it("空串返回 desktop 默认值, 不抛错", () => {
		const r = parseUserAgent("");
		expect(r.raw).toBe("");
		expect(r.device.type).toBe("desktop");
		expect(r.isBot).toBe(false);
	});

	it("无法识别的 UA 仍返回结构, name 为 undefined", () => {
		const r = parseUserAgent("MyCustomClient/1.0");
		expect(r.browser.name).toBeUndefined();
		expect(r.os.name).toBeUndefined();
		expect(r.device.type).toBe("desktop");
	});
});
