/**
 * integer-base/lib.ts — 任意进制 (2-36) 整数互转核心逻辑
 *
 * 设计要点:
 * - 使用原生 BigInt 支持任意大整数 (不会因为 Number 精度问题在 > 2^53 时丢失)
 * - 支持 2-36 任意进制, 字符集为 0-9 + A-Z (大小写不敏感解析, 输出统一大写)
 * - 支持负数 (前导 `-`) 与显式正号 (`+`)
 * - 输入容忍策略: 自动剥离前后空白与下划线分隔符 (常见的 `0xFF_FF`)
 * - 严格性: 含非法字符或字符超出当前进制字符集 → 抛错并指出位置
 *
 * 三个对外函数:
 * - `parseToBigInt`:   字符串 + 进制 → bigint, 失败抛错
 * - `formatBigInt`:    bigint + 进制 → 大写字符串
 * - `convertBase`:     一站式封装, 校验进制范围 + parse + format
 */

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字符串从 fromBase 进制转换到 toBase 进制
 *
 * @param value    数字字符串, 允许前导 +/- 与 _ 分隔符
 * @param fromBase 源进制, 范围 [2, 36]
 * @param toBase   目标进制, 范围 [2, 36]
 *
 * @example
 *   convertBase("255", 10, 16)   // "FF"
 *   convertBase("FF", 16, 2)     // "11111111"
 *   convertBase("-10", 16, 10)   // "-16"
 *   convertBase("0", 10, 2)      // "0"
 */
export const convertBase = (
	value: string,
	fromBase: number,
	toBase: number,
): string => {
	assertBase(fromBase, "fromBase");
	assertBase(toBase, "toBase");
	const n = parseToBigInt(value, fromBase);
	return formatBigInt(n, toBase);
};

/* ═══════════════════════════════════════════════════════════════
   解析
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把指定进制的字符串解析为 bigint
 *
 * 容忍处理:
 * - 前后空白 (空格 / 制表 / 换行) 自动剥离
 * - 数值中的 `_` 分隔符自动剥离 (例如 "1_000_000")
 * - 大小写不敏感 (例如 16 进制下 "ff" 等价于 "FF")
 * - 允许前导 `+` 或 `-`
 *
 * 严格性:
 * - 进制 base 必须在 [2, 36] 之内
 * - 字符必须落在当前进制的字符集 (例如 base=2 只允许 0/1)
 * - 空字符串 / 仅含符号位 → 抛错
 *
 * @example
 *   parseToBigInt("FF", 16)         // 255n
 *   parseToBigInt("1_000_000", 10)  // 1000000n
 *   parseToBigInt("-10", 2)         // -2n
 */
export const parseToBigInt = (value: string, base: number): bigint => {
	if (typeof value !== "string") {
		throw new TypeError("parseToBigInt 输入必须是字符串");
	}
	assertBase(base, "base");

	// 剥离空白与下划线分隔符
	const cleaned = value.trim().replace(/_/g, "");
	if (cleaned.length === 0) {
		throw new Error("空字符串无法解析为整数");
	}

	// 提取符号位
	let negative = false;
	let body = cleaned;
	if (body[0] === "+" || body[0] === "-") {
		negative = body[0] === "-";
		body = body.slice(1);
	}
	if (body.length === 0) {
		throw new Error("仅有符号位, 缺少数字部分");
	}

	// 校验每一位字符是否落在当前进制字符集
	const baseBig = BigInt(base);
	let result = 0n;
	for (let i = 0; i < body.length; i++) {
		const ch = body[i];
		const digit = digitValue(ch);
		if (digit < 0 || digit >= base) {
			throw new Error(
				`非法字符 "${ch}" (位置 ${i + 1}) 不属于 ${base} 进制字符集`,
			);
		}
		result = result * baseBig + BigInt(digit);
	}

	return negative ? -result : result;
};

/* ═══════════════════════════════════════════════════════════════
   格式化
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把 bigint 格式化为指定进制的大写字符串
 *
 * - 0 → "0"
 * - 负数自带 `-` 前缀
 * - A-F (16 进制) / A-Z (36 进制) 一律大写
 *
 * @example
 *   formatBigInt(255n, 16)    // "FF"
 *   formatBigInt(-16n, 2)     // "-10000"
 *   formatBigInt(0n, 10)      // "0"
 */
export const formatBigInt = (n: bigint, base: number): string => {
	if (typeof n !== "bigint") {
		throw new TypeError("formatBigInt 输入必须是 bigint");
	}
	assertBase(base, "base");
	// BigInt#toString 原生支持 2-36 进制, 输出小写, 这里统一转大写
	return n.toString(base).toUpperCase();
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 校验进制范围 [2, 36]
 *
 * 参数命名作为错误信息的前缀, 便于用户定位是 fromBase 还是 toBase 越界.
 */
const assertBase = (base: number, name: string): void => {
	if (!Number.isInteger(base)) {
		throw new RangeError(`${name} 必须是整数, 收到 ${base}`);
	}
	if (base < 2 || base > 36) {
		throw new RangeError(`${name} 必须在 2-36 之间, 收到 ${base}`);
	}
};

/**
 * 把单个字符 (0-9 / a-z / A-Z) 转为对应数值
 *
 * - '0'-'9' → 0-9
 * - 'a'-'z' / 'A'-'Z' → 10-35
 * - 其它字符 → -1 (调用方据此抛错)
 */
const digitValue = (ch: string): number => {
	const code = ch.charCodeAt(0);
	if (code >= 0x30 && code <= 0x39) return code - 0x30; // 0-9
	if (code >= 0x41 && code <= 0x5a) return code - 0x41 + 10; // A-Z
	if (code >= 0x61 && code <= 0x7a) return code - 0x61 + 10; // a-z
	return -1;
};
