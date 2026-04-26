/**
 * regex-tester/lib.ts — 正则表达式实时测试
 *
 * 设计要点:
 * - 输入: pattern (字符串) + flags (字符串) + text (字符串)
 * - 内部自动确保 flags 含 "g" (用于遍历所有匹配); 用户传入的其它 flags 保留
 * - 输出: ok / error / matches[]
 *     每个 match 含 match (匹配文本) / index (起始位置) / groups (位置捕获组数组) /
 *     namedGroups (命名捕获组键值对)
 * - 防无限循环: 最多收集 1000 个 match; 零宽匹配 (lastIndex 不前进) 时手动 +1 跳出
 * - testRegex 永不抛错, 失败时返回 ok: false + error
 */
/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface RegexMatch {
	/** 匹配到的整段文本 (相当于 match[0]) */
	match: string;
	/** 匹配起始位置 (在 text 中的 0-based 索引) */
	index: number;
	/** 位置捕获组 (与正则中 (..) 出现顺序对应); 未匹配时该组为空字符串 */
	groups: string[];
	/** 命名捕获组 (例如 (?<name>...)); 无则为空对象 */
	namedGroups: Record<string, string>;
}

export interface RegexResult {
	/** 正则编译是否成功 */
	ok: boolean;
	/** 错误信息 (ok=false 时填充) */
	error?: string;
	/** 匹配列表 (ok=true 时填充, 最多 1000 项) */
	matches: RegexMatch[];
}

/** 防无限循环的最大匹配数 */
const MAX_MATCHES = 1000;

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 测试正则表达式, 返回结构化结果 (永不抛错)
 *
 * 行为:
 * - flags 自动加 "g" (避免无限循环要保护); 传入的 "g" 不会重复
 * - pattern 编译失败 → ok: false + error
 * - text 为空 → ok: true + matches=[]
 * - 收集到 MAX_MATCHES 后强制截断, 不抛错
 *
 * @example
 *   testRegex("\\d+", "g", "abc 123 def 456")
 *   // → { ok: true, matches: [{ match: "123", index: 4, groups: [], namedGroups: {} }, ...] }
 */
export const testRegex = (
	pattern: string,
	flags: string,
	text: string,
): RegexResult => {
	if (typeof pattern !== "string") {
		return { ok: false, error: "pattern 必须是字符串", matches: [] };
	}
	if (typeof flags !== "string") {
		return { ok: false, error: "flags 必须是字符串", matches: [] };
	}
	if (typeof text !== "string") {
		return { ok: false, error: "text 必须是字符串", matches: [] };
	}

	// 1) flags 规范化: 必须含 g, 去重
	const normalizedFlags = ensureGlobal(flags);
	let re: RegExp;
	try {
		re = new RegExp(pattern, normalizedFlags);
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
			matches: [],
		};
	}

	// 2) 空 pattern → 直接返回空结果 (避免每个位置都匹配空串导致刷屏)
	if (pattern.length === 0) {
		return { ok: true, matches: [] };
	}

	// 3) 遍历匹配
	const matches: RegexMatch[] = [];
	if (text.length === 0) {
		return { ok: true, matches };
	}

	let m: RegExpExecArray | null;
	while ((m = re.exec(text)) !== null) {
		const groupsArr: string[] = [];
		// m 索引 0 是整段, 1.. 是各位置捕获组
		for (let i = 1; i < m.length; i++) {
			groupsArr.push(m[i] ?? "");
		}
		const named: Record<string, string> = {};
		if (m.groups) {
			for (const k of Object.keys(m.groups)) {
				named[k] = m.groups[k] ?? "";
			}
		}
		matches.push({
			match: m[0],
			index: m.index,
			groups: groupsArr,
			namedGroups: named,
		});
		// 防无限循环: 零宽匹配时手动推进 lastIndex
		if (m.index === re.lastIndex) {
			re.lastIndex++;
		}
		// 截断保护
		if (matches.length >= MAX_MATCHES) break;
	}

	return { ok: true, matches };
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 确保 flags 字符串含 "g", 同时去除重复字符
 *
 * @example
 *   ensureGlobal("")     // "g"
 *   ensureGlobal("i")    // "gi"
 *   ensureGlobal("gi")   // "gi"
 *   ensureGlobal("ggi")  // "gi"
 */
const ensureGlobal = (flags: string): string => {
	const seen = new Set<string>();
	let out = "";
	for (const ch of flags) {
		if (!seen.has(ch)) {
			seen.add(ch);
			out += ch;
		}
	}
	if (!seen.has("g")) {
		out = `g${out}`;
	}
	return out;
};
