/**
 * wifi-qr/lib.test — WiFi QR 字符串构造与解析测试
 */

import { describe, it, expect } from "vitest";
import {
	buildWifiString,
	parseWifiString,
	generateWifiQrDataUrl,
} from "./lib";

describe("buildWifiString", () => {
	it("WPA 标准格式", () => {
		const s = buildWifiString({
			ssid: "Foo",
			password: "Bar",
			auth: "WPA",
		});
		expect(s).toBe("WIFI:T:WPA;S:Foo;P:Bar;H:false;;");
	});

	it("hidden=true 输出 H:true", () => {
		const s = buildWifiString({
			ssid: "Foo",
			password: "Bar",
			auth: "WPA",
			hidden: true,
		});
		expect(s).toContain("H:true");
	});

	it("nopass 不输出 P 字段", () => {
		const s = buildWifiString({ ssid: "Open", auth: "nopass" });
		expect(s).toBe("WIFI:T:nopass;S:Open;H:false;;");
		expect(s).not.toContain("P:");
	});

	it("特殊字符会被转义 (; , : \" \\)", () => {
		const s = buildWifiString({
			ssid: "a;b,c:d\"e\\f",
			password: "p;w",
			auth: "WPA",
		});
		// SSID 中每个特殊字符前应带反斜杠
		expect(s).toContain("S:a\\;b\\,c\\:d\\\"e\\\\f");
		expect(s).toContain("P:p\\;w");
	});

	it("空 SSID 抛错", () => {
		expect(() => buildWifiString({ ssid: "", auth: "WPA" })).toThrow();
	});
});

describe("parseWifiString", () => {
	it("解析标准 WPA 字符串", () => {
		const cfg = parseWifiString("WIFI:T:WPA;S:Foo;P:Bar;H:false;;");
		expect(cfg).toEqual({
			ssid: "Foo",
			password: "Bar",
			auth: "WPA",
			hidden: false,
		});
	});

	it("解析 nopass 字符串", () => {
		const cfg = parseWifiString("WIFI:T:nopass;S:Open;H:false;;");
		expect(cfg.ssid).toBe("Open");
		expect(cfg.auth).toBe("nopass");
		expect(cfg.password).toBeUndefined();
	});

	it("解析含转义字符的字段", () => {
		const original = {
			ssid: "a;b,c:d\"e\\f",
			password: "p;w",
			auth: "WPA" as const,
		};
		const s = buildWifiString(original);
		const parsed = parseWifiString(s);
		expect(parsed.ssid).toBe(original.ssid);
		expect(parsed.password).toBe(original.password);
	});

	it("hidden=true 正确解析", () => {
		const cfg = parseWifiString("WIFI:T:WPA;S:Foo;P:Bar;H:true;;");
		expect(cfg.hidden).toBe(true);
	});

	it("缺失前缀抛错", () => {
		expect(() => parseWifiString("T:WPA;S:Foo;P:Bar;;")).toThrow();
	});

	it("缺失结尾 ;; 抛错", () => {
		expect(() => parseWifiString("WIFI:T:WPA;S:Foo;P:Bar")).toThrow();
	});

	it("不支持的认证类型抛错", () => {
		expect(() =>
			parseWifiString("WIFI:T:OWE;S:Foo;P:Bar;;"),
		).toThrow();
	});

	it("缺失 SSID 抛错", () => {
		expect(() => parseWifiString("WIFI:T:WPA;P:Bar;;")).toThrow();
	});

	it("build/parse 互逆", () => {
		const cfg = {
			ssid: "MyNet",
			password: "p@ss-W0rd",
			auth: "WPA" as const,
			hidden: true,
		};
		const s = buildWifiString(cfg);
		const back = parseWifiString(s);
		expect(back).toEqual(cfg);
	});
});

describe("generateWifiQrDataUrl", () => {
	it("返回 PNG dataURL", async () => {
		const url = await generateWifiQrDataUrl({
			ssid: "Foo",
			password: "Bar",
			auth: "WPA",
		});
		expect(url.startsWith("data:image/png;base64,")).toBe(true);
	});
});
