/**
 * xml-formatter/lib.ts — XML 格式化 / 压缩
 *
 * 设计要点:
 * - 自实现简单 tokenizer, 不依赖第三方解析器, 行为可预测
 * - 识别五类 token:
 *   - <!--…-->         注释
 *   - <![CDATA[…]]>    CDATA 段
 *   - <?…?>            处理指令 (例如 XML 声明)
 *   - <!…>             文档类型声明 / 其他 SGML 声明
 *   - <…>              开始标签 / 结束标签 / 自闭合标签
 *   - 其余文本节点
 * - format: 按嵌套深度缩进; 自闭合 / 处理指令 / 注释 / DOCTYPE 不增减深度
 *   纯空白文本节点丢弃, 含可见字符的文本节点原样保留 (与同级标签同行或单独一行)
 * - minify: 仅去除"标签之间"的空白, 标签内部文本节点完整保留
 */

/* ═══════════════════════════════════════════════════════════════
   Token 模型
   ═══════════════════════════════════════════════════════════════ */

type TokenKind =
	| "open" /* <foo …>           */
	| "close" /* </foo>            */
	| "self" /* <foo … />          */
	| "text" /* 普通文本节点        */
	| "comment" /* <!-- … -->        */
	| "cdata" /* <![CDATA[ … ]]>   */
	| "pi" /* <? … ?>            */
	| "decl" /* <!DOCTYPE …> 等    */;

interface Token {
	kind: TokenKind;
	/** 原始字符串 (含尖括号 / 注释包裹等) */
	raw: string;
}

/* ═══════════════════════════════════════════════════════════════
   Tokenizer
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把 XML 字符串切成 token 数组
 *
 * 不严格校验语法, 仅按尖括号定位边界:
 * - 遇到 "<" 进入标签态, 找匹配的 ">" 收尾
 * - 注释 / CDATA / 处理指令需要找对应的特殊收尾标记
 * - 其余视为文本
 */
const tokenize = (input: string): Token[] => {
	const tokens: Token[] = [];
	const len = input.length;
	let i = 0;

	while (i < len) {
		if (input[i] === "<") {
			// 注释: <!-- … -->
			if (input.startsWith("<!--", i)) {
				const end = input.indexOf("-->", i + 4);
				const stop = end < 0 ? len : end + 3;
				tokens.push({ kind: "comment", raw: input.slice(i, stop) });
				i = stop;
				continue;
			}
			// CDATA: <![CDATA[ … ]]>
			if (input.startsWith("<![CDATA[", i)) {
				const end = input.indexOf("]]>", i + 9);
				const stop = end < 0 ? len : end + 3;
				tokens.push({ kind: "cdata", raw: input.slice(i, stop) });
				i = stop;
				continue;
			}
			// 处理指令: <? … ?>
			if (input.startsWith("<?", i)) {
				const end = input.indexOf("?>", i + 2);
				const stop = end < 0 ? len : end + 2;
				tokens.push({ kind: "pi", raw: input.slice(i, stop) });
				i = stop;
				continue;
			}
			// 文档类型声明 / 其他 <! …>
			if (input.startsWith("<!", i)) {
				const end = input.indexOf(">", i + 2);
				const stop = end < 0 ? len : end + 1;
				tokens.push({ kind: "decl", raw: input.slice(i, stop) });
				i = stop;
				continue;
			}
			// 普通标签
			const end = findTagEnd(input, i);
			const stop = end < 0 ? len : end + 1;
			const raw = input.slice(i, stop);
			let kind: TokenKind;
			if (raw.startsWith("</")) {
				kind = "close";
			} else if (raw.endsWith("/>")) {
				kind = "self";
			} else {
				kind = "open";
			}
			tokens.push({ kind, raw });
			i = stop;
			continue;
		}
		// 文本节点: 收集到下一个 "<" 之前
		const next = input.indexOf("<", i);
		const stop = next < 0 ? len : next;
		const text = input.slice(i, stop);
		tokens.push({ kind: "text", raw: text });
		i = stop;
	}

	return tokens;
};

/**
 * 找到标签的结束位置 (匹配 ">"), 跳过引号内的 ">"
 *
 * 返回 ">" 字符的下标; 找不到时返回 -1
 */
const findTagEnd = (input: string, start: number): number => {
	const len = input.length;
	let i = start + 1;
	let quote: '"' | "'" | null = null;
	while (i < len) {
		const ch = input[i];
		if (quote) {
			if (ch === quote) quote = null;
			i++;
			continue;
		}
		if (ch === '"' || ch === "'") {
			quote = ch;
			i++;
			continue;
		}
		if (ch === ">") return i;
		i++;
	}
	return -1;
};

/* ═══════════════════════════════════════════════════════════════
   格式化
   ═══════════════════════════════════════════════════════════════ */

/**
 * 格式化 XML — 按嵌套深度缩进
 *
 * @param input  XML 源码
 * @param indent 缩进空格数 (默认 2)
 *
 * 行为:
 * - 纯空白的文本 token 丢弃
 * - 含可见字符的文本节点单独一行 (使用当前深度缩进)
 * - 自闭合 / 注释 / CDATA / 处理指令 / DOCTYPE 不影响深度
 */
export const formatXml = (input: string, indent = 2): string => {
	if (typeof input !== "string") {
		throw new TypeError("formatXml 输入必须是字符串");
	}
	const trimmed = input.trim();
	if (trimmed.length === 0) return "";

	const tokens = tokenize(trimmed);
	const pad = " ".repeat(Math.max(0, indent));
	const out: string[] = [];
	let depth = 0;

	for (const tok of tokens) {
		switch (tok.kind) {
			case "text": {
				const t = tok.raw.trim();
				if (t.length === 0) break;
				out.push(pad.repeat(depth) + t);
				break;
			}
			case "close": {
				depth = Math.max(0, depth - 1);
				out.push(pad.repeat(depth) + tok.raw);
				break;
			}
			case "open": {
				out.push(pad.repeat(depth) + tok.raw);
				depth++;
				break;
			}
			case "self":
			case "comment":
			case "cdata":
			case "pi":
			case "decl": {
				out.push(pad.repeat(depth) + tok.raw);
				break;
			}
		}
	}

	return out.join("\n");
};

/* ═══════════════════════════════════════════════════════════════
   压缩
   ═══════════════════════════════════════════════════════════════ */

/**
 * 压缩 XML — 去除"标签之间"的空白
 *
 * 行为:
 * - 纯空白的文本 token 丢弃
 * - 含可见字符的文本节点保留 (空白原样, 不做内部压缩)
 * - 标签 / 注释 / CDATA 等原样输出, 之间不插入分隔符
 */
export const minifyXml = (input: string): string => {
	if (typeof input !== "string") {
		throw new TypeError("minifyXml 输入必须是字符串");
	}
	const trimmed = input.trim();
	if (trimmed.length === 0) return "";

	const tokens = tokenize(trimmed);
	const out: string[] = [];
	for (const tok of tokens) {
		if (tok.kind === "text") {
			// 去除标签间的纯空白文本节点
			const t = tok.raw.trim();
			if (t.length === 0) continue;
			// 文本节点保留可见内容, 但去除首尾空白
			// (文本节点内部的空白原样保留, 例如 "hello world")
			out.push(t);
			continue;
		}
		out.push(tok.raw);
	}
	return out.join("");
};
