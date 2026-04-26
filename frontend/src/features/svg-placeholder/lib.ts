/**
 * svg-placeholder/lib — SVG 占位图生成
 *
 * 设计要点:
 * - 纯字符串拼接, 不依赖任何 SVG 库, 输出体积最小
 * - 默认配色 (深灰底 + 浅灰字) 与设计稿的暗色风格一致
 * - 字号默认 = height/4, 与常见占位图 (placehold.it / placeholder.com) 风格相近
 * - svgToDataUrl 使用 js-base64 的 toBase64, 同时兼容浏览器与 jsdom 环境
 *
 * 注意: 用户传入的 text 会做最小化的 XML 实体转义 (& < > " '),
 * 防止 SSID / URL 等含特殊字符的输入破坏 SVG 结构.
 */

import { Base64 } from "js-base64";

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** SVG 占位图选项 */
export interface SvgOpts {
	/** 宽度 (像素) — 必填 */
	width: number;
	/** 高度 (像素) — 必填 */
	height: number;
	/** 中央显示文本, 默认 "WIDTHxHEIGHT" */
	text?: string;
	/** 背景色, 默认 "#1f2937" */
	bg?: string;
	/** 前景 (文字) 颜色, 默认 "#94a3b8" */
	fg?: string;
	/** 字号, 默认 height/4 (向下取整) */
	fontSize?: number;
	/** 字体族, 默认 "sans-serif" */
	fontFamily?: string;
}

/* ═══════════════════════════════════════════════════════════════
   默认值
   ═══════════════════════════════════════════════════════════════ */

const DEFAULT_BG = "#1f2937";
const DEFAULT_FG = "#94a3b8";
const DEFAULT_FAMILY = "sans-serif";

/* ═══════════════════════════════════════════════════════════════
   XML 实体转义
   ═══════════════════════════════════════════════════════════════ */

/**
 * 最小化的 XML 实体转义
 *
 * 处理 SVG 中可能造成解析错误的 5 个字符.
 */
const escapeXml = (s: string): string => {
	let out = "";
	for (let i = 0; i < s.length; i++) {
		const ch = s.charAt(i);
		switch (ch) {
			case "&":
				out += "&amp;";
				break;
			case "<":
				out += "&lt;";
				break;
			case ">":
				out += "&gt;";
				break;
			case '"':
				out += "&quot;";
				break;
			case "'":
				out += "&apos;";
				break;
			default:
				out += ch;
		}
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   生成 SVG 源码
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成 SVG 占位图字符串
 *
 * @example
 *   generateSvgPlaceholder({ width: 320, height: 200 })
 *   // <svg ...>...<text>320x200</text></svg>
 */
export const generateSvgPlaceholder = (opts: SvgOpts): string => {
	if (!Number.isFinite(opts?.width) || opts.width <= 0) {
		throw new Error("width 必须是正数");
	}
	if (!Number.isFinite(opts?.height) || opts.height <= 0) {
		throw new Error("height 必须是正数");
	}
	const w = Math.floor(opts.width);
	const h = Math.floor(opts.height);
	const text = opts.text ?? `${w}x${h}`;
	const bg = opts.bg ?? DEFAULT_BG;
	const fg = opts.fg ?? DEFAULT_FG;
	const fontSize = opts.fontSize ?? Math.floor(h / 4);
	const fontFamily = opts.fontFamily ?? DEFAULT_FAMILY;

	const safeText = escapeXml(text);
	const safeFamily = escapeXml(fontFamily);

	return (
		`<svg xmlns="http://www.w3.org/2000/svg" ` +
		`width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
		`<rect width="${w}" height="${h}" fill="${escapeXml(bg)}"/>` +
		`<text x="50%" y="50%" ` +
		`fill="${escapeXml(fg)}" ` +
		`font-family="${safeFamily}" ` +
		`font-size="${fontSize}" ` +
		`text-anchor="middle" dominant-baseline="middle">` +
		`${safeText}` +
		`</text>` +
		`</svg>`
	);
};

/* ═══════════════════════════════════════════════════════════════
   SVG → dataURL
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把 SVG 源码编码为 data URL
 *
 * 选用 base64 而非 URL 编码: base64 更短, 且对所有字节 (含 unicode)
 * 都安全.
 *
 * @example
 *   const url = svgToDataUrl(generateSvgPlaceholder({ width: 100, height: 100 }))
 *   // <img src={url} />
 */
export const svgToDataUrl = (svg: string): string => {
	if (typeof svg !== "string") {
		throw new Error("svg 必须是字符串");
	}
	const b64 = Base64.toBase64(svg);
	return `data:image/svg+xml;base64,${b64}`;
};
