/**
 * text-stats/lib — 文本统计分析
 *
 * 设计要点:
 * - 一次性返回 8 个常用指标 (字符 / 单词 / 行 / 字节 / 段落 / 句子 / 阅读时间)
 * - 字节按 UTF-8 计算, 与 toolkit.byteLength 行为一致
 * - 行数定义: 空字符串 = 0; 非空 = \n 数 + 1 (与 wc -l 略有差异, 与编辑器一致)
 * - 段落定义: 双换行 (允许中间任意空白行) 分隔的非空块
 * - 句子定义: . ! ? (含全角 。！？) 结尾的连续段
 * - 阅读时间按 200 wpm 估算 (中文使用者也大致适用, 想精确请单独建模)
 *
 * 注意: 全部计算都是 O(n) 一次扫描或单次正则, 1MB 文本可在毫秒级完成,
 * 无需做防抖.
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 文本统计结果 */
export interface TextStatsResult {
	/** 字符数 (含空白, 按 UTF-16 code unit) */
	characters: number;
	/** 非空白字符数 */
	charactersNoWhite: number;
	/** 单词数 (按 \s+ 切分非空段) */
	words: number;
	/** 行数 (\n 数 + 1, 空字符串为 0) */
	lines: number;
	/** 段落数 (双换行分隔的非空块) */
	paragraphs: number;
	/** UTF-8 字节数 */
	bytes: number;
	/** 句子数 ([.!?。！？]+ 结尾) */
	sentences: number;
	/** 估算阅读时间 (分钟, 向上取整) */
	readingTimeMin: number;
}

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/** 阅读速度 (词/分钟) — 200 wpm 是英文成人平均水平 */
const WORDS_PER_MINUTE = 200;

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 全部为 0 的零值结果 — 空输入快速返回
 */
const ZERO_RESULT: TextStatsResult = {
	characters: 0,
	charactersNoWhite: 0,
	words: 0,
	lines: 0,
	paragraphs: 0,
	bytes: 0,
	sentences: 0,
	readingTimeMin: 0,
};

/**
 * 计算字符串的 UTF-8 字节数
 *
 * 单独抽出来是为了在没有 TextEncoder 的极端环境下兜底,
 * 与 lib/toolkit.byteLength 保持同步实现.
 */
const utf8ByteLength = (s: string): number => {
	if (typeof TextEncoder !== "undefined") {
		return new TextEncoder().encode(s).length;
	}
	if (typeof Blob !== "undefined") {
		return new Blob([s]).size;
	}
	return s.length;
};

/**
 * 分析文本, 返回完整的统计结果
 *
 * @example
 *   analyzeText("Hello, world!\nFoo bar.")
 *   // { characters: 22, words: 4, lines: 2, ... }
 */
export const analyzeText = (text: string): TextStatsResult => {
	if (typeof text !== "string" || text.length === 0) {
		return { ...ZERO_RESULT };
	}

	const characters = text.length;

	// 非空白字符: 用 \S 匹配
	const noWhiteMatch = text.match(/\S/g);
	const charactersNoWhite = noWhiteMatch ? noWhiteMatch.length : 0;

	// 单词: 按 \s+ 切分, 过滤空段
	const wordTokens = text.split(/\s+/).filter(Boolean);
	const words = wordTokens.length;

	// 行数: 空字符串已提前返回, 这里只剩非空
	let nlCount = 0;
	for (let i = 0; i < text.length; i++) {
		if (text.charCodeAt(i) === 10) nlCount++;
	}
	const lines = nlCount + 1;

	// 段落: 按 \n\s*\n 分隔, 过滤空段
	const paragraphTokens = text
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean);
	const paragraphs = paragraphTokens.length;

	// 字节: UTF-8
	const bytes = utf8ByteLength(text);

	// 句子: 匹配 [.!?。！？]+ 终结的句段
	// 兼容中英文标点; 多个连续标点 (e.g. "?!") 仍算 1 个句子
	const sentenceMatch = text.match(/[^.!?。！？]+[.!?。！？]+/g);
	let sentences = sentenceMatch ? sentenceMatch.length : 0;
	// 末尾若仍有非空残段 (无终结符), 也算一个句子, 避免 "hello" → 0
	if (sentences === 0 && text.trim().length > 0) {
		sentences = 1;
	} else {
		// 检查最后一个匹配后是否还有"剩余文字" (无终止符的尾段)
		const tailIndex = sentenceMatch
			? text.lastIndexOf(sentenceMatch[sentenceMatch.length - 1]) +
			  sentenceMatch[sentenceMatch.length - 1].length
			: 0;
		const tail = text.slice(tailIndex).trim();
		if (tail.length > 0) sentences++;
	}

	// 阅读时间: ceil(words / 200), 至少 1 分钟 (有内容时)
	const readingTimeMin =
		words === 0 ? 0 : Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));

	return {
		characters,
		charactersNoWhite,
		words,
		lines,
		paragraphs,
		bytes,
		sentences,
		readingTimeMin,
	};
};
