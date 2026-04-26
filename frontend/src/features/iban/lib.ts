/**
 * iban/lib.ts — IBAN (国际银行账号) mod-97 校验
 *
 * 设计要点:
 * - IBAN 结构: <国家码 2 字母><校验位 2 数字><BBAN 国别相关>
 * - 校验算法 (ISO 13616 / mod-97):
 *     1. 把前 4 字符 (国家码 + 校验位) 移到末尾
 *     2. 把字母替换为数字 (A=10, B=11, …, Z=35)
 *     3. 把整串当大整数 mod 97, 结果应等于 1
 * - 大整数 mod: 由于 number 精度限制, 这里采用"分段取模"实现 (每次取 9 位拼接 mod)
 * - parseIban: 不抛错, 返回结构化结果含 valid 标志, 用于 UI 实时反馈
 * - isValidIban: 仅返回 boolean, 不抛错
 * - formatted: 每 4 字符空格分隔 (常见印刷格式)
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface IbanInfo {
	/** 国家码 (前 2 字母, 大写); 解析失败时为空串 */
	country: string;
	/** 校验位 (第 3-4 字符, 2 位数字); 解析失败时为空串 */
	checkDigits: string;
	/** BBAN (国别相关账户主体, 第 5 字符开始); 解析失败时为空串 */
	bban: string;
	/** 是否通过 mod-97 校验 */
	valid: boolean;
	/** 每 4 字符空格分隔的可读形式 (例如 "GB82 WEST 1234 5698 7654 32") */
	formatted: string;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 IBAN, 返回结构化结果 (永不抛错)
 *
 * 解析步骤:
 * 1. 剥离所有空白与连字符, 转大写
 * 2. 校验整体字符集 (仅允许 A-Z 与 0-9)
 * 3. 校验前 2 字符为字母, 第 3-4 字符为数字
 * 4. 校验长度落在 IBAN 全球允许的 15-34 范围
 * 5. 执行 mod-97 校验
 *
 * 任一步骤失败都返回 valid: false (但仍尽量保留可解析的字段)
 *
 * @example
 *   parseIban("GB82 WEST 1234 5698 7654 32").valid    // true
 *   parseIban("GB82WEST12345698765432").valid         // true
 *   parseIban("GB00WEST12345698765432").valid         // false (校验位错)
 */
export const parseIban = (iban: string): IbanInfo => {
	const empty: IbanInfo = {
		country: "",
		checkDigits: "",
		bban: "",
		valid: false,
		formatted: "",
	};
	if (typeof iban !== "string") {
		return empty;
	}
	// 规范化: 去空白 / 去连字符 / 转大写
	const compact = iban.replace(/[\s-]+/g, "").toUpperCase();
	if (compact.length === 0) {
		return empty;
	}
	// 长度校验 (IBAN 全球允许范围)
	if (compact.length < 15 || compact.length > 34) {
		return {
			...empty,
			formatted: formatIban(compact),
		};
	}
	// 字符集校验 (仅 A-Z + 0-9)
	if (!/^[A-Z0-9]+$/.test(compact)) {
		return {
			...empty,
			formatted: formatIban(compact),
		};
	}
	// 结构校验: 前 2 字母 + 2 数字 + 余下任意
	if (!/^[A-Z]{2}\d{2}/.test(compact)) {
		return {
			...empty,
			formatted: formatIban(compact),
		};
	}
	const country = compact.slice(0, 2);
	const checkDigits = compact.slice(2, 4);
	const bban = compact.slice(4);
	const valid = mod97(rearrange(compact)) === 1;
	return {
		country,
		checkDigits,
		bban,
		valid,
		formatted: formatIban(compact),
	};
};

/**
 * 仅返回 mod-97 校验是否通过
 */
export const isValidIban = (iban: string): boolean => {
	return parseIban(iban).valid;
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把前 4 字符移到末尾, 然后把字母替换成数字
 *
 * @example
 *   rearrange("GB82WEST12345698765432")
 *   // → "WEST12345698765432" + "GB82"
 *   // → "3214282912345698765432" + "161182"
 *   // → "3214282912345698765432161182"
 */
const rearrange = (compact: string): string => {
	const moved = compact.slice(4) + compact.slice(0, 4);
	let out = "";
	for (let i = 0; i < moved.length; i++) {
		const ch = moved.charCodeAt(i);
		if (ch >= 48 && ch <= 57) {
			// 0-9
			out += moved[i];
		} else if (ch >= 65 && ch <= 90) {
			// A-Z → 10-35
			out += (ch - 55).toString();
		} else {
			// 进入这里说明上游 isValid 检查有漏洞 — 直接抛错暴露问题
			throw new Error(`非法字符 "${moved[i]}" 出现在重排后的串`);
		}
	}
	return out;
};

/**
 * 大整数字符串 mod 97 (分段法)
 *
 * 思路: 每次取剩余串前 N 位拼接已计算 remainder, 转 number 后 mod 97.
 * 取 N = 7 保证 (rem * 10^7 + chunk) 不超过 Number.MAX_SAFE_INTEGER.
 */
const mod97 = (num: string): number => {
	let remainder = 0;
	let i = 0;
	const CHUNK = 7;
	while (i < num.length) {
		const piece = num.slice(i, i + CHUNK);
		const v = Number(remainder.toString() + piece);
		if (!Number.isFinite(v)) {
			throw new Error(`mod97 分段拼接溢出: rem=${remainder}, piece=${piece}`);
		}
		remainder = v % 97;
		i += CHUNK;
	}
	return remainder;
};

/**
 * 每 4 字符空格分隔的可读形式
 *
 * @example
 *   formatIban("GB82WEST12345698765432")
 *   // → "GB82 WEST 1234 5698 7654 32"
 */
const formatIban = (compact: string): string => {
	if (compact.length === 0) return "";
	const groups: string[] = [];
	for (let i = 0; i < compact.length; i += 4) {
		groups.push(compact.slice(i, i + 4));
	}
	return groups.join(" ");
};
