/**
 * sql-prettify/lib.ts — SQL 美化 / 压缩
 *
 * 设计要点:
 * - 自实现简单 tokenizer, 不依赖第三方 SQL 解析库
 * - 识别字符串字面量 (单引号 / 双引号) 与注释 (-- 行注释 / / * 块注释 /)
 *   保持原样不参与关键字大写化
 * - 关键字大写化 (按既定列表), 标识符与字面量保持原样
 * - 主关键字前换行 (SELECT/FROM/WHERE/JOIN…), 子句缩进
 * - minify: 折叠所有空白为单个空格, 字符串 / 注释内容不动
 */

/* ═══════════════════════════════════════════════════════════════
   关键字表
   ═══════════════════════════════════════════════════════════════ */

/**
 * 全部支持大写化的关键字 (含组合关键字)
 *
 * 组合关键字 (例如 GROUP BY) 由 tokenizer 拼接为单个 token, 后续按整体匹配.
 */
const KEYWORDS = new Set<string>([
	"SELECT",
	"FROM",
	"WHERE",
	"AND",
	"OR",
	"JOIN",
	"LEFT",
	"RIGHT",
	"INNER",
	"OUTER",
	"FULL",
	"CROSS",
	"ON",
	"GROUP BY",
	"ORDER BY",
	"HAVING",
	"LIMIT",
	"OFFSET",
	"INSERT",
	"INTO",
	"VALUES",
	"UPDATE",
	"SET",
	"DELETE",
	"CREATE",
	"TABLE",
	"DROP",
	"ALTER",
	"AS",
	"IS",
	"NOT",
	"NULL",
	"IN",
	"BETWEEN",
	"LIKE",
	"UNION",
	"ALL",
	"DISTINCT",
	"CASE",
	"WHEN",
	"THEN",
	"ELSE",
	"END",
	"ASC",
	"DESC",
	"BY",
]);

/**
 * 主关键字 — 输出时在它们前面强制换行 + 重置缩进
 *
 * 这些是子句的"开头", 与 SQL 习惯阅读节奏对齐.
 */
const MAJOR_KEYWORDS = new Set<string>([
	"SELECT",
	"FROM",
	"WHERE",
	"GROUP BY",
	"ORDER BY",
	"HAVING",
	"LIMIT",
	"OFFSET",
	"UNION",
	"INSERT",
	"UPDATE",
	"DELETE",
	"VALUES",
	"SET",
]);

/**
 * JOIN 类关键字 — 同样在前面换行, 但视为子句的一种, 与主关键字一致缩进
 */
const JOIN_KEYWORDS = new Set<string>([
	"JOIN",
	"LEFT JOIN",
	"RIGHT JOIN",
	"INNER JOIN",
	"OUTER JOIN",
	"FULL JOIN",
	"CROSS JOIN",
	"LEFT OUTER JOIN",
	"RIGHT OUTER JOIN",
	"FULL OUTER JOIN",
]);

/* ═══════════════════════════════════════════════════════════════
   Token 模型
   ═══════════════════════════════════════════════════════════════ */

type TokenKind =
	| "word" /* 标识符 / 关键字 (后续可能合并为组合关键字) */
	| "string" /* 字符串字面量 (含包裹引号, 原样保留) */
	| "comment" /* 注释 (含起止符号) */
	| "punct" /* 标点 ( ) , ; 等 */
	| "operator" /* 运算符 = != < > <= >= + - * / % */
	| "number" /* 数字字面量 */
	| "whitespace" /* 空白 (tokenizer 保留, 输出时忽略) */;

interface Token {
	kind: TokenKind;
	value: string;
}

/* ═══════════════════════════════════════════════════════════════
   Tokenizer
   ═══════════════════════════════════════════════════════════════ */

const isWordStart = (ch: string): boolean =>
	/[A-Za-z_]/.test(ch);
const isWordPart = (ch: string): boolean =>
	/[A-Za-z0-9_$.]/.test(ch);
const isDigit = (ch: string): boolean => ch >= "0" && ch <= "9";

/**
 * 把 SQL 拆分为 token 流
 *
 * 关键字暂存为 word, 后续 mergeCompound 阶段再做"GROUP BY"等组合识别
 */
