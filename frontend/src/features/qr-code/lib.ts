/**
 * qr-code/lib — QR 码生成工具
 *
 * 设计要点:
 * - 直接复用 npm 包 `qrcode`, 同时暴露 PNG dataURL 与 SVG 字符串两种输出
 * - 默认参数 (level=M, size=256, margin=2, 黑底白字) 适合大多数日常场景
 * - 颜色统一接受 #RRGGBB 形式, qrcode 库内部会自动补 alpha
 *
 * 注意: qrcode 的 toDataURL 在浏览器环境优先使用 Canvas, jsdom 测试
 * 环境下也能正确输出 base64 PNG (库内部会回退到纯 JS 实现).
 */

import QRCode from "qrcode";

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 纠错级别 — L (~7%) / M (~15%) / Q (~25%) / H (~30%) */
export type QrLevel = "L" | "M" | "Q" | "H";

/** QR 渲染选项 */
export interface QrOpts {
	/** 纠错级别, 默认 "M" */
	level?: QrLevel;
	/** 输出图像宽度 (像素), 默认 256 */
	size?: number;
	/** 外边距 (模块数), 默认 2 */
	margin?: number;
	/** 前景色 (深色模块), 默认 "#000000" */
	foreground?: string;
	/** 背景色 (浅色模块), 默认 "#ffffff" */
	background?: string;
}

/* ═══════════════════════════════════════════════════════════════
   默认值
   ═══════════════════════════════════════════════════════════════ */

const DEFAULTS: Required<QrOpts> = {
	level: "M",
	size: 256,
	margin: 2,
	foreground: "#000000",
	background: "#ffffff",
};

/**
 * 合并用户选项与默认值
 *
 * 单独抽出来避免在两个公开函数中重复同样的解构.
 */
const mergeOpts = (opts?: QrOpts): Required<QrOpts> => ({
	level: opts?.level ?? DEFAULTS.level,
	size: opts?.size ?? DEFAULTS.size,
	margin: opts?.margin ?? DEFAULTS.margin,
	foreground: opts?.foreground ?? DEFAULTS.foreground,
	background: opts?.background ?? DEFAULTS.background,
});

/* ═══════════════════════════════════════════════════════════════
   生成 PNG dataURL
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成 QR 码的 PNG dataURL
 *
 * @param text 待编码内容 (空字符串会抛错, qrcode 库限制)
 * @returns "data:image/png;base64,..." 字符串
 *
 * @example
 *   const url = await generateQrDataUrl("https://example.com")
 *   // <img src={url} />
 */
export const generateQrDataUrl = async (
	text: string,
	opts?: QrOpts,
): Promise<string> => {
	if (typeof text !== "string" || text.length === 0) {
		throw new Error("待编码文本不能为空");
	}
	const o = mergeOpts(opts);
	return await QRCode.toDataURL(text, {
		errorCorrectionLevel: o.level,
		width: o.size,
		margin: o.margin,
		color: {
			dark: o.foreground,
			light: o.background,
		},
	});
};

/* ═══════════════════════════════════════════════════════════════
   生成 SVG 字符串
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成 QR 码的 SVG 源码
 *
 * @returns 完整的 `<svg>...</svg>` 字符串, 可直接插入 HTML 或保存为 .svg 文件
 *
 * @example
 *   const svg = await generateQrSvg("hello")
 *   // <div dangerouslySetInnerHTML={{ __html: svg }} />
 */
export const generateQrSvg = async (
	text: string,
	opts?: QrOpts,
): Promise<string> => {
	if (typeof text !== "string" || text.length === 0) {
		throw new Error("待编码文本不能为空");
	}
	const o = mergeOpts(opts);
	return await QRCode.toString(text, {
		type: "svg",
		errorCorrectionLevel: o.level,
		width: o.size,
		margin: o.margin,
		color: {
			dark: o.foreground,
			light: o.background,
		},
	});
};
