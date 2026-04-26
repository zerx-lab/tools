/**
 * ascii-art/lib — 5 行高 block 字体的 ASCII 艺术字
 *
 * 设计要点:
 * - 自实现 block 字体, 不依赖 figlet 等 npm 包
 * - 每个字符占 5 行高 × 5 列宽 (定宽), 字符间用 1 列空白分隔
 * - 覆盖 A-Z, 0-9 与常见标点 ! ? . , : - 与空格
 * - 不区分大小写, 输入会被 toUpperCase 后再查表
 * - 未在表内的字符 (例如中文 / emoji) 用空白块替代, 不抛错
 *
 * 注意: 字形使用 "#" 表示像素, 渲染时把每个字符的 5 行竖向对齐拼接;
 * 输出最终是一个 5 行的字符串, 行间用 "\n" 连接.
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 当前仅实现 block 字体, 后续若扩展可加 small / outline 等档位 */
export type AsciiFont = "block";

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/** 字形高度 — block 字体固定 5 行 */
const FONT_HEIGHT = 5;

/** 字形宽度 — 每个字符 5 列 */
const GLYPH_WIDTH = 5;

/** 字形像素字符 (深色) */
const FILL = "#";

/** 字形空白字符 (浅色) */
const EMPTY = " ";

/** 字符之间的列间距 */
const GLYPH_GAP = " ";

/* ═══════════════════════════════════════════════════════════════
   字形表
   ═══════════════════════════════════════════════════════════════ */

/**
 * 构造一个 5×5 字形
 *
 * 输入是 5 个长度为 5 的字符串, 用 "#" 表示填充, 其它字符 (通常是空格)
 * 表示留空. 这样书写更直观, 维护成本低.
 */
const glyph = (...rows: string[]): string[] => {
	if (rows.length !== FONT_HEIGHT) {
		throw new Error(`字形必须有 ${FONT_HEIGHT} 行 (实得 ${rows.length})`);
	}
	const out: string[] = [];
	for (const row of rows) {
		// 不足 5 列的右侧补空白; 超出 5 列的截断 — 保证宽度统一
		const padded = row.length >= GLYPH_WIDTH
			? row.slice(0, GLYPH_WIDTH)
			: row + EMPTY.repeat(GLYPH_WIDTH - row.length);
		// 把任意非空白字符统一替换成 FILL, 让书写时可以用 "#" 也可以用 "X"
		let normalized = "";
		for (let i = 0; i < padded.length; i++) {
			const ch = padded.charAt(i);
			normalized += ch === " " ? EMPTY : FILL;
		}
		out.push(normalized);
	}
	return out;
};

/**
 * 5×5 block 字形表
 *
 * key 一律为大写字符. 数字 / 标点也直接用字符做 key.
 */