const tokenize = (input: string): Token[] => {
	const tokens: Token[] = [];
	const len = input.length;
	let i = 0;

	while (i < len) {
		const ch = input[i];

		// 空白
		if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
			let j = i + 1;
			while (
				j < len &&
				(input[j] === " " ||
					input[j] === "\t" ||
					input[j] === "\n" ||
					input[j] === "\r")
			) {
				j++;
			}
			tokens.push({ kind: "whitespace", value: input.slice(i, j) });
			i = j;
			continue;
		}

		// 行注释 -- ...
		if (ch === "-" && input[i + 1] === "-") {
			let j = i + 2;
			while (j < len && input[j] !== "\n") j++;
			tokens.push({ kind: "comment", value: input.slice(i, j) });
			i = j;
			continue;
		}

		// 块注释 /* ... */
		if (ch === "/" && input[i + 1] === "*") {
			let j = i + 2;
			while (j < len && !(input[j] === "*" && input[j + 1] === "/")) j++;
			const stop = j < len ? j + 2 : len;
			tokens.push({ kind: "comment", value: input.slice(i, stop) });
			i = stop;
			continue;
		}

		// 字符串字面量 ' ... ' (内部 '' 视为转义引号)
		if (ch === "'" || ch === '"' || ch === "`") {
			const quote = ch;
			let j = i + 1;
			while (j < len) {
				if (input[j] === "\\" && j + 1 < len) {
					j += 2;
					continue;
				}
				if (input[j] === quote) {
					if (input[j + 1] === quote) {
						// 双写转义
						j += 2;
						continue;
					}
					j++;
					break;
				}
				j++;
			}
			tokens.push({ kind: "string", value: input.slice(i, j) });
			i = j;
			continue;
		}

		// 数字字面量
		if (isDigit(ch)) {
			let j = i + 1;
			while (j < len && (isDigit(input[j]) || input[j] === ".")) j++;
			tokens.push({ kind: "number", value: input.slice(i, j) });
			i = j;
			continue;
		}

		// 标识符 / 关键字
		if (isWordStart(ch)) {
			let j = i + 1;
			while (j < len && isWordPart(input[j])) j++;
			tokens.push({ kind: "word", value: input.slice(i, j) });
			i = j;
			continue;
		}

		// 多字符运算符 != <> <= >= == ||
		const two = input.slice(i, i + 2);
		if (two === "!=" || two === "<>" || two === "<=" || two === ">=" || two === "==" || two === "||") {
			tokens.push({ kind: "operator", value: two });
			i += 2;
			continue;
		}

		// 单字符运算符
		if ("=<>+-*/%".includes(ch)) {
			tokens.push({ kind: "operator", value: ch });
			i++;
			continue;
		}

		// 标点
		if ("(),;".includes(ch)) {
			tokens.push({ kind: "punct", value: ch });
			i++;
			continue;
		}

		// 其他字符 — 当作标点透传, 避免吞字符
		tokens.push({ kind: "punct", value: ch });
		i++;
	}

	return tokens;
};

/* ═══════════════════════════════════════════════════════════════
   组合关键字合并
   ═══════════════════════════════════════════════════════════════ */

/**
 * 合并相邻的组合关键字 (例如 GROUP BY / LEFT OUTER JOIN)
 *
 * 输入是去掉空白后的语义 token 流, 输出仍是 token 流, 但 word 可能被合并.
 */
