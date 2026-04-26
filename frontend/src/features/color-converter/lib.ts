/**
 * color-converter/lib.ts — 颜色多格式互转
 *
 * 设计要点:
 * - parseColor: 自动识别输入格式 (hex / rgb / rgba / hsl / hsv / 命名色),
 *   返回 4 种规范化表达 (rgb / hex / hsl / hsv)
 * - 内部以 RGB (0-255 整数) 为枢纽; HSL/HSV 转换用经典公式
 * - HSL/HSV: h ∈ [0, 360) 整数; s/l/v ∈ [0, 100] 整数百分比
 * - hex: 小写 6 位 (无 alpha) "#rrggbb"
 * - rgb 输入支持 0-255 整数 / 浮点 / 百分比 ("100%")
 * - 命名色至少 12 种 (red/green/blue/yellow/orange/purple/pink/black/white/gray/cyan/magenta)
 *   + 一些常见同义词 (grey)
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface ColorRgb {
	r: number;
	g: number;
	b: number;
}

export interface ColorHsl {
	h: number;
	s: number;
	l: number;
}

export interface ColorHsv {
	h: number;
	s: number;
	v: number;
}

/* ═══════════════════════════════════════════════════════════════
   命名色表
   ═══════════════════════════════════════════════════════════════ */

const NAMED_COLORS: Readonly<Record<string, string>> = {
	red: "#ff0000",
	green: "#008000",
	blue: "#0000ff",
	yellow: "#ffff00",
	orange: "#ffa500",
	purple: "#800080",
	pink: "#ffc0cb",
	black: "#000000",
	white: "#ffffff",
	gray: "#808080",
	grey: "#808080",
	cyan: "#00ffff",
	magenta: "#ff00ff",
	lime: "#00ff00",
	silver: "#c0c0c0",
	maroon: "#800000",
	olive: "#808000",
	navy: "#000080",
	teal: "#008080",
	brown: "#a52a2a",
};

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析任意支持的输入格式, 返回 4 种规范化表达
 *
 * 失败抛错.
 */
export const parseColor = (
	input: string,
): { rgb: ColorRgb; hex: string; hsl: ColorHsl; hsv: ColorHsv } => {
	if (typeof input !== "string") {
		throw new TypeError("parseColor 输入必须是字符串");
	}
	const raw = input.trim();
	if (raw.length === 0) {
		throw new Error("颜色输入不能为空");
	}
	const rgb = detectAndParseRgb(raw);
	return {
		rgb,
		hex: rgbToHex(rgb),
		hsl: rgbToHsl(rgb),
		hsv: rgbToHsv(rgb),
	};
};

/* ═══════════════════════════════════════════════════════════════
   输入识别
   ═══════════════════════════════════════════════════════════════ */

const detectAndParseRgb = (raw: string): ColorRgb => {
	const lower = raw.toLowerCase();

	// 1) 命名色
	if (lower in NAMED_COLORS) {
		return hexToRgb(NAMED_COLORS[lower]);
	}

	// 2) hex
	if (raw.startsWith("#") || /^[0-9a-f]{3,8}$/i.test(raw)) {
		return hexToRgb(raw);
	}

	// 3) 函数式 rgb(...) / rgba(...)
	const rgbMatch = /^rgba?\s*\(([^)]+)\)$/i.exec(raw);
	if (rgbMatch) {
		const parts = rgbMatch[1].split(/[,/\s]+/).filter((s) => s.length > 0);
		if (parts.length < 3) {
			throw new Error(`rgb() 至少需要 3 个分量: "${raw}"`);
		}
		return {
			r: parseRgbComponent(parts[0]),
			g: parseRgbComponent(parts[1]),
			b: parseRgbComponent(parts[2]),
		};
	}

	// 4) 函数式 hsl(...) / hsla(...)
	const hslMatch = /^hsla?\s*\(([^)]+)\)$/i.exec(raw);
	if (hslMatch) {
		const parts = hslMatch[1].split(/[,/\s]+/).filter((s) => s.length > 0);
		if (parts.length < 3) {
			throw new Error(`hsl() 至少需要 3 个分量: "${raw}"`);
		}
		const h = parseHueComponent(parts[0]);
		const s = parsePercentComponent(parts[1]);
		const l = parsePercentComponent(parts[2]);
		return hslToRgb({ h, s, l });
	}

	// 5) 函数式 hsv(...)
	const hsvMatch = /^hsva?\s*\(([^)]+)\)$/i.exec(raw);
	if (hsvMatch) {
		const parts = hsvMatch[1].split(/[,/\s]+/).filter((s) => s.length > 0);
		if (parts.length < 3) {
			throw new Error(`hsv() 至少需要 3 个分量: "${raw}"`);
		}
		const h = parseHueComponent(parts[0]);
		const s = parsePercentComponent(parts[1]);
		const v = parsePercentComponent(parts[2]);
		return hsvToRgb({ h, s, v });
	}

	throw new Error(`无法识别的颜色格式: "${raw}"`);
};

