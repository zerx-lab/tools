/**
 * roman/lib.ts — 罗马数字 ↔ 整数 互转核心逻辑
 *
 * 设计要点:
 * - 范围限制: 1-3999 (传统罗马数字的有效范围, 超过 3999 需要 vinculum 等扩展记法)
 * - 编码采用"贪心法": 按从大到小遍历预定义的子串-数值对照表, 反复累减并拼接
 *   这一表格已经把 4 (IV) / 9 (IX) / 40 (XL) / 90 (XC) / 400 (CD) / 900 (CM) 这些
 *   "减法形式"作为独立条目, 不需要再单独处理减法逻辑
 * - 解码采用"右向左累加"算法: 从右往左遍历, 当前字符值 < 已累计中前一位则减, 否则加
 *   配合严格的形态校验 (不允许 IIII / IL / VV 等不合法形式)
 *
 * 严格性:
 * - toRoman: 范围越界 / 非整数 → 抛错
 * - fromRoman: 含非法字符 / 不符合罗马数字规则 → 抛错
 * - isValidRoman: 仅做合法性判断, 不抛错
 *
 * 大小写: 解析时不敏感 (内部统一转大写); 输出统一大写
 */

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/**
 * 罗马数字 → 整数 的编码对照表 (从大到小)
 *
 * 关键点: 把 6 个减法形式 (CM/CD/XC/XL/IX/IV) 作为独立条目,
 * 这样编码时只要"贪心地匹配最大值"就能自动产出正确的减法形式.
 */
const ROMAN_PAIRS: ReadonlyArray<readonly [number, string]> = [
	[1000, "M"],
	[900, "CM"],
	[500, "D"],
	[400, "CD"],
	[100, "C"],
	[90, "XC"],
	[50, "L"],
	[40, "XL"],
	[10, "X"],
	[9, "IX"],
	[5, "V"],
	[4, "IV"],
	[1, "I"],
];

/** 单字符 → 数值 (用于解析阶段) */
const ROMAN_CHAR: Readonly<Record<string, number>> = {
	I: 1,
	V: 5,
	X: 10,
	L: 50,
	C: 100,
	D: 500,
	M: 1000,
};

/**
 * 罗马数字"形态校验"正则
 *
 * 这个正则严格匹配 1-3999 的合法罗马数字, 拒绝以下错误形式:
 * - 任何重复 4 次的相同字符 (例如 "IIII")
 * - 错误的减法组合 (例如 "IL" / "IC" / "VX")
 * - 错误的字符顺序 (例如 "MIM")
 *
 * 分组从左到右依次约束:
 * 1. M 重复 0-3 次 (千位)
 * 2. CM | CD | (D? + C 重复 0-3 次)  (百位)
 * 3. XC | XL | (L? + X 重复 0-3 次)  (十位)
 * 4. IX | IV | (V? + I 重复 0-3 次)  (个位)
 *
 * 注意: 整体禁止空串匹配 (^...+...$ 中至少一组要有字符), 这里通过
 * "至少匹配一个 1-9 的形式"来约束 — 实现上简单处理: 在调用前先单独
 * 拒绝空串.
 */
const ROMAN_RE = /^M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;

/* ═══════════════════════════════════════════════════════════════
   编码: 整数 → 罗马数字
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把整数编码为罗马数字字符串
 *
 * @param n 范围 [1, 3999] 的整数, 越界 / 非整数会抛错
 *
 * @example
 *   toRoman(1)     // "I"
 *   toRoman(4)     // "IV"
 *   toRoman(9)     // "IX"
 *   toRoman(58)    // "LVIII"
 *   toRoman(1994)  // "MCMXCIV"
 *   toRoman(3999)  // "MMMCMXCIX"
 */
export const toRoman = (n: number): string => {
	if (typeof n !== "number" || !Number.isFinite(n)) {
		throw new TypeError("toRoman 输入必须是有限数字");
	}
	if (!Number.isInteger(n)) {
		throw new RangeError(`toRoman 输入必须是整数, 收到 ${n}`);
	}
	if (n < 1 || n > 3999) {
		throw new RangeError(
			`toRoman 输入必须在 1-3999 之间, 收到 ${n}`,
		);
	}

	let remain = n;
	let out = "";
	for (const [value, symbol] of ROMAN_PAIRS) {
		// 贪心: 当前条目能用多少次就用多少次
		while (remain >= value) {
			out += symbol;
			remain -= value;
		}
		if (remain === 0) break;
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   解码: 罗马数字 → 整数
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把罗马数字字符串解析为整数
 *
 * 容忍处理:
 * - 大小写不敏感 (内部统一转大写)
 * - 自动剥离前后空白
 *
 * 严格性:
 * - 含非 IVXLCDM 字符 → 抛错并指出位置
 * - 不符合罗马数字形态规则 (例如 "IIII" / "IC") → 抛错
 * - 空串 → 抛错
 *
 * @example
 *   fromRoman("I")        // 1
 *   fromRoman("iv")       // 4
 *   fromRoman("MCMXCIV") // 1994
 */
export const fromRoman = (s: string): number => {
	if (typeof s !== "string") {
		throw new TypeError("fromRoman 输入必须是字符串");
	}
	const cleaned = s.trim().toUpperCase();
	if (cleaned.length === 0) {
		throw new Error("空字符串无法解析为罗马数字");
	}

	// 第一道防线: 字符集校验, 给出具体非法字符位置
	for (let i = 0; i < cleaned.length; i++) {
		if (!(cleaned[i] in ROMAN_CHAR)) {
			throw new Error(
				`非法字符 "${cleaned[i]}" (位置 ${i + 1}), 罗马数字仅允许 I V X L C D M`,
			);
		}
	}

	// 第二道防线: 整体形态校验, 拒绝 "IIII" "IC" "VV" 等
	if (!ROMAN_RE.test(cleaned)) {
		throw new Error(`"${cleaned}" 不是合法的罗马数字形态`);
	}

	// 实际计算: 从右往左累加, 遇到"小值在左边大值在右边"则减
	let total = 0;
	let prev = 0;
	for (let i = cleaned.length - 1; i >= 0; i--) {
		const cur = ROMAN_CHAR[cleaned[i]];
		if (cur < prev) {
			total -= cur;
		} else {
			total += cur;
		}
		prev = cur;
	}
	return total;
};

/* ═══════════════════════════════════════════════════════════════
   校验
   ═══════════════════════════════════════════════════════════════ */

/**
 * 判断字符串是否为合法罗马数字 (1-3999)
 *
 * 实现上: 直接复用 fromRoman 的两道防线, 但用 try/catch 转为布尔.
 * 大小写不敏感, 前后空白容忍.
 *
 * 空串视为不合法 (与 fromRoman 行为一致).
 *
 * @example
 *   isValidRoman("MCMXCIV") // true
 *   isValidRoman("iv")       // true
 *   isValidRoman("IIII")     // false
 *   isValidRoman("IC")       // false
 *   isValidRoman("")         // false
 *   isValidRoman("ABC")      // false
 */
export const isValidRoman = (s: string): boolean => {
	if (typeof s !== "string") return false;
	try {
		fromRoman(s);
		return true;
	} catch {
		return false;
	}
};
