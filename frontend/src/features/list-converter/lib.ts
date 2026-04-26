/**
 * list-converter/lib.ts — 列表转换 (去重 / 排序 / 拼接 / 反转)
 *
 * 设计要点:
 * - 输入: 多行文本 (按 \n / \r\n 拆行)
 * - 处理顺序 (固定): trim → removeEmpty → 大小写 → unique → sort → reverse
 *   这个顺序保证 unique/sort 看到的是规范化后的字符串, reverse 永远在最后
 * - sort 模式:
 *     none     — 保持原顺序 (但 unique 仍可能改变重复项的位置)
 *     asc      — 字典序升序
 *     desc     — 字典序降序
 *     natural  — 自然序 (用 String.localeCompare numeric: true)
 * - 大小写转换: lowercase 与 uppercase 互斥, 同时启用时优先 lowercase
 *
 * @example
 *   transformList("c\nA\nb\nA\n", { trim: true, unique: true, sort: "asc" })
 *   // → ["A", "b", "c"]
 */
/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface ListOpts {
	/** 每行 trim (默认 false) */
	trim?: boolean;
	/** 移除空行 (trim 之后判定; 默认 false) */
	removeEmpty?: boolean;
	/** 去重 (按规范化后字符串完全相等; 默认 false) */
	unique?: boolean;
	/** 排序模式 (默认 "none") */
	sort?: "none" | "asc" | "desc" | "natural";
	/** 排序后再整体反转 (默认 false) */
	reverse?: boolean;
	/** 转小写 (默认 false; 与 uppercase 互斥, 优先级更高) */
	lowercase?: boolean;
	/** 转大写 (默认 false) */
	uppercase?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把多行字符串按选项处理为字符串数组
 *
 * 处理顺序:
 *   1. 按 \r?\n 拆行
 *   2. trim (可选)
 *   3. removeEmpty (可选, 仅去除空字符串行)
 *   4. lowercase / uppercase (可选, lowercase 优先)
 *   5. unique (可选, 保留首次出现位置)
 *   6. sort (可选)
 *   7. reverse (可选)
 *
 * 永不抛错; 输入为非字符串时按空串处理.
 */
export const transformList = (
	input: string,
	opts: ListOpts = {},
): string[] => {
	if (typeof input !== "string") return [];

	// 1) 拆行 — 兼容 \r\n / \n / 单 \r
	let lines = input.split(/\r\n|\r|\n/);

	// 2) trim
	if (opts.trim) {
		lines = lines.map((l) => l.trim());
	}

	// 3) removeEmpty
	if (opts.removeEmpty) {
		lines = lines.filter((l) => l.length > 0);
	}

	// 4) 大小写 (lowercase 优先, 与 uppercase 互斥)
	if (opts.lowercase) {
		lines = lines.map((l) => l.toLowerCase());
	} else if (opts.uppercase) {
		lines = lines.map((l) => l.toUpperCase());
	}

	// 5) unique — 保留首次出现位置
	if (opts.unique) {
		const seen = new Set<string>();
		const out: string[] = [];
		for (const l of lines) {
			if (!seen.has(l)) {
				seen.add(l);
				out.push(l);
			}
		}
		lines = out;
	}

	// 6) sort
	const mode = opts.sort ?? "none";
	if (mode === "asc") {
		lines = [...lines].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
	} else if (mode === "desc") {
		lines = [...lines].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
	} else if (mode === "natural") {
		// 自然序: "item2" < "item10" (数字按值比较)
		lines = [...lines].sort((a, b) =>
			a.localeCompare(b, undefined, { numeric: true }),
		);
	}

	// 7) reverse
	if (opts.reverse) {
		lines = [...lines].reverse();
	}

	return lines;
};
