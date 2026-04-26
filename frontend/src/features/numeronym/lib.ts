/**
 * numeronym/lib — Numeronym (数字缩写) 生成
 *
 * 设计要点:
 * - "Numeronym" 是把单词缩写为 "首字母 + 中间字符数 + 尾字母" 的形式
 *   例如: internationalization → i18n, kubernetes → k8s, accessibility → a11y
 * - 仅对长度 >= 4 的单词做缩写, 短词原样返回 — 否则 "abc" → "a1c" 反而难读
 * - batchNumeronym 把整段文本按空白拆词后逐词处理, 拼接时保留原空白结构
 *   (使用捕获组分割, 把空白也作为 token 保留)
 *
 * 注意: 大小写不做转换 — Internationalization → I18n (首字母保持大写),
 * 与社区通用约定一致.
 */

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/** 触发缩写的最小词长 (含首尾) — 小于此长度的词原样返回 */
const MIN_LENGTH = 4;

/* ═══════════════════════════════════════════════════════════════
   单词缩写
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把单个单词转为 numeronym
 *
 * 行为:
 * - 长度 < 4 → 原样返回 (短词缩写无意义)
 * - 长度 >= 4 → "首字母 + (length-2) + 尾字母"
 * - 输入非字符串 → 返回空字符串
 *
 * 不会修改大小写, 也不会去除标点 — 调用方若需要纯字母缩写,
 * 应在调用前自行清洗.
 *
 * @example
 *   toNumeronym("internationalization") // "i18n"
 *   toNumeronym("kubernetes")            // "k8s"
 *   toNumeronym("accessibility")         // "a11y"
 *   toNumeronym("hi")                    // "hi"   (太短, 不缩写)
 *   toNumeronym("test")                  // "t2t"  (恰好 4 字符)
 */
export const toNumeronym = (word: string): string => {
	if (typeof word !== "string") return "";
	if (word.length < MIN_LENGTH) return word;
	const first = word.charAt(0);
	const last = word.charAt(word.length - 1);
	const middle = word.length - 2;
	return `${first}${middle}${last}`;
};

/* ═══════════════════════════════════════════════════════════════
   批量缩写 (按空白分词)
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把整段文本中的每个"词"分别转为 numeronym
 *
 * 行为:
 * - 按 \s+ 拆分; 空白本身被保留 (使用捕获组), 输出与原文空白结构一致
 * - 仅词部分参与缩写, 标点会被当作单词的一部分 (例如 "hello," → "h4,")
 *   想要更严格的"仅字母缩写"可在 UI 层先做清洗
 * - 空字符串返回空字符串
 *
 * @example
 *   batchNumeronym("internationalization and localization")
 *   // "i18n and l10n"
 *
 *   batchNumeronym("hello\n  world")
 *   // "h3o\n  w3d"  (保留多空白与换行)
 */
export const batchNumeronym = (text: string): string => {
	if (typeof text !== "string" || text.length === 0) return "";
	// 用捕获组保留空白片段, split 结果会形如 [word, sep, word, sep, ...]
	const tokens = text.split(/(\s+)/);
	let out = "";
	for (const tok of tokens) {
		if (tok.length === 0) continue;
		// 空白片段直接拼回; 非空白片段视为一个"词"做缩写
		if (/^\s+$/.test(tok)) {
			out += tok;
		} else {
			out += toNumeronym(tok);
		}
	}
	return out;
};