/**
 * 解析单个 RGB 分量 (0-255 / 0-255 浮点 / "N%")
 */
const parseRgbComponent = (s: string): number => {
	const trimmed = s.trim();
	if (trimmed.endsWith("%")) {
		const v = Number(trimmed.slice(0, -1));
		if (!Number.isFinite(v)) {
			throw new Error(`非法 RGB 百分比分量: "${s}"`);
		}
		return clampInt(Math.round((v / 100) * 255), 0, 255);
	}
	const v = Number(trimmed);
	if (!Number.isFinite(v)) {
		throw new Error(`非法 RGB 分量: "${s}"`);
	}
	return clampInt(Math.round(v), 0, 255);
};

/**
 * 解析色相分量 (0-360 / "Ndeg" / "Nturn" / "Nrad" 简化只支持纯数字与 deg)
 */
const parseHueComponent = (s: string): number => {
	const trimmed = s.trim().toLowerCase();
	const cleaned = trimmed.endsWith("deg") ? trimmed.slice(0, -3) : trimmed;
	const v = Number(cleaned);
	if (!Number.isFinite(v)) {
		throw new Error(`非法色相: "${s}"`);
	}
	// 归一化到 [0, 360)
	let h = v % 360;
	if (h < 0) h += 360;
	return Math.round(h);
};

/**
 * 解析百分比分量 (0-100 / "N%")
 */
const parsePercentComponent = (s: string): number => {
	const trimmed = s.trim();
	const cleaned = trimmed.endsWith("%") ? trimmed.slice(0, -1) : trimmed;
	const v = Number(cleaned);
	if (!Number.isFinite(v)) {
		throw new Error(`非法百分比分量: "${s}"`);
	}
	return clampInt(Math.round(v), 0, 100);
};

/* ═══════════════════════════════════════════════════════════════
   HEX ↔ RGB
   ═══════════════════════════════════════════════════════════════ */

/**
 * hex 字符串 → RGB
 *
 * 支持:
 * - "#rgb"   → 扩展为 "#rrggbb"
 * - "#rrggbb"
 * - "#rrggbbaa" → 忽略 alpha
 * - 不带 # 前缀的等价形式
 */
export const hexToRgb = (hex: string): ColorRgb => {
	if (typeof hex !== "string") {
		throw new TypeError("hexToRgb 输入必须是字符串");
	}
	let s = hex.trim().toLowerCase();
	if (s.startsWith("#")) s = s.slice(1);
	if (s.length === 3) {
		s = s
			.split("")
			.map((c) => c + c)
			.join("");
	} else if (s.length === 8) {
		// 8 位含 alpha, 这里忽略 alpha
		s = s.slice(0, 6);
	}
	if (!/^[0-9a-f]{6}$/.test(s)) {
		throw new Error(`非法 hex 颜色: "${hex}"`);
	}
	return {
		r: Number.parseInt(s.slice(0, 2), 16),
		g: Number.parseInt(s.slice(2, 4), 16),
		b: Number.parseInt(s.slice(4, 6), 16),
	};
};

/**
 * RGB → 6 位小写 hex 字符串 (含 # 前缀)
 */
export const rgbToHex = (rgb: ColorRgb): string => {
	const r = clampInt(Math.round(rgb.r), 0, 255);
	const g = clampInt(Math.round(rgb.g), 0, 255);
	const b = clampInt(Math.round(rgb.b), 0, 255);
	const h = (n: number) => n.toString(16).padStart(2, "0");
	return `#${h(r)}${h(g)}${h(b)}`;
};

/* ═══════════════════════════════════════════════════════════════
   RGB ↔ HSL
   ═══════════════════════════════════════════════════════════════ */

