/**
 * password-strength/lib — 密码强度评估
 *
 * 设计要点:
 * - 基于字符集 + 长度估算香农熵 (entropy = length * log2(charsetSize))
 * - charsetSize 为密码中实际包含的字符类型对应的字母表大小之和
 *   - 含小写 +26
 *   - 含大写 +26
 *   - 含数字 +10
 *   - 含符号 +32  (0x21..0x7E 中除 26 小写 + 26 大写 + 10 数字外的 32 个符号)
 *   - 含其它字符 (例如中文 / Emoji) 时再额外加上 100, 作为粗略估计
 * - score 阈值 (bits):
 *     <28  → 0 极弱
 *     <36  → 1 弱
 *     <60  → 2 中
 *     <128 → 3 强
 *     其余 → 4 极强
 * - crackTimeSeconds 假设攻击者每秒 1e10 次尝试 (高端 GPU 离线攻击)
 *   平均破解时间 = 2^(entropy-1) / 1e10
 * - crackTimeDisplay 按毫秒/秒/分钟/小时/天/年/世纪/亿年 分级
 *
 * 注意:
 * - 此估算属于"理想化随机密码"上限, 不考虑字典 / 重复模式 / 个人信息
 * - 真实密码强度评估推荐 zxcvbn, 但本工具定位轻量, 不引入额外依赖
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 评估结果 */
export interface StrengthResult {
	/** 密码 (按 Unicode 码点数算) 长度 */
	length: number;
	/** 估算的字母表大小 */
	charsetSize: number;
	/** 估算的香农熵 (bits) */
	entropyBits: number;
	/** 强度评分 0..4 */
	score: 0 | 1 | 2 | 3 | 4;
	/** 强度文字标签 (简体中文) */
	scoreLabel: string;
	/** 估算的平均破解时间 (秒), 假设 1e10 次/秒 */
	crackTimeSeconds: number;
	/** 友好的破解时间显示 */
	crackTimeDisplay: string;
}

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/** 假设攻击者算力: 1e10 次/秒 (典型离线 GPU 暴力破解) */
const GUESSES_PER_SECOND = 1e10;

/** 强度阈值 (bits) — 与常见安全建议保持一致 */
const SCORE_THRESHOLDS: Array<{ max: number; score: 0 | 1 | 2 | 3 | 4; label: string }> = [
	{ max: 28, score: 0, label: "极弱" },
	{ max: 36, score: 1, label: "弱" },
	{ max: 60, score: 2, label: "中" },
	{ max: 128, score: 3, label: "强" },
	{ max: Infinity, score: 4, label: "极强" },
];

/** 常见 ASCII 符号字符集 (32 个, 0x21..0x7E 中除字母数字外), 与 token-generator 保持一致 */
const SYMBOL_CHARS = new Set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~");

/* ═══════════════════════════════════════════════════════════════
   内部: 字符集探测
   ═══════════════════════════════════════════════════════════════ */

/**
 * 扫描密码, 返回各字符类型是否出现以及 Unicode 码点长度
 *
 * 注意使用 for..of 遍历, 让代理对 (例如 emoji) 算作 1 个码点而非 2 个 UTF-16 单元
 */
const scanPassword = (
	pwd: string,
): {
	length: number;
	hasLower: boolean;
	hasUpper: boolean;
	hasDigit: boolean;
	hasSymbol: boolean;
	hasOther: boolean;
} => {
	let length = 0;
	let hasLower = false;
	let hasUpper = false;
	let hasDigit = false;
	let hasSymbol = false;
	let hasOther = false;

	for (const ch of pwd) {
		length++;
		const code = ch.codePointAt(0) ?? 0;
		if (code >= 0x61 && code <= 0x7a) {
			hasLower = true;
		} else if (code >= 0x41 && code <= 0x5a) {
			hasUpper = true;
		} else if (code >= 0x30 && code <= 0x39) {
			hasDigit = true;
		} else if (SYMBOL_CHARS.has(ch)) {
			hasSymbol = true;
		} else {
			// 其它字符: 中文 / 控制符 / Emoji / 高位 ASCII 等
			hasOther = true;
		}
	}

	return { length, hasLower, hasUpper, hasDigit, hasSymbol, hasOther };
};

/**
 * 根据探测结果计算字母表大小
 *
 * "其它字符" 给一个粗略的 100 估计 — 这个值有意保守, 因为攻击者若知道
 * 密码包含中文, 字典空间也并不是 ∞.
 */