const mergeCompound = (tokens: Token[]): Token[] => {
	// 按长度从长到短匹配, 先尝试 3 词组合, 再 2 词
	const COMPOUNDS: string[][] = [
		["LEFT", "OUTER", "JOIN"],
		["RIGHT", "OUTER", "JOIN"],
		["FULL", "OUTER", "JOIN"],
		["GROUP", "BY"],
		["ORDER", "BY"],
		["LEFT", "JOIN"],
		["RIGHT", "JOIN"],
		["INNER", "JOIN"],
		["OUTER", "JOIN"],
		["FULL", "JOIN"],
		["CROSS", "JOIN"],
		["IS", "NOT"],
		["NOT", "NULL"],
		["NOT", "IN"],
		["NOT", "LIKE"],
		["NOT", "BETWEEN"],
		["UNION", "ALL"],
	];

	const out: Token[] = [];
	let i = 0;
	while (i < tokens.length) {
		const t = tokens[i];
		if (t.kind === "word") {
			const upper = t.value.toUpperCase();
			let matched: string[] | null = null;
			for (const combo of COMPOUNDS) {
				if (combo[0] !== upper) continue;
				let ok = true;
				for (let k = 1; k < combo.length; k++) {
					const next = tokens[i + k];
					if (!next || next.kind !== "word") {
						ok = false;
						break;
					}
					if (next.value.toUpperCase() !== combo[k]) {
						ok = false;
						break;
					}
				}
				if (ok) {
					matched = combo;
					break;
				}
			}
			if (matched) {
				out.push({ kind: "word", value: matched.join(" ") });
				i += matched.length;
				continue;
			}
		}
		out.push(t);
		i++;
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   美化输出
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把单个 word token 渲染为最终字符串 (关键字大写化)
 */
const renderWord = (value: string): string => {
	const upper = value.toUpperCase();
	if (KEYWORDS.has(upper)) return upper;
	return value;
};

/**
 * 美化 SQL — 关键字大写 + 主子句换行 + 子句缩进
 *
 * @param input  SQL 源码
 * @param indent 子句缩进空格数 (默认 2)
 */
export const prettifySql = (input: string, indent = 2): string => {
	if (typeof input !== "string") {
		throw new TypeError("prettifySql 输入必须是字符串");
	}
	const trimmed = input.trim();
	if (trimmed.length === 0) return "";

	// 1. 切 token, 去空白, 合并组合关键字
	const raw = tokenize(trimmed).filter((t) => t.kind !== "whitespace");
	const tokens = mergeCompound(raw);

	const pad = " ".repeat(Math.max(0, indent));
	const out: string[] = [];
	// 当前行结构: 区分"主关键字行"与"内容行" — 主关键字独占一行,
	// 后续内容拼到下一条以 pad 开头的行
	let line = "";
	let lineIsMajor = false; // 当前 line 是否为主关键字行 (不允许追加内容)
	let parenDepth = 0;

	const flushLine = () => {
		if (line.length > 0) {
			out.push(line);
			line = "";
			lineIsMajor = false;
		}
	};

	/** 在内容行追加 token (会自动起新行 + 缩进) */
	const appendContent = (value: string, kind: TokenKind) => {
		if (lineIsMajor) {
			// 上一行是主关键字行 → 起新内容行
			flushLine();
			line = pad + value;
			return;
		}
		if (line.length === 0) {
			// 新内容行起始 (例如开头 / 注释之后) — 加缩进
			line = pad + value;
			return;
		}
		line = appendWithSpacing(line, value, kind, pad, false);
	};

	for (let idx = 0; idx < tokens.length; idx++) {
		const t = tokens[idx];

		// 关键字处理
		if (t.kind === "word") {
			const upper = t.value.toUpperCase();
			const rendered = renderWord(t.value);
			const isMajor = MAJOR_KEYWORDS.has(upper) || JOIN_KEYWORDS.has(upper);

			if (isMajor && parenDepth === 0) {
				// 主关键字 → 独占一行, 不缩进
				flushLine();
				line = rendered;
				lineIsMajor = true;
				continue;
			}

			// 普通 word — 拼接到内容行
			appendContent(rendered, t.kind);
			continue;
		}

		// 注释 — 单独一行, 保留原样
		if (t.kind === "comment") {
			flushLine();
			out.push(t.value);
			continue;
		}

		// 标点
		if (t.kind === "punct") {
			if (t.value === "(") {
				parenDepth++;
				appendContent(t.value, t.kind);
				continue;
			}
			if (t.value === ")") {
				parenDepth = Math.max(0, parenDepth - 1);
				appendContent(t.value, t.kind);
				continue;
			}
			if (t.value === ";") {
				appendContent(t.value, t.kind);
				flushLine();
				continue;
			}
			// 逗号 — 紧贴前一 token, 不在前面加空格
			appendContent(t.value, t.kind);
			continue;
		}

		// 运算符 / 数字 / 字符串 — 拼接到内容行
		appendContent(t.value, t.kind);
	}
	flushLine();

	// 去掉首尾可能的空行
	while (out.length > 0 && out[0].length === 0) out.shift();
	while (out.length > 0 && out[out.length - 1].length === 0) out.pop();
	return out.join("\n");
};

/**
 * 拼接 token 到当前行, 处理空格规则:
 * - 行首 → 不加空格
 * - 逗号 / 右括号 → 不在前面加空格
 * - 左括号: 紧贴前一 word (函数调用) / 否则带空格
 */
const appendWithSpacing = (
	line: string,
	value: string,
	_kind: TokenKind,
	_pad: string,
	_isFirstClauseToken: boolean,
): string => {
	if (line.length === 0) return value;
	if (value === "," || value === ")" || value === ";") {
		return line + value;
	}
	const lastCh = line[line.length - 1];
	if (lastCh === "(" || lastCh === " ") {
		return line + value;
	}
	if (value === "(") {
		// 函数调用: 上一字符是字母 / 数字 / _ / 反引号 → 紧贴
		if (/[A-Za-z0-9_`)\]]/.test(lastCh)) {
			return line + value;
		}
		return line + " " + value;
	}
	return line + " " + value;
};



/* ═══════════════════════════════════════════════════════════════
   压缩输出
   ═══════════════════════════════════════════════════════════════ */

/**
 * 压缩 SQL — 折叠所有空白为单个空格
 *
 * - 字符串 / 注释内容原样保留 (注释会被丢弃, 因为单行无法表达)
 * - 关键字保持原大小写不变 (压缩不做大写化)
 */
export const minifySql = (input: string): string => {
	if (typeof input !== "string") {
		throw new TypeError("minifySql 输入必须是字符串");
	}
	const trimmed = input.trim();
	if (trimmed.length === 0) return "";

	const tokens = tokenize(trimmed);
	const parts: string[] = [];
	for (const t of tokens) {
		if (t.kind === "whitespace") continue;
		// 行注释 / 块注释在压缩后无法保持语义, 直接丢弃
		if (t.kind === "comment") continue;
		parts.push(t.value);
	}

	// 拼接 — 标点紧贴, 其余空格分隔
	let out = "";
	for (const p of parts) {
		if (out.length === 0) {
			out = p;
			continue;
		}
		const lastCh = out[out.length - 1];
		if (p === "," || p === ")" || p === ";") {
			out += p;
			continue;
		}
		if (lastCh === "(") {
			out += p;
			continue;
		}
		if (p === "(" && /[A-Za-z0-9_`)\]]/.test(lastCh)) {
			out += p;
			continue;
		}
		out += " " + p;
	}
	return out;
};
