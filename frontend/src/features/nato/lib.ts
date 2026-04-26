/**
 * nato/lib — NATO 音标字母表 (拼读)
 *
 * 设计要点:
 * - 标准 ICAO/NATO Phonetic Alphabet, 26 字母 + 0..9 数字
 * - 数字采用 ICAO 推荐拼读 (其中 9 为 "Niner", 避免与 "Five" 混淆)
 * - 不区分大小写; 输入大小写都映射到同一个码字
 * - 未知字符 (例如标点) 用 "[unknown]" 包裹, 便于上层提示用户
 *
 * 注意: 字符按 Unicode 码点遍历 (使用 for...of), 因此 emoji / 中文等
 * 多字节字符也会被当作"未知字符"逐个标记, 不会出现"半个字"的乱码.
 */

/* ═══════════════════════════════════════════════════════════════
   NATO 字母表
   ═══════════════════════════════════════════════════════════════ */

/**
 * NATO 拼读表 — key 必须为大写, 调用方查表前先 toUpperCase
 *
 * 数字部分 0..9 是 ICAO 推荐拼读, 与军事 / 航空通信广泛一致.
 */
export const NATO_MAP: Record<string, string> = {
	A: "Alpha",
	B: "Bravo",
	C: "Charlie",
	D: "Delta",
	E: "Echo",
	F: "Foxtrot",
	G: "Golf",
	H: "Hotel",
	I: "India",
	J: "Juliett",
	K: "Kilo",
	L: "Lima",
	M: "Mike",
	N: "November",
	O: "Oscar",
	P: "Papa",
	Q: "Quebec",
	R: "Romeo",
	S: "Sierra",
	T: "Tango",
	U: "Uniform",
	V: "Victor",
	W: "Whiskey",
	X: "X-ray",
	Y: "Yankee",
	Z: "Zulu",
	"0": "Zero",
	"1": "One",
	"2": "Two",
	"3": "Three",
	"4": "Four",
	"5": "Five",
	"6": "Six",
	"7": "Seven",
	"8": "Eight",
	"9": "Niner",
};

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** toNato 选项 */
export interface NatoOpts {
	/** 各码字之间的连接符, 默认 " " (单空格) */
	joiner?: string;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字符串转换为 NATO 拼读
 *
 * 行为:
 * - 大小写不敏感, 内部统一 toUpperCase 后查表
 * - 空白字符 (空格 / \t / \n) 会被跳过, 不输出码字
 * - 未知字符 (标点 / 中文 / emoji) 用 "[unknown]" 占位输出
 * - joiner 默认为单空格, 可指定为 " - " / "\n" 等便于阅读
 *
 * @example
 *   toNato("Hi 9!")
 *   // "Hotel India Niner [unknown]"
 *
 *   toNato("ABC", { joiner: " - " })
 *   // "Alpha - Bravo - Charlie"
 */
export const toNato = (text: string, opts?: NatoOpts): string => {
	if (typeof text !== "string" || text.length === 0) return "";
	const joiner = opts?.joiner ?? " ";

	const tokens: string[] = [];
	// 用 for...of 遍历, 自动按 Unicode 码点拆分, 处理代理对
	for (const ch of text) {
		// 空白跳过, 不参与拼读
		if (/^\s$/.test(ch)) continue;
		const upper = ch.toUpperCase();
		const code = NATO_MAP[upper];
		if (code) {
			tokens.push(code);
		} else {
			tokens.push("[unknown]");
		}
	}
	return tokens.join(joiner);
};