const computeCharsetSize = (scan: ReturnType<typeof scanPassword>): number => {
	let size = 0;
	if (scan.hasLower) size += 26;
	if (scan.hasUpper) size += 26;
	if (scan.hasDigit) size += 10;
	if (scan.hasSymbol) size += 32;
	if (scan.hasOther) size += 100;
	return size;
};

/* ═══════════════════════════════════════════════════════════════
   内部: 友好时间显示
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把秒数格式化为友好的中文时间描述
 *
 * 分级:
 *   < 1e-3       → "瞬间"
 *   < 1          → "X 毫秒"
 *   < 60         → "X 秒"
 *   < 3600       → "X 分钟"
 *   < 86400      → "X 小时"
 *   < 31536000   → "X 天"
 *   < 1e2 年     → "X 年"
 *   < 1e8 年     → "X 世纪"
 *   其余         → "X 亿年"
 */
const formatCrackTime = (seconds: number): string => {
	if (!Number.isFinite(seconds) || seconds < 0) return "—";
	if (seconds < 1e-3) return "瞬间";

	const SECOND = 1;
	const MINUTE = 60;
	const HOUR = 3600;
	const DAY = 86400;
	const YEAR = 31_536_000; // 365 天
	const CENTURY = YEAR * 100;
	const BILLION_YEAR = YEAR * 1e9;

	if (seconds < SECOND) return `${Math.round(seconds * 1000)} 毫秒`;
	if (seconds < MINUTE) return `${seconds.toFixed(1)} 秒`;
	if (seconds < HOUR) return `${(seconds / MINUTE).toFixed(1)} 分钟`;
	if (seconds < DAY) return `${(seconds / HOUR).toFixed(1)} 小时`;
	if (seconds < YEAR) return `${(seconds / DAY).toFixed(1)} 天`;
	if (seconds < CENTURY) return `${(seconds / YEAR).toFixed(1)} 年`;
	if (seconds < BILLION_YEAR) return `${(seconds / CENTURY).toFixed(1)} 世纪`;
	return `${(seconds / BILLION_YEAR).toExponential(2)} 亿年`;
};

/**
 * 根据熵 (bits) 选出 score 与 label
 */
const pickScore = (
	bits: number,
): { score: 0 | 1 | 2 | 3 | 4; label: string } => {
	for (const t of SCORE_THRESHOLDS) {
		if (bits < t.max) return { score: t.score, label: t.label };
	}
	// 理论不可达 (Infinity 兜底), 这里给个安全返回
	return { score: 4, label: "极强" };
};

/* ═══════════════════════════════════════════════════════════════
   公开 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 评估密码强度
 *
 * @param pwd 待评估的密码字符串
 * @returns   StrengthResult — 含长度 / 字符集 / 熵 / 评分 / 破解时间
 *
 * @example
 *   analyzePassword("hunter2")
 *   // → { length: 7, charsetSize: 36, entropyBits: ~36.2, score: 1, ... }
 */
export const analyzePassword = (pwd: string): StrengthResult => {
	if (typeof pwd !== "string" || pwd.length === 0) {
		return {
			length: 0,
			charsetSize: 0,
			entropyBits: 0,
			score: 0,
			scoreLabel: "极弱",
			crackTimeSeconds: 0,
			crackTimeDisplay: "瞬间",
		};
	}

	const scan = scanPassword(pwd);
	const charsetSize = computeCharsetSize(scan);
	// 字符集大小理论上至少为 1 (有任何字符), 但保险起见 clamp
	const safeCharset = Math.max(charsetSize, 1);
	const entropyBits = scan.length * Math.log2(safeCharset);

	const { score, label } = pickScore(entropyBits);

	// 平均破解时间 = 2^(entropy-1) / 速率
	// 注意: 2^entropy 在大密码下会溢出为 Infinity, 这是预期行为
	// (代表"实际不可破解"), formatCrackTime 会兜底为 "X 亿年"
	const guesses = Math.pow(2, entropyBits - 1);
	const crackTimeSeconds = guesses / GUESSES_PER_SECOND;

	return {
		length: scan.length,
		charsetSize,
		entropyBits,
		score,
		scoreLabel: label,
		crackTimeSeconds,
		crackTimeDisplay: formatCrackTime(crackTimeSeconds),
	};
};
