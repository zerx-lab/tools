/**
 * mime-types/lib.test.ts — MIME 类型与扩展名互查测试
 *
 * 覆盖:
 * - 数据集合规模
 * - lookupByExt 大小写 / 前导点 / 不存在
 * - lookupByMime 单扩展 / 多扩展
 * - searchMime 在 ext / mime / description 上的子串匹配
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import {
	MIME_DB,
	lookupByExt,
	lookupByMime,
	searchMime,
} from "./lib";

describe("MIME_DB — 数据集合", () => {
	it("至少包含 100 条条目", () => {
		expect(MIME_DB.length).toBeGreaterThanOrEqual(100);
	});

	it("覆盖图像 / 视频 / 音频 / 文档 / 代码 / 压缩 / 字体", () => {
		const mimes = MIME_DB.map((e) => e.mime.toLowerCase());
		expect(mimes.some((m) => m.startsWith("image/"))).toBe(true);
		expect(mimes.some((m) => m.startsWith("video/"))).toBe(true);
		expect(mimes.some((m) => m.startsWith("audio/"))).toBe(true);
		expect(mimes.some((m) => m.startsWith("font/"))).toBe(true);
		expect(mimes.some((m) => m.includes("zip"))).toBe(true);
		expect(mimes.some((m) => m.includes("pdf"))).toBe(true);
		expect(mimes.some((m) => m.includes("javascript"))).toBe(true);
	});

	it("ext 全部为小写且不含前导点", () => {
		for (const e of MIME_DB) {
			expect(e.ext).toBe(e.ext.toLowerCase());
			expect(e.ext.startsWith(".")).toBe(false);
			expect(e.ext.length).toBeGreaterThan(0);
		}
	});

	it("每条都有非空 mime 字段", () => {
		for (const e of MIME_DB) {
			expect(e.mime.length).toBeGreaterThan(0);
		}
	});
});

describe("lookupByExt", () => {
	it("基本扩展名 → MIME", () => {
		expect(lookupByExt("png")).toBe("image/png");
		expect(lookupByExt("json")).toBe("application/json");
		expect(lookupByExt("pdf")).toBe("application/pdf");
	});

	it("大小写不敏感", () => {
		expect(lookupByExt("PNG")).toBe("image/png");
		expect(lookupByExt("Json")).toBe("application/json");
	});

	it("自动去前导点", () => {
		expect(lookupByExt(".png")).toBe("image/png");
		expect(lookupByExt(".PDF")).toBe("application/pdf");
	});

	it("自动 trim", () => {
		expect(lookupByExt("  png  ")).toBe("image/png");
	});

	it("不存在的扩展名返回 undefined", () => {
		expect(lookupByExt("xxxnotreal")).toBeUndefined();
		expect(lookupByExt("")).toBeUndefined();
		expect(lookupByExt("   ")).toBeUndefined();
	});

	it("非字符串输入返回 undefined", () => {
		expect(lookupByExt(123 as unknown as string)).toBeUndefined();
		expect(lookupByExt(null as unknown as string)).toBeUndefined();
	});
});

describe("lookupByMime", () => {
	it("单扩展名 MIME → 单元素数组", () => {
		expect(lookupByMime("image/png")).toEqual(["png"]);
	});

	it("多扩展名 MIME → 多个 ext 聚合 (image/jpeg)", () => {
		const exts = lookupByMime("image/jpeg");
		expect(exts).toContain("jpg");
		expect(exts).toContain("jpeg");
		expect(exts).toContain("jpe");
	});

	it("多扩展名 MIME (text/html)", () => {
		const exts = lookupByMime("text/html");
		expect(exts).toContain("html");
		expect(exts).toContain("htm");
	});

	it("大小写不敏感", () => {
		expect(lookupByMime("IMAGE/PNG")).toEqual(["png"]);
	});

	it("不存在的 MIME 返回空数组", () => {
		expect(lookupByMime("foo/bar")).toEqual([]);
		expect(lookupByMime("")).toEqual([]);
	});

	it("非字符串输入返回空数组", () => {
		expect(lookupByMime(123 as unknown as string)).toEqual([]);
	});
});

describe("searchMime", () => {
	it("空串返回全部", () => {
		expect(searchMime("").length).toBe(MIME_DB.length);
	});

	it("按 ext 子串匹配", () => {
		const r = searchMime("png");
		expect(r.some((e) => e.ext === "png")).toBe(true);
	});

	it("按 mime 前缀匹配 (image)", () => {
		const r = searchMime("image");
		expect(r.length).toBeGreaterThan(5);
		expect(r.every((e) => e.mime.toLowerCase().includes("image"))).toBe(true);
	});

	it("按中文 description 匹配", () => {
		const r = searchMime("视频");
		expect(r.length).toBeGreaterThan(0);
		expect(r.some((e) => e.description?.includes("视频"))).toBe(true);
	});

	it("前导点的 ext 也支持 (.png)", () => {
		const r = searchMime(".png");
		expect(r.some((e) => e.ext === "png")).toBe(true);
	});

	it("无匹配返回空数组", () => {
		const r = searchMime("zzz_no_match_xxx");
		expect(r).toEqual([]);
	});

	it("非字符串输入返回空数组", () => {
		expect(searchMime(123 as unknown as string)).toEqual([]);
	});
});
