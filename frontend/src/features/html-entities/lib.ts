/**
 * html-entities/lib.ts — HTML 实体编/解码核心逻辑
 *
 * 设计要点:
 * - 编码: 把 5 个 HTML 关键字符 (`< > & " '`) 转为命名实体, 其它字符原样保留
 *   命名实体优先级 (与 W3C / MDN 规范一致):
 *     `&` → &amp;   `<` → &lt;    `>` → &gt;
 *     `"` → &quot;  `'` → &#39;   (注意 &apos; 在 HTML4 中并不存在, 这里使用 &#39;)
 * - 解码: 三类实体均支持
 *   1. 命名实体 (amp / lt / gt / quot / apos / nbsp / copy / reg / trade /
 *      hellip / mdash / ndash / lsquo / rsquo / ldquo / rdquo)
 *   2. 十进制数字实体 `&#NN;`
 *   3. 十六进制数字实体 `&#xNN;` (大小写不敏感)
 * - 解码遇到非法 / 未知实体时, 不抛错, 保持原样输出 (符合浏览器宽松行为).
 *   只有真正抛错的情况是输入不是字符串.
 */

/* ═══════════════════════════════════════════════════════════════
   编码
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字符串中 HTML 不安全字符编码为实体
 *
 * 注意: `&` 必须最先替换, 否则会和后续替换出来的 `&xxx;` 冲突.
 *
 * @example
 *   encodeHtml(`<a href="x">&</a>`)
 *   // → "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;"
 */
export const encodeHtml = (text: string): string => {
	if (typeof text !== "string") {
		throw new TypeError("encodeHtml 输入必须是字符串");
	}
	if (text.length === 0) return "";
	return text
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
};

/* ═══════════════════════════════════════════════════════════════
   解码
   ═══════════════════════════════════════════════════════════════ */

/**
 * 命名实体到字符的映射表
 *
 * 仅覆盖最常用的一组 (与题面 spec 一致), 其它命名实体视为未知,
 * 解码时保持原样, 不抛错 (浏览器同样宽松).
 */
const NAMED_ENTITIES: Readonly<Record<string, string>> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: "\u00a0",
	copy: "\u00a9",
	reg: "\u00ae",
	trade: "\u2122",
	hellip: "\u2026",
	mdash: "\u2014",
	ndash: "\u2013",
	lsquo: "\u2018",
	rsquo: "\u2019",
	ldquo: "\u201c",
	rdquo: "\u201d",
};

/**
 * 解码 HTML 实体
 *
 * 支持:
 * - 命名实体 (见 NAMED_ENTITIES)
 * - 十进制数字实体 `&#NN;`
 * - 十六进制数字实体 `&#xNN;` (大小写不敏感)
 *
 * 行为:
 * - 未知命名实体 / 非法码点 → 保持原样
 * - 不抛错 (除非输入非字符串)
 *
 * @example
 *   decodeHtml("&lt;a&gt;&amp;&#39;&#x4e2d;&copy;")
 *   // → "<a>&'中©"
 */
export const decodeHtml = (text: string): string => {
	if (typeof text !== "string") {
		throw new TypeError("decodeHtml 输入必须是字符串");
	}
	if (text.length === 0) return "";

	// 单个正则同时匹配三类实体, 用 group 区分
	// group 1: 十六进制实体的数值部分 (不含 `&#x` 与 `;`)
	// group 2: 十进制实体的数值部分 (不含 `&#` 与 `;`)
	// group 3: 命名实体的名字 (不含 `&` 与 `;`)
	return text.replace(
		/&(?:#[xX]([0-9a-fA-F]+)|#([0-9]+)|([a-zA-Z][a-zA-Z0-9]{1,31}));/g,
		(match, hex: string | undefined, dec: string | undefined, name: string | undefined): string => {
			if (hex !== undefined) {
				const code = parseInt(hex, 16);
				return codePointToChar(code) ?? match;
			}
			if (dec !== undefined) {
				const code = parseInt(dec, 10);
				return codePointToChar(code) ?? match;
			}
			if (name !== undefined) {
				const ch = NAMED_ENTITIES[name];
				return ch !== undefined ? ch : match;
			}
			return match;
		},
	);
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把 Unicode 码点安全地转换为字符
 *
 * - 非法 / 越界 (NaN / 负数 / > 0x10FFFF) 返回 null
 * - 代理区 (0xD800-0xDFFF) 视为非法, 返回 null
 *   (这些码点在合法 UTF-16 字符串中不能单独出现)
 *
 * 调用方拿到 null 时应保持原样输出, 不抛错.
 */
const codePointToChar = (code: number): string | null => {
	if (!Number.isFinite(code) || Number.isNaN(code)) return null;
	if (code < 0 || code > 0x10ffff) return null;
	if (code >= 0xd800 && code <= 0xdfff) return null;
	try {
		return String.fromCodePoint(code);
	} catch {
		return null;
	}
};
