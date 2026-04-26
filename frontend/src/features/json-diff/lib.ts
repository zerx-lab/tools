/**
 * json-diff/lib.ts — JSON 结构化对比
 *
 * 设计要点:
 * - 递归比较两个 JSON 值, 输出扁平的 DiffEntry 列表
 * - path 使用点号 + 中括号语法 (例如 "users[0].name"), 根级别为 "$"
 * - 状态:
 *   - equal:   两侧完全相同
 *   - added:   仅 right 存在
 *   - removed: 仅 left 存在
 *   - changed: 两侧都存在但不相等 (含类型不同 / 原始值不同)
 * - 对象按键集合并集遍历, 数组按下标 (取较长一侧长度) 遍历
 * - 原始值与不同类型直接整体记录, 不再下钻
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 单条差异的状态 */
export type DiffStatus = "equal" | "added" | "removed" | "changed";

/** 单条差异条目 */
export interface DiffEntry {
	/** 路径, 形如 "$" / "$.name" / "$.list[0].id" */
	path: string;
	status: DiffStatus;
	left?: unknown;
	right?: unknown;
}

/* ═══════════════════════════════════════════════════════════════
   工具
   ═══════════════════════════════════════════════════════════════ */

/** 判断是否为"普通对象" (排除 null / Array / Date 等) */
const isPlainObject = (v: unknown): v is Record<string, unknown> => {
	return (
		typeof v === "object" &&
		v !== null &&
		!Array.isArray(v) &&
		Object.getPrototypeOf(v) !== null
	);
};

/**
 * 拼接子路径
 *
 * - 数组下标使用中括号: "$.list[0]"
 * - 对象属性使用点号: "$.name"
 * - 不合法 JS 标识符的 key 使用中括号 + 字符串: '$["a-b"]'
 */
const joinPath = (
	parent: string,
	key: string | number,
): string => {
	if (typeof key === "number") {
		return `${parent}[${key}]`;
	}
	if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)) {
		return parent === "$" ? `$.${key}` : `${parent}.${key}`;
	}
	return `${parent}[${JSON.stringify(key)}]`;
};

/** 深度相等判断, 用于把 equal 项折叠为单条 */
const deepEqual = (a: unknown, b: unknown): boolean => {
	if (Object.is(a, b)) return true;
	if (typeof a !== typeof b) return false;
	if (a === null || b === null) return a === b;
	if (Array.isArray(a) && Array.isArray(b)) {
		if (a.length !== b.length) return false;
		for (let i = 0; i < a.length; i++) {
			if (!deepEqual(a[i], b[i])) return false;
		}
		return true;
	}
	if (isPlainObject(a) && isPlainObject(b)) {
		const ka = Object.keys(a);
		const kb = Object.keys(b);
		if (ka.length !== kb.length) return false;
		for (const k of ka) {
			if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
			if (!deepEqual(a[k], b[k])) return false;
		}
		return true;
	}
	return false;
};

/* ═══════════════════════════════════════════════════════════════
   主接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 递归对比两个 JSON 值, 返回扁平的差异列表
 *
 * @param a    左侧值
 * @param b    右侧值
 * @param path 起始路径, 默认 "$"
 *
 * @example
 *   diffJson({ a: 1 }, { a: 2 })
 *   // [{ path: "$.a", status: "changed", left: 1, right: 2 }]
 */
export const diffJson = (
	a: unknown,
	b: unknown,
	path: string = "$",
): DiffEntry[] => {
	// 完全相同 → 单条 equal
	if (deepEqual(a, b)) {
		return [{ path, status: "equal", left: a, right: b }];
	}

	// 数组 vs 数组
	if (Array.isArray(a) && Array.isArray(b)) {
		const out: DiffEntry[] = [];
		const len = Math.max(a.length, b.length);
		for (let i = 0; i < len; i++) {
			const subPath = joinPath(path, i);
			const inA = i < a.length;
			const inB = i < b.length;
			if (inA && inB) {
				out.push(...diffJson(a[i], b[i], subPath));
			} else if (inA) {
				out.push({ path: subPath, status: "removed", left: a[i] });
			} else {
				out.push({ path: subPath, status: "added", right: b[i] });
			}
		}
		return out;
	}

	// 对象 vs 对象
	if (isPlainObject(a) && isPlainObject(b)) {
		const out: DiffEntry[] = [];
		const keys = new Set<string>([...Object.keys(a), ...Object.keys(b)]);
		// 排序保证输出稳定
		const sorted = Array.from(keys).sort();
		for (const k of sorted) {
			const subPath = joinPath(path, k);
			const hasA = Object.prototype.hasOwnProperty.call(a, k);
			const hasB = Object.prototype.hasOwnProperty.call(b, k);
			if (hasA && hasB) {
				out.push(...diffJson(a[k], b[k], subPath));
			} else if (hasA) {
				out.push({ path: subPath, status: "removed", left: a[k] });
			} else {
				out.push({ path: subPath, status: "added", right: b[k] });
			}
		}
		return out;
	}

	// 类型不同 / 原始值不同 → changed
	return [{ path, status: "changed", left: a, right: b }];
};

/**
 * 接收两段 JSON 字符串, 解析后做 diff
 *
 * 任一侧解析失败时抛错, 由调用方决定如何展示.
 */
export const diffJsonText = (left: string, right: string): DiffEntry[] => {
	let a: unknown;
	let b: unknown;
	try {
		a = JSON.parse(left);
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		throw new Error(`左侧 JSON 解析失败: ${msg}`);
	}
	try {
		b = JSON.parse(right);
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		throw new Error(`右侧 JSON 解析失败: ${msg}`);
	}
	return diffJson(a, b);
};
