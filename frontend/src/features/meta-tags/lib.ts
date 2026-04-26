/**
 * meta-tags/lib.ts — HTML meta 标签生成器
 *
 * 设计要点:
 * - 输入一个结构化对象 (MetaInput), 输出多行 HTML 字符串
 * - 输出包含三块: 基础 (title / description / keywords) + Open Graph (og:*) + Twitter Card (twitter:*)
 * - 空字段 (undefined / "" / 仅空白) 不输出对应行, 避免噪声
 * - 所有属性值经 escapeAttr 转义, 防止破坏 HTML 结构
 * - 不依赖任何第三方库, 输出格式稳定可预测
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface MetaInput {
	/** 页面标题 (同时作为 og:title / twitter:title) */
	title?: string;
	/** 描述 */
	description?: string;
	/** 页面规范 URL */
	url?: string;
	/** 主图绝对 URL */
	image?: string;
	/** 站点名 */
	siteName?: string;
	/** Open Graph type, 默认 website */
	type?: string;
	/** Twitter Card 类型 */
	twitterCard?: "summary" | "summary_large_image";
	/** Twitter 站点 @handle */
	twitterSite?: string;
	/** 语言 / 地区, 例如 zh_CN */
	locale?: string;
	/** 关键字, 逗号分隔 */
	keywords?: string;
}

/* ═══════════════════════════════════════════════════════════════
   工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * HTML 属性值转义
 *
 * 仅处理双引号 / & / < / > 四个会破坏属性结构的字符, 不做完整 HTML 实体编码.
 */
const escapeAttr = (value: string): string => {
	return value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
};

/** 判断字段是否为非空字符串 (trim 后仍有内容) */
const isNonEmpty = (v: unknown): v is string => {
	return typeof v === "string" && v.trim().length > 0;
};

/** 生成 <meta name="..." content="..."> 行 */
const metaName = (name: string, content: string): string => {
	return `<meta name="${escapeAttr(name)}" content="${escapeAttr(content)}">`;
};

/** 生成 <meta property="..." content="..."> 行 (Open Graph 用 property 而非 name) */
const metaProperty = (property: string, content: string): string => {
	return `<meta property="${escapeAttr(property)}" content="${escapeAttr(
		content,
	)}">`;
};

/* ═══════════════════════════════════════════════════════════════
   主接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 根据输入生成 HTML meta 标签集合
 *
 * 输出结构:
 *   ─── 基础 ───
 *   <title>...</title>
 *   <meta name="description" ...>
 *   <meta name="keywords" ...>
 *
 *   ─── Open Graph ───
 *   <meta property="og:title" ...>
 *   <meta property="og:description" ...>
 *   <meta property="og:url" ...>
 *   <meta property="og:image" ...>
 *   <meta property="og:site_name" ...>
 *   <meta property="og:type" ...>          (默认 website)
 *   <meta property="og:locale" ...>
 *
 *   ─── Twitter Card ───
 *   <meta name="twitter:card" ...>          (默认 summary, 有图时优先 summary_large_image)
 *   <meta name="twitter:title" ...>
 *   <meta name="twitter:description" ...>
 *   <meta name="twitter:image" ...>
 *   <meta name="twitter:site" ...>
 *
 * 所有空字段不会输出对应行.
 */
export const buildMetaTags = (input: MetaInput): string => {
	if (input === null || typeof input !== "object") {
		throw new TypeError("buildMetaTags 输入必须是对象");
	}

	const {
		title,
		description,
		url,
		image,
		siteName,
		type,
		twitterCard,
		twitterSite,
		locale,
		keywords,
	} = input;

	const lines: string[] = [];

	/* ─── 基础 ─── */
	if (isNonEmpty(title)) {
		lines.push(`<title>${escapeAttr(title)}</title>`);
	}
	if (isNonEmpty(description)) {
		lines.push(metaName("description", description));
	}
	if (isNonEmpty(keywords)) {
		lines.push(metaName("keywords", keywords));
	}

	/* ─── Open Graph ─── */
	const ogLines: string[] = [];
	if (isNonEmpty(title)) {
		ogLines.push(metaProperty("og:title", title));
	}
	if (isNonEmpty(description)) {
		ogLines.push(metaProperty("og:description", description));
	}
	if (isNonEmpty(url)) {
		ogLines.push(metaProperty("og:url", url));
	}
	if (isNonEmpty(image)) {
		ogLines.push(metaProperty("og:image", image));
	}
	if (isNonEmpty(siteName)) {
		ogLines.push(metaProperty("og:site_name", siteName));
	}
	// type 默认 website, 仅在用户明确填写或其他 og 字段存在时输出
	if (isNonEmpty(type)) {
		ogLines.push(metaProperty("og:type", type));
	} else if (ogLines.length > 0) {
		ogLines.push(metaProperty("og:type", "website"));
	}
	if (isNonEmpty(locale)) {
		ogLines.push(metaProperty("og:locale", locale));
	}

	/* ─── Twitter Card ─── */
	const twLines: string[] = [];
	// 仅在至少有一个 twitter / og 相关字段时才输出 twitter:card
	const hasAnyContent =
		isNonEmpty(title) ||
		isNonEmpty(description) ||
		isNonEmpty(image) ||
		isNonEmpty(twitterSite) ||
		isNonEmpty(twitterCard);
	if (hasAnyContent) {
		const card = isNonEmpty(twitterCard)
			? twitterCard
			: isNonEmpty(image)
				? "summary_large_image"
				: "summary";
		twLines.push(metaName("twitter:card", card));
	}
	if (isNonEmpty(title)) {
		twLines.push(metaName("twitter:title", title));
	}
	if (isNonEmpty(description)) {
		twLines.push(metaName("twitter:description", description));
	}
	if (isNonEmpty(image)) {
		twLines.push(metaName("twitter:image", image));
	}
	if (isNonEmpty(twitterSite)) {
		twLines.push(metaName("twitter:site", twitterSite));
	}

	return [...lines, ...ogLines, ...twLines].join("\n");
};
