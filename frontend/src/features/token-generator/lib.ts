/**
 * token-generator/lib — 随机 token / 密码生成器
 *
 * 设计要点:
 * - 字符集由四个布尔开关 (lower / upper / digits / symbols) 与可选 custom 自由组合
 * - custom 字符串中重复字符会自动去重, 避免某字符出现概率被放大
 * - 使用 crypto.getRandomValues 生成密码学安全随机字节, 配合拒绝采样消除模偏置
 * - length 必须为正整数, 字符集必须非空, 否则抛错
 *
 * 字符集大小:
 *   lower = 26, upper = 26, digits = 10, symbols = 32
 *   全开 = 26 + 26 + 10 + 32 = 94 (即 0x21..0x7E 全部可打印 ASCII)
 *
 * 拒绝采样原理:
 *   设字符集大小为 N, 我们从 [0, 256) 取一个字节 b.
 *   令 limit = floor(256 / N) * N, 若 b >= limit 则丢弃重抽,
 *   否则取 b % N. 这样保证每个字符被选中的概率严格相等.
 */
/* ═══════════════════════════════════════════════════════════════
   类型与常量
   ═══════════════════════════════════════════════════════════════ */

/** token 生成参数 */
export interface TokenOpts {
	/** 期望长度 (正整数) */
	length: number;
	/** 是否包含小写字母 a-z */
	lower?: boolean;
	/** 是否包含大写字母 A-Z */
	upper?: boolean;
	/** 是否包含数字 0-9 */
	digits?: boolean;
	/** 是否包含常见符号 (与 password-strength 中的 33 个 ASCII 符号一致) */
	symbols?: boolean;
	/** 自定义追加字符集 (与上述开关并集, 重复字符自动去重) */
	custom?: string;
}

/** 小写字母 a-z (26 个) */
const LOWER_CHARS = "abcdefghijklmnopqrstuvwxyz";

/** 大写字母 A-Z (26 个) */
const UPPER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** 数字 0-9 (10 个) */
const DIGIT_CHARS = "0123456789";

/**
 * 常见可打印 ASCII 符号 (32 个)
 *
 * 范围 0x21..0x7E 中去除 26 小写 + 26 大写 + 10 数字 = 32 个符号字符.
 * 与 password-strength 的 charsetSize 估算保持一致 (那里也用 32 而非历史误传的 33).
 */
const SYMBOL_CHARS = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";

/* ═══════════════════════════════════════════════════════════════
   内部: 字母表构造
   ═══════════════════════════════════════════════════════════════ */

/**
 * 字符串去重 (保留首次出现顺序)
 *
 * 用于合并多个字符集时避免某字符被放大概率
 */
const dedupe = (s: string): string => {
	let out = "";
	const seen = new Set<string>();
	for (const ch of s) {
		if (!seen.has(ch)) {
			seen.add(ch);
			out += ch;
		}
	}
	return out;
};

/**
 * 根据开关计算最终可用字符集
 *
 * 至少需要一个字符集启用 (含 custom 非空也算), 否则返回空串,
 * 调用方需根据返回值是否为空决定是否抛错.
 */
export const tokenAlphabet = (opts: Omit<TokenOpts, "length">): string => {
	let s = "";
	if (opts.lower) s += LOWER_CHARS;
	if (opts.upper) s += UPPER_CHARS;
	if (opts.digits) s += DIGIT_CHARS;
	if (opts.symbols) s += SYMBOL_CHARS;
	if (opts.custom && typeof opts.custom === "string") {
		s += opts.custom;
	}
	return dedupe(s);
};

/* ═══════════════════════════════════════════════════════════════
   内部: 密码学安全随机
   ═══════════════════════════════════════════════════════════════ */

/**
 * 填充随机字节到给定 buffer
 *
 * 优先使用 globalThis.crypto.getRandomValues (浏览器 / Node 18+ webcrypto / jsdom).
 * 该函数在所有现代环境中均可用, 项目 setup 也保证了 fallback.
 */
const fillRandom = (buf: Uint8Array): void => {
	const c = globalThis.crypto;
	if (!c || typeof c.getRandomValues !== "function") {
		throw new Error("当前环境缺少 crypto.getRandomValues, 无法生成安全随机");
	}
	// TS 5.7+ 窄化 Uint8Array<ArrayBufferLike>, 而 getRandomValues 签名要求
	// ArrayBufferView<ArrayBuffer>; 通过 cast 显式告诉 TS 我们传入的是
	// 普通 ArrayBuffer 支撑的视图 (运行时永远不会是 SharedArrayBuffer).
	c.getRandomValues(buf as Uint8Array<ArrayBuffer>);
};

/* ═══════════════════════════════════════════════════════════════
   公开 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成随机 token
 *
 * @param opts 生成参数, length 必须为正整数, 至少启用一个字符集
 * @throws     length 非正整数 或 字符集为空 时抛错
 *
 * @example
 *   generateToken({ length: 16, lower: true, upper: true, digits: true })
 *   // → "aB3kL9pQ2rT5wXyZ"
 */
export const generateToken = (opts: TokenOpts): string => {
	if (!Number.isInteger(opts.length) || opts.length <= 0) {
		throw new Error(`length 必须为正整数, 收到 ${opts.length}`);
	}
	const alphabet = tokenAlphabet(opts);
	if (alphabet.length === 0) {
		throw new Error("至少需要启用一个字符集 (lower/upper/digits/symbols/custom)");
	}

	// 拒绝采样阈值 — 字节值 >= limit 时丢弃重抽, 保证均匀分布
	const N = alphabet.length;
	const limit = Math.floor(256 / N) * N;

	// 一次多取一些字节减少 syscall (取 length * 2, 通常足够)
	const bufSize = Math.max(opts.length * 2, 16);
	const buf = new Uint8Array(bufSize);
	let bufIdx = bufSize; // 初始视为耗尽, 第一次循环会填充

	let out = "";
	while (out.length < opts.length) {
		if (bufIdx >= bufSize) {
			fillRandom(buf);
			bufIdx = 0;
		}
		const b = buf[bufIdx++];
		if (b < limit) {
			out += alphabet[b % N];
		}
		// 否则丢弃, 继续下一个字节
	}
	return out;
};