const GLYPHS: Record<string, string[]> = {
	A: glyph(
		" ### ",
		"#   #",
		"#####",
		"#   #",
		"#   #",
	),
	B: glyph(
		"#### ",
		"#   #",
		"#### ",
		"#   #",
		"#### ",
	),
	C: glyph(
		" ####",
		"#    ",
		"#    ",
		"#    ",
		" ####",
	),
	D: glyph(
		"#### ",
		"#   #",
		"#   #",
		"#   #",
		"#### ",
	),
	E: glyph(
		"#####",
		"#    ",
		"#### ",
		"#    ",
		"#####",
	),
	F: glyph(
		"#####",
		"#    ",
		"#### ",
		"#    ",
		"#    ",
	),
	G: glyph(
		" ####",
		"#    ",
		"#  ##",
		"#   #",
		" ####",
	),
	H: glyph(
		"#   #",
		"#   #",
		"#####",
		"#   #",
		"#   #",
	),
	I: glyph(
		"#####",
		"  #  ",
		"  #  ",
		"  #  ",
		"#####",
	),
	J: glyph(
		"#####",
		"   # ",
		"   # ",
		"#  # ",
		" ##  ",
	),
	K: glyph(
		"#   #",
		"#  # ",
		"###  ",
		"#  # ",
		"#   #",
	),
	L: glyph(
		"#    ",
		"#    ",
		"#    ",
		"#    ",
		"#####",
	),
	M: glyph(
		"#   #",
		"## ##",
		"# # #",
		"#   #",
		"#   #",
	),
	N: glyph(
		"#   #",
		"##  #",
		"# # #",
		"#  ##",
		"#   #",
	),
	O: glyph(
		" ### ",
		"#   #",
		"#   #",
		"#   #",
		" ### ",
	),
	P: glyph(
		"#### ",
		"#   #",
		"#### ",
		"#    ",
		"#    ",
	),
	Q: glyph(
		" ### ",
		"#   #",
		"#   #",
		"#  # ",
		" ## #",
	),
	R: glyph(
		"#### ",
		"#   #",
		"#### ",
		"#  # ",
		"#   #",
	),
	S: glyph(
		" ####",
		"#    ",
		" ### ",
		"    #",
		"#### ",
	),
	T: glyph(
		"#####",
		"  #  ",
		"  #  ",
		"  #  ",
		"  #  ",
	),
	U: glyph(
		"#   #",
		"#   #",
		"#   #",
		"#   #",
		" ### ",
	),
	V: glyph(
		"#   #",
		"#   #",
		"#   #",
		" # # ",
		"  #  ",
	),
	W: glyph(
		"#   #",
		"#   #",
		"# # #",
		"## ##",
		"#   #",
	),
	X: glyph(
		"#   #",
		" # # ",
		"  #  ",
		" # # ",
		"#   #",
	),
	Y: glyph(
		"#   #",
		" # # ",
		"  #  ",
		"  #  ",
		"  #  ",
	),
	Z: glyph(
		"#####",
		"   # ",
		"  #  ",
		" #   ",
		"#####",
	),
	"0": glyph(
		" ### ",
		"#  ##",
		"# # #",
		"##  #",
		" ### ",
	),
	"1": glyph(
		"  #  ",
		" ##  ",
		"  #  ",
		"  #  ",
		"#####",
	),
	"2": glyph(
		" ### ",
		"#   #",
		"   # ",
		"  #  ",
		"#####",
	),
	"3": glyph(
		"#### ",
		"    #",
		" ### ",
		"    #",
		"#### ",
	),
	"4": glyph(
		"#  # ",
		"#  # ",
		"#####",
		"   # ",
		"   # ",
	),
	"5": glyph(
		"#####",
		"#    ",
		"#### ",
		"    #",
		"#### ",
	),
	"6": glyph(
		" ####",
		"#    ",
		"#### ",
		"#   #",
		" ### ",
	),
	"7": glyph(
		"#####",
		"    #",
		"   # ",
		"  #  ",
		"  #  ",
	),
	"8": glyph(
		" ### ",
		"#   #",
		" ### ",
		"#   #",
		" ### ",
	),
	"9": glyph(
		" ### ",
		"#   #",
		" ####",
		"    #",
		" ### ",
	),
	"!": glyph(
		"  #  ",
		"  #  ",
		"  #  ",
		"     ",
		"  #  ",
	),
	"?": glyph(
		" ### ",
		"#   #",
		"   # ",
		"     ",
		"  #  ",
	),
	".": glyph(
		"     ",
		"     ",
		"     ",
		"     ",
		"  #  ",
	),
	",": glyph(
		"     ",
		"     ",
		"     ",
		"  #  ",
		" #   ",
	),
	":": glyph(
		"     ",
		"  #  ",
		"     ",
		"  #  ",
		"     ",
	),
	"-": glyph(
		"     ",
		"     ",
		"#####",
		"     ",
		"     ",
	),
	" ": glyph(
		"     ",
		"     ",
		"     ",
		"     ",
		"     ",
	),
};

/** 未知字符使用的兜底字形 — 全空白块 */
const UNKNOWN_GLYPH: string[] = [
	EMPTY.repeat(GLYPH_WIDTH),
	EMPTY.repeat(GLYPH_WIDTH),
	EMPTY.repeat(GLYPH_WIDTH),
	EMPTY.repeat(GLYPH_WIDTH),
	EMPTY.repeat(GLYPH_WIDTH),
];

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字符串转换为 5 行 block ASCII 艺术字
 *
 * 行为:
 * - font 当前仅支持 "block" (默认), 传其它值也会按 block 处理
 * - 输入大小写不敏感, 内部统一 toUpperCase 后查表
 * - 未在表内的字符 (中文 / emoji 等) 用全空白块替代, 不抛错
 * - 字符之间用 1 列空白分隔, 提升可读性
 * - 输出永远是 5 行, 行间用 "\n" 连接 (空输入 → 5 行空字符串)
 *
 * @example
 *   toAsciiArt("Hi!")
 *   // 5 行 ASCII 艺术字
 */
export const toAsciiArt = (text: string, font: AsciiFont = "block"): string => {
	// font 参数仅用于将来扩展; 当前未使用, 显式 void 避免未读警告
	void font;

	if (typeof text !== "string" || text.length === 0) {
		return new Array(FONT_HEIGHT).fill("").join("\n");
	}

	// 收集每个字符对应的 5 行字形
	const charGlyphs: string[][] = [];
	for (const ch of text) {
		const upper = ch.toUpperCase();
		const g = GLYPHS[upper] ?? UNKNOWN_GLYPH;
		charGlyphs.push(g);
	}

	// 横向拼接: 第 i 行 = 各字符的第 i 行用 GLYPH_GAP 连接
	const outRows: string[] = [];
	for (let row = 0; row < FONT_HEIGHT; row++) {
		const segments = charGlyphs.map((g) => g[row]);
		outRows.push(segments.join(GLYPH_GAP));
	}

	return outRows.join("\n");
};
