/**
 * meta-tags/lib.test.ts — Meta 标签生成测试
 *
 * 覆盖:
 * - 基础字段输出 (title / description / keywords)
 * - Open Graph 系列输出
 * - Twitter Card 默认值与显式值
 * - 空字段不输出对应行
 * - HTML 属性值转义
 * - 异常输入
 */

import { describe, it, expect } from "vitest";
import { buildMetaTags } from "./lib";

describe("buildMetaTags — 基础", () => {
	it("空输入 → 空字符串", () => {
		expect(buildMetaTags({})).toBe("");
	});

	it("仅 title → <title> + og:title + og:type + twitter:card + twitter:title", () => {
		const out = buildMetaTags({ title: "ztool" });
		expect(out).toContain("<title>ztool</title>");
		expect(out).toContain('<meta property="og:title" content="ztool">');
		expect(out).toContain('<meta property="og:type" content="website">');
		expect(out).toContain('<meta name="twitter:card" content="summary">');
		expect(out).toContain('<meta name="twitter:title" content="ztool">');
	});

	it("description 输出 meta + og + twitter 三处", () => {
		const out = buildMetaTags({ description: "一个工具集合" });
		expect(out).toContain('<meta name="description" content="一个工具集合">');
		expect(out).toContain(
			'<meta property="og:description" content="一个工具集合">',
		);
		expect(out).toContain(
			'<meta name="twitter:description" content="一个工具集合">',
		);
	});

	it("keywords 仅出现在基础 meta 段", () => {
		const out = buildMetaTags({ keywords: "json,csv,yaml" });
		expect(out).toContain('<meta name="keywords" content="json,csv,yaml">');
		expect(out).not.toContain("og:keywords");
		expect(out).not.toContain("twitter:keywords");
	});
});

describe("buildMetaTags — Open Graph", () => {
	it("url / image / siteName 输出对应 og:* 行", () => {
		const out = buildMetaTags({
			title: "ztool",
			url: "https://example.com/x",
			image: "https://example.com/x.png",
			siteName: "ztool 站点",
		});
		expect(out).toContain('<meta property="og:url" content="https://example.com/x">');
		expect(out).toContain(
			'<meta property="og:image" content="https://example.com/x.png">',
		);
		expect(out).toContain(
			'<meta property="og:site_name" content="ztool 站点">',
		);
	});

	it("自定义 type 覆盖默认 website", () => {
		const out = buildMetaTags({ title: "ztool", type: "article" });
		expect(out).toContain('<meta property="og:type" content="article">');
		expect(out).not.toContain('content="website"');
	});

	it("locale 输出 og:locale", () => {
		const out = buildMetaTags({ title: "ztool", locale: "zh_CN" });
		expect(out).toContain('<meta property="og:locale" content="zh_CN">');
	});
});

describe("buildMetaTags — Twitter Card", () => {
	it("无 image → 默认 summary", () => {
		const out = buildMetaTags({ title: "ztool" });
		expect(out).toContain('<meta name="twitter:card" content="summary">');
	});

	it("有 image → 默认 summary_large_image", () => {
		const out = buildMetaTags({
			title: "ztool",
			image: "https://example.com/x.png",
		});
		expect(out).toContain(
			'<meta name="twitter:card" content="summary_large_image">',
		);
	});

	it("显式 twitterCard 覆盖自动判断", () => {
		const out = buildMetaTags({
			title: "ztool",
			image: "https://example.com/x.png",
			twitterCard: "summary",
		});
		expect(out).toContain('<meta name="twitter:card" content="summary">');
	});

	it("twitterSite 输出 twitter:site", () => {
		const out = buildMetaTags({
			title: "ztool",
			twitterSite: "@ztool",
		});
		expect(out).toContain('<meta name="twitter:site" content="@ztool">');
	});

	it("twitter:image 输出 (与 og:image 相同 URL)", () => {
		const out = buildMetaTags({
			title: "ztool",
			image: "https://example.com/x.png",
		});
		expect(out).toContain(
			'<meta name="twitter:image" content="https://example.com/x.png">',
		);
	});
});

describe("buildMetaTags — 空字段处理", () => {
	it("空字符串字段不输出", () => {
		const out = buildMetaTags({
			title: "",
			description: "",
			url: "",
			image: "",
		});
		expect(out).toBe("");
	});

	it("仅含空白的字段视为空, 不输出", () => {
		const out = buildMetaTags({ title: "   ", description: "\n\t" });
		expect(out).toBe("");
	});

	it("undefined 字段不输出", () => {
		const out = buildMetaTags({
			title: "ztool",
			description: undefined,
			image: undefined,
		});
		expect(out).not.toContain("description");
		expect(out).not.toContain("image");
		expect(out).toContain("<title>ztool</title>");
	});
});

describe("buildMetaTags — 转义", () => {
	it("双引号被转义为 &quot;", () => {
		const out = buildMetaTags({ title: 'a "quoted" title' });
		expect(out).toContain("&quot;quoted&quot;");
		expect(out).not.toContain('"quoted"');
	});

	it("尖括号被转义", () => {
		const out = buildMetaTags({ description: "<script>" });
		expect(out).toContain("&lt;script&gt;");
		expect(out).not.toContain("<script>");
	});

	it("& 被转义", () => {
		const out = buildMetaTags({ title: "A & B" });
		expect(out).toContain("A &amp; B");
	});
});

describe("buildMetaTags — 异常", () => {
	it("非对象输入抛 TypeError", () => {
		expect(() => buildMetaTags(null as unknown as Record<string, never>)).toThrow(
			TypeError,
		);
		expect(() =>
			buildMetaTags("xxx" as unknown as Record<string, never>),
		).toThrow(TypeError);
	});
});
