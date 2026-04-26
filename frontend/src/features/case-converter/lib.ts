/**
 * case-converter/lib — 多种命名风格互转
 *
 * 设计要点:
 * - splitWords 是核心: 智能拆词支持以下场景
 *   1) 显式分隔符 (空白 / _ - . / \) 切割
 *   2) 驼峰段切割 (HelloWorld → Hello World)
 *   3) 全大写缩写 + PascalCase 边界 (XMLParser → XML Parser)
 *   4) 字母 ↔ 数字 边界 (foo2bar → foo 2 bar)
 * - convertCase 在 splitWords 基础上做拼接 + 大小写规则,
 *   保证不同 style 之间幂等可逆 (空白除外)
 *
 * 注意: title / sentence 仅修改大小写, 不做语法校正; 用户输入
 * 含中英文混写时会自动按 ASCII 大小写规则处理, 中文不受影响.
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 支持的命名风格 */
export type CaseStyle =
	| "camel"
	| "pascal"
	| "snake"
	| "constant"
	| "kebab"
	| "train"
	| "dot"
	| "path"
	| "title"
	| "sentence"
	| "lower"
	| "upper";

/* ═══════════════════════════════════════════════════════════════
   智能拆词
   ═══════════════════════════════════════════════════════════════ */

/** 显式分隔符: 空白 / _ - . / \ */
const SPLIT_RE = /[\s_\-./\\]+/;

/**
 * 在驼峰段内进一步拆分
 *
 * 规则:
 * 1. 小写 / 数字 后接大写 → 在大写前切 (helloWorld → hello | World)
 * 2. 多个连续大写后接一个 大写+小写 → 把最后一个大写归到下一段
 *    (XMLParser → XML | Parser)
 * 3. 字母 ↔ 数字 边界也切 (foo2bar → foo | 2 | bar)
 */
const splitCamelChunk = (chunk: string): string[] => {
	if (chunk.length <= 1) return chunk ? [chunk] : [];
	// 第 1 步: 在所有"小写/数字 → 大写"边界插入空格
	let s = chunk.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
	// 第 2 步: 在 "大写大写 → 大写小写" 边界插入空格
	s = s.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
	// 第 3 步: 字母 ↔ 数字 边界
	s = s.replace(/([A-Za-z])([0-9])/g, "$1 $2");
	s = s.replace(/([0-9])([A-Za-z])/g, "$1 $2");
	return s.split(/\s+/).filter(Boolean);
};

/**
 * 智能拆词 — 把任意命名风格的字符串拆成"词"数组
 *
 * @example
 *   splitWords("helloWorld")    // ["hello", "World"]
 *   splitWords("XMLParser")     // ["XML", "Parser"]
 *   splitWords("foo_bar-baz")   // ["foo", "bar", "baz"]
 *   splitWords("v1.2.3")        // ["v", "1", "2", "3"]
 */
export const splitWords = (input: string): string[] => {
	if (typeof input !== "string" || input.length === 0) return [];
	const coarse = input.split(SPLIT_RE).filter(Boolean);
	const out: string[] = [];
	for (const chunk of coarse) {
		out.push(...splitCamelChunk(chunk));
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   小工具: 单词大小写
   ═══════════════════════════════════════════════════════════════ */

/** 全部小写 */
const lower = (w: string): string => w.toLowerCase();
/** 全部大写 */
const upper = (w: string): string => w.toUpperCase();
/** 首字母大写, 其余小写 */
const capitalize = (w: string): string => {
	if (w.length === 0) return "";
	return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
};

/* ═══════════════════════════════════════════════════════════════
   主入口: convertCase
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字符串转换为指定命名风格
 *
 * 风格说明:
 * - camel       helloWorld
 * - pascal      HelloWorld
 * - snake       hello_world
 * - constant    HELLO_WORLD
 * - kebab       hello-world
 * - train       Hello-World
 * - dot         hello.world
 * - path        hello/world
 * - title       Hello World
 * - sentence    Hello world (仅首词大写)
 * - lower       hello world (保留原空白结构, 仅大小写转换)
 * - upper       HELLO WORLD (同上)
 *
 * lower / upper 比较特殊: 不重组分词, 仅做整体大小写翻转,
 * 这样多行 / 标点丰富的输入也能可预期地保留原貌.
 */
export const convertCase = (input: string, style: CaseStyle): string => {
	if (typeof input !== "string") return "";

	// lower / upper 不分词, 直接 toLower/Upper, 保留原有空白与符号
	if (style === "lower") return input.toLowerCase();
	if (style === "upper") return input.toUpperCase();

	const words = splitWords(input);
	if (words.length === 0) return "";

	switch (style) {
		case "camel":
			return words
				.map((w, i) => (i === 0 ? lower(w) : capitalize(w)))
				.join("");
		case "pascal":
			return words.map(capitalize).join("");
		case "snake":
			return words.map(lower).join("_");
		case "constant":
			return words.map(upper).join("_");
		case "kebab":
			return words.map(lower).join("-");
		case "train":
			return words.map(capitalize).join("-");
		case "dot":
			return words.map(lower).join(".");
		case "path":
			return words.map(lower).join("/");
		case "title":
			return words.map(capitalize).join(" ");
		case "sentence":
			return words
				.map((w, i) => (i === 0 ? capitalize(w) : lower(w)))
				.join(" ");
		default: {
			// 类型上不可达, 运行时若被强转则给清晰报错
			const _exhaustive: never = style;
			throw new Error(`不支持的命名风格: ${String(_exhaustive)}`);
		}
	}
};