/**
 * RGB → HSL
 *
 * 经典公式 (Wikipedia HSL_and_HSV):
 *   max = max(r,g,b) / 255, min = min(r,g,b) / 255
 *   l = (max + min) / 2
 *   if max == min: h = s = 0
 *   else:
 *     d = max - min
 *     s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
 *     h: 取最大者所在分支
 */
export const rgbToHsl = (rgb: ColorRgb): ColorHsl => {
	const r = clampInt(Math.round(rgb.r), 0, 255) / 255;
	const g = clampInt(Math.round(rgb.g), 0, 255) / 255;
	const b = clampInt(Math.round(rgb.b), 0, 255) / 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const l = (max + min) / 2;
	let h = 0;
	let s = 0;
	if (max !== min) {
		const d = max - min;
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		switch (max) {
			case r:
				h = (g - b) / d + (g < b ? 6 : 0);
				break;
			case g:
				h = (b - r) / d + 2;
				break;
			case b:
				h = (r - g) / d + 4;
				break;
		}
		h *= 60;
	}
	return {
		h: Math.round(h),
		s: Math.round(s * 100),
		l: Math.round(l * 100),
	};
};

/**
 * HSL → RGB
 *
 * 经典公式: 见 Wikipedia HSL_and_HSV
 */
export const hslToRgb = (hsl: ColorHsl): ColorRgb => {
	const h = ((hsl.h % 360) + 360) % 360 / 360;
	const s = clampInt(Math.round(hsl.s), 0, 100) / 100;
	const l = clampInt(Math.round(hsl.l), 0, 100) / 100;
	if (s === 0) {
		const v = Math.round(l * 255);
		return { r: v, g: v, b: v };
	}
	const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
	const p = 2 * l - q;
	return {
		r: Math.round(hueToRgb(p, q, h + 1 / 3) * 255),
		g: Math.round(hueToRgb(p, q, h) * 255),
		b: Math.round(hueToRgb(p, q, h - 1 / 3) * 255),
	};
};

const hueToRgb = (p: number, q: number, t: number): number => {
	let tt = t;
	if (tt < 0) tt += 1;
	if (tt > 1) tt -= 1;
	if (tt < 1 / 6) return p + (q - p) * 6 * tt;
	if (tt < 1 / 2) return q;
	if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
	return p;
};

/* ═══════════════════════════════════════════════════════════════
   RGB ↔ HSV
   ═══════════════════════════════════════════════════════════════ */

/**
 * RGB → HSV
 */
export const rgbToHsv = (rgb: ColorRgb): ColorHsv => {
	const r = clampInt(Math.round(rgb.r), 0, 255) / 255;
	const g = clampInt(Math.round(rgb.g), 0, 255) / 255;
	const b = clampInt(Math.round(rgb.b), 0, 255) / 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const v = max;
	const d = max - min;
	const s = max === 0 ? 0 : d / max;
	let h = 0;
	if (max !== min) {
		switch (max) {
			case r:
				h = (g - b) / d + (g < b ? 6 : 0);
				break;
			case g:
				h = (b - r) / d + 2;
				break;
			case b:
				h = (r - g) / d + 4;
				break;
		}
		h *= 60;
	}
	return {
		h: Math.round(h),
		s: Math.round(s * 100),
		v: Math.round(v * 100),
	};
};

/**
 * HSV → RGB
 */
export const hsvToRgb = (hsv: ColorHsv): ColorRgb => {
	const h = (((hsv.h % 360) + 360) % 360) / 60;
	const s = clampInt(Math.round(hsv.s), 0, 100) / 100;
	const v = clampInt(Math.round(hsv.v), 0, 100) / 100;
	const c = v * s;
	const x = c * (1 - Math.abs((h % 2) - 1));
	const m = v - c;
	let rp = 0;
	let gp = 0;
	let bp = 0;
	if (h < 1) {
		rp = c;
		gp = x;
	} else if (h < 2) {
		rp = x;
		gp = c;
	} else if (h < 3) {
		gp = c;
		bp = x;
	} else if (h < 4) {
		gp = x;
		bp = c;
	} else if (h < 5) {
		rp = x;
		bp = c;
	} else {
		rp = c;
		bp = x;
	}
	return {
		r: Math.round((rp + m) * 255),
		g: Math.round((gp + m) * 255),
		b: Math.round((bp + m) * 255),
	};
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把数值 clamp 到 [min, max] 并返回整数
 */
const clampInt = (n: number, min: number, max: number): number => {
	if (!Number.isFinite(n)) return min;
	if (n < min) return min;
	if (n > max) return max;
	return n;
};
