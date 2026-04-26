/**
 * lorem/lib — Lorem Ipsum 占位文本生成
 *
 * 设计要点:
 * - 内嵌 ~100 词的拉丁词库, 不依赖任何 npm 包, 输出确定可控
 * - 句长 / 句数都接受范围 [min, max], 区间内随机, 让生成结果更自然
 * - startWithLorem=true 时第一句以经典 "Lorem ipsum dolor sit amet" 开头,
 *   与 Lorem Ipsum 传统约定一致
 * - 段落间用 "\n\n" 分隔, 适合直接粘进 Markdown / Word
 *
 * 注意: 随机源使用 Math.random — 占位文本无密码学需求, 性能更好.
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** Lorem 生成选项 */
export interface LoremOpts {
	/** 段落数, 默认 3 */
	paragraphs?: number;
	/** 每段句子数 [min, max], 闭区间, 默认 [3, 6] */
	sentencesPerParagraph?: [number, number];
	/** 每句单词数 [min, max], 闭区间, 默认 [5, 12] */
	wordsPerSentence?: [number, number];
	/** 是否以经典开头 "Lorem ipsum dolor sit amet" 开始, 默认 true */
	startWithLorem?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   词库
   ═══════════════════════════════════════════════════════════════ */

/**
 * 经典拉丁词库 — 100 个常用词
 *
 * 取自传统 Lorem Ipsum 原文 (西塞罗 De finibus bonorum et malorum) 派生.
 * 全部小写, 大小写由 sentenceCase 在拼接时处理.
 */
const LATIN_WORDS: readonly string[] = [
	"lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing",
	"elit", "sed", "do", "eiusmod", "tempor", "incididunt", "ut", "labore",
	"et", "dolore", "magna", "aliqua", "enim", "ad", "minim", "veniam",
	"quis", "nostrud", "exercitation", "ullamco", "laboris", "nisi", "aliquip",
	"ex", "ea", "commodo", "consequat", "duis", "aute", "irure", "in",
	"reprehenderit", "voluptate", "velit", "esse", "cillum", "eu", "fugiat",
	"nulla", "pariatur", "excepteur", "sint", "occaecat", "cupidatat", "non",
	"proident", "sunt", "culpa", "qui", "officia", "deserunt", "mollit",
	"anim", "id", "est", "laborum", "at", "vero", "eos", "accusamus",
	"iusto", "odio", "dignissimos", "ducimus", "blanditiis", "praesentium",
	"voluptatum", "deleniti", "atque", "corrupti", "quos", "dolores", "quas",
	"molestias", "excepturi", "occaecati", "provident", "similique", "mollitia",
	"animi", "doloremque", "laudantium", "totam", "rem", "aperiam", "eaque",
	"ipsa", "quae", "ab", "illo", "inventore", "veritatis", "architecto",
	"beatae", "vitae", "dicta",
];

/** 经典开头 — 5 个词 */
const CLASSIC_OPENING: readonly string[] = [
	"lorem", "ipsum", "dolor", "sit", "amet",
];

/* ═══════════════════════════════════════════════════════════════
   常量与默认值
   ═══════════════════════════════════════════════════════════════ */

const DEFAULT_PARAGRAPHS = 3;
const DEFAULT_SENTENCES: [number, number] = [3, 6];
const DEFAULT_WORDS: [number, number] = [5, 12];

/* ═══════════════════════════════════════════════════════════════
   随机工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 在 [min, max] 闭区间内取随机整数 (Math.random 即可)
 */
const randInt = (min: number, max: number): number => {
	const lo = Math.min(min, max);
	const hi = Math.max(min, max);
	return lo + Math.floor(Math.random() * (hi - lo + 1));
};

/**
 * 从词库中随机取一个词
 */
const randomWord = (): string => {
	const i = Math.floor(Math.random() * LATIN_WORDS.length);
	return LATIN_WORDS[i];
};

/**
 * 把一组词拼成"句子": 首字母大写 + 末尾句号
 */
const sentenceCase = (words: string[]): string => {
	if (words.length === 0) return "";
	const first = words[0].charAt(0).toUpperCase() + words[0].slice(1);
	const rest = words.slice(1);
	return [first, ...rest].join(" ") + ".";
};

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成 Lorem Ipsum 占位文本
 *
 * @example
 *   generateLorem()                         // 3 段, 每段 3-6 句
 *   generateLorem({ paragraphs: 1 })        // 仅 1 段
 *   generateLorem({ startWithLorem: false }) // 随机词开头
 */
export const generateLorem = (opts?: LoremOpts): string => {
	const paragraphs = opts?.paragraphs ?? DEFAULT_PARAGRAPHS;
	const [sMin, sMax] = opts?.sentencesPerParagraph ?? DEFAULT_SENTENCES;
	const [wMin, wMax] = opts?.wordsPerSentence ?? DEFAULT_WORDS;
	const startWithLorem = opts?.startWithLorem ?? true;

	if (!Number.isFinite(paragraphs) || paragraphs < 1) {
		throw new Error(`paragraphs 必须是正整数, 收到 ${paragraphs}`);
	}
	if (sMin < 1 || sMax < 1 || sMin > sMax) {
		throw new Error(
			`sentencesPerParagraph 区间非法: [${sMin}, ${sMax}]`,
		);
	}
	if (wMin < 1 || wMax < 1 || wMin > wMax) {
		throw new Error(
			`wordsPerSentence 区间非法: [${wMin}, ${wMax}]`,
		);
	}

	const out: string[] = [];
	let isFirstSentence = true;

	for (let p = 0; p < paragraphs; p++) {
		const sentenceCount = randInt(sMin, sMax);
		const sentences: string[] = [];

		for (let s = 0; s < sentenceCount; s++) {
			const wordCount = randInt(wMin, wMax);
			const words: string[] = [];

			if (isFirstSentence && startWithLorem) {
				// 经典开头 — 至少占满 5 个词, 不足则补满
				const opening = CLASSIC_OPENING.slice(
					0,
					Math.min(wordCount, CLASSIC_OPENING.length),
				);
				words.push(...opening);
				while (words.length < wordCount) words.push(randomWord());
			} else {
				for (let w = 0; w < wordCount; w++) words.push(randomWord());
			}

			sentences.push(sentenceCase(words));
			isFirstSentence = false;
		}

		out.push(sentences.join(" "));
	}

	return out.join("\n\n");
};
