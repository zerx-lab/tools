/**
 * slugify/lib — 字符串转 URL slug
 *
 * 设计要点:
 * - 使用 NFD 规范化 + 去重音字符, 把 "café" → "cafe"
 * - separator 默认 "-", 也支持其他单字符 (例如 "_")
 * - strict=true 时移除所有非 a-z 0-9 - _ 字符 (适合严格 URL 场景)
 * - strict=false 时保留 unicode 字母 / 数字 (适合中日韩等多语场景)
 * - lowercase 默认 true; 设为 false 可生成保留原始大小写的 slug
 *
 * 注意: 与 npm 包 `slugify` 行为基本一致, 但不依赖第三方实现,
 * 便于在 Wails Webview / 任意 ES 环境直接运行.
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** Slugify 选项 */
export interface SlugOpts {
	/** 词间分隔符, 默认 "-" */
	separator?: string;
	/** 是否转小写, 默认 true */
	lowercase?: boolean;
	/** 严格模式: 仅保留 a-z 0-9 - _, 默认 false */
	strict?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   默认值
   ═══════════════════════════════════════════════════════════════ */

const DEFAULT_SEPARATOR = "-";
const DEFAULT_LOWERCASE = true;
const DEFAULT_STRICT = false;

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字符串转换为 URL 友好的 slug
 *
 * 处理流程:
 * 1. NFD 规范化 + 去除组合字符 (重音), café → cafe
 * 2. (strict 模式) 移除所有非 a-z 0-9 - _ 的字符
 *    (非 strict 模式) 把空白与常见标点折叠为分隔符
 * 3. 折叠重复的分隔符
 * 4. 去除首尾分隔符
 * 5. (lowercase 模式) 转小写
 *
 * @example
 *   slugify("Hello, World!")              // "hello-world"
 *   slugify("café au lait")               // "cafe-au-lait"
 *   slugify("foo  bar", { separator: "_" }) // "foo_bar"
 *   slugify("a@b#c", { strict: true })    // "abc"
 */
export const slugify = (input: string, opts?: SlugOpts): string => {
	if (typeof input !== "string" || input.length === 0) return "";

	const separator = opts?.separator ?? DEFAULT_SEPARATOR;
	const lowercase = opts?.lowercase ?? DEFAULT_LOWERCASE;
	const strict = opts?.strict ?? DEFAULT_STRICT;

	// 1. NFD + 去重音
	let s = input.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

	// 2. 字符过滤
	if (strict) {
		// 严格模式: 仅保留 ASCII 字母 / 数字 / - / _, 其余一律删除
		s = s.replace(/[^A-Za-z0-9\-_\s]/g, "");
		// 空白也归并为分隔符
		s = s.replace(/\s+/g, separator);
		// 同时把已有的 - _ 统一为 separator (除非 separator 本身就是它们)
		if (separator !== "-") s = s.replace(/-+/g, separator);
		if (separator !== "_") s = s.replace(/_+/g, separator);
	} else {
		// 宽松模式: 把"非字母 / 数字"的字符 (空白 / 标点 / 符号) 折叠为分隔符
		// 用 unicode property 保留中日韩等字母
		s = s.replace(/[^\p{L}\p{N}]+/gu, separator);
	}

	// 3. 折叠重复 separator (只在 separator 非空时)
	if (separator.length > 0) {
		const escaped = separator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		s = s.replace(new RegExp(`${escaped}+`, "g"), separator);
		// 4. 去除首尾 separator
		const trimRe = new RegExp(`^${escaped}|${escaped}$`, "g");
		s = s.replace(trimRe, "");
	}

	// 5. 大小写
	if (lowercase) s = s.toLowerCase();

	return s;
};
