/**
 * text-diff/lib — 基于 LCS 的逐行文本 diff
 *
 * 设计要点:
 * - 自实现 LCS (最长公共子序列) 算法, 不依赖任何 npm 包
 * - 输出按"两版本拼接顺序"线性排列, 便于左右对照渲染
 *   - equal:   两侧都有, 同时附 left / right 行号
 *   - removed: 仅左侧有, 附 left 行号
 *   - added:   仅右侧有, 附 right 行号
 * - 行号一律 1-based, 与编辑器 / 终端 diff 输出一致
 *
 * 复杂度: O(m*n) 时间 / 空间. 对于 UI 场景的常规文本 (< 数千行)
 * 完全够用; 想处理巨型输入应改用 Myers diff, 但 Myers 实现复杂度
 * 与可读性都更高, 这里取舍为可维护性优先.
 *
 * 注意: 输入会按 \n 切分; \r\n 与 \r 会被先归一化为 \n, 避免
 * Windows / Mac 换行风格混用导致整段 diff 失真.
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** diff 操作类型 */
export type DiffOp = "equal" | "added" | "removed";

/** diff 结果中的一行 */
export interface DiffLine {
	/** 操作类型 */
	op: DiffOp;
	/** 该行文本 (不含末尾 \n) */
	text: string;
	/** 原文 (a) 行号, 1-based — equal / removed 行有 */
	left?: number;
	/** 新文 (b) 行号, 1-based — equal / added 行有 */
	right?: number;
}

/* ═══════════════════════════════════════════════════════════════
   工具函数
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字符串切成行数组
 *
 * 先归一化换行风格 (\r\n / \r → \n), 再按 \n 拆分.
 * 末尾若有空字符串 (来自结尾的 \n), 不删除 — 因为对 diff
 * 来说"末尾是否带换行"也是一种差异.
 */
const toLines = (s: string): string[] => {
	if (typeof s !== "string") return [];
	if (s.length === 0) return [];
	const normalized = s.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
	return normalized.split("\n");
};

/* ═══════════════════════════════════════════════════════════════
   LCS 表构建
   ═══════════════════════════════════════════════════════════════ */

/**
 * 构建 LCS 长度表
 *
 * dp[i][j] = a[0..i) 与 b[0..j) 的 LCS 长度
 *
 * 经典动态规划:
 *   if a[i-1] === b[j-1]: dp[i][j] = dp[i-1][j-1] + 1
 *   else: dp[i][j] = max(dp[i-1][j], dp[i][j-1])
 */
const buildLcsTable = (a: string[], b: string[]): number[][] => {
	const m = a.length;
	const n = b.length;
	// 用一维数组模拟二维, 避免逐行 new Array 的额外开销
	const dp: number[][] = new Array(m + 1);
	for (let i = 0; i <= m; i++) {
		dp[i] = new Array(n + 1).fill(0);
	}
	for (let i = 1; i <= m; i++) {
		const ai = a[i - 1];
		for (let j = 1; j <= n; j++) {
			if (ai === b[j - 1]) {
				dp[i][j] = dp[i - 1][j - 1] + 1;
			} else {
				const up = dp[i - 1][j];
				const left = dp[i][j - 1];
				dp[i][j] = up >= left ? up : left;
			}
		}
	}
	return dp;
};

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 逐行 diff 两段文本
 *
 * 返回的 DiffLine 数组按"a 与 b 的合并阅读顺序"排列:
 * - 相同行 (equal) 出现一次, 同时携带两侧行号
 * - 删除行 (removed) 紧跟在它"应当出现"的位置
 * - 新增行 (added) 紧跟在它"应当出现"的位置
 *
 * 这种顺序天然对应 unified diff 的展示风格, 也方便上层做
 * 行内并排渲染 (inline diff).
 *
 * @example
 *   diffLines("a\nb\nc", "a\nx\nc")
 *   // [
 *   //   { op:"equal",   text:"a", left:1, right:1 },
 *   //   { op:"removed", text:"b", left:2 },
 *   //   { op:"added",   text:"x", right:2 },
 *   //   { op:"equal",   text:"c", left:3, right:3 },
 *   // ]
 */
export const diffLines = (a: string, b: string): DiffLine[] => {
	const A = toLines(a);
	const B = toLines(b);

	// 边界优化: 任意一侧为空, 直接全 add / 全 remove, 避免无谓建表
	if (A.length === 0 && B.length === 0) return [];
	if (A.length === 0) {
		return B.map((text, i) => ({ op: "added" as const, text, right: i + 1 }));
	}
	if (B.length === 0) {
		return A.map((text, i) => ({ op: "removed" as const, text, left: i + 1 }));
	}

	const dp = buildLcsTable(A, B);

	// 反向回溯, 同时构造结果 (注意结果是反序, 最后整体反转)
	const out: DiffLine[] = [];
	let i = A.length;
	let j = B.length;
	while (i > 0 || j > 0) {
		if (i > 0 && j > 0 && A[i - 1] === B[j - 1]) {
			out.push({
				op: "equal",
				text: A[i - 1],
				left: i,
				right: j,
			});
			i--;
			j--;
		} else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
			out.push({ op: "added", text: B[j - 1], right: j });
			j--;
		} else if (i > 0) {
			out.push({ op: "removed", text: A[i - 1], left: i });
			i--;
		} else {
			// 理论不可达 — i 与 j 都为 0 时循环已退出
			break;
		}
	}

	return out.reverse();
};
