/**
 * chmod/lib.ts — Unix 权限位互转
 *
 * 设计要点:
 * - 支持三类参与者: user (u) / group (g) / other (o), 每类 3 个权限位 r/w/x
 * - 额外特殊位: setuid (4000) / setgid (2000) / sticky (1000)
 * - 三种表示互转:
 *     1. 数字: "755" 或 "0755" 或 "4755" (4 位时首位为特殊位)
 *     2. 结构化: ChmodValue (对象形式)
 *     3. 符号: "rwxr-xr-x" (9 字符) 或带特殊位 "rwsr-xr-x" / "rwxr-sr-t"
 *
 * 符号位与特殊位的复合表示规则 (与 ls -l 一致):
 *   - x + setuid 时显示 "s"; 无 x 时显示 "S" (保留特殊位但不可执行)
 *   - x + setgid 时显示 "s"; 无 x 时显示 "S"
 *   - x + sticky 时显示 "t"; 无 x 时显示 "T"
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface ChmodPerm {
	read: boolean;
	write: boolean;
	exec: boolean;
}

export interface ChmodValue {
	user: ChmodPerm;
	group: ChmodPerm;
	other: ChmodPerm;
	setuid?: boolean;
	setgid?: boolean;
	sticky?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   数字 ↔ 结构化
   ═══════════════════════════════════════════════════════════════ */

/**
 * 八进制字符串 → ChmodValue
 *
 * 支持:
 * - "755"   → 三段, 无特殊位
 * - "0755"  → 前导 0 (传统八进制写法), 等价 "755"
 * - "4755"  → 4 位, 首位为特殊位 (4=setuid / 2=setgid / 1=sticky 可叠加)
 *
 * 失败抛错 (含原因).
 */
export const octalToChmod = (octal: string): ChmodValue => {
	if (typeof octal !== "string") {
		throw new TypeError("octalToChmod 输入必须是字符串");
	}
	let s = octal.trim();
	if (s.length === 0) {
		throw new Error("权限数字不能为空");
	}
	// 剥离单一的前导 0 (传统写法), 但保留 4 位形式 (4755 / 2755)
	if (s.length === 4 && s.startsWith("0")) {
		// "0755" → "755"
		s = s.slice(1);
	}
	if (!/^[0-7]{3,4}$/.test(s)) {
		throw new Error(
			`非法权限数字: "${octal}", 必须是 3 或 4 位 0-7 之间的八进制`,
		);
	}
	let special = 0;
	let body = s;
	if (s.length === 4) {
		special = Number.parseInt(s[0], 8);
		body = s.slice(1);
	}
	const u = digitToPerm(Number.parseInt(body[0], 8));
	const g = digitToPerm(Number.parseInt(body[1], 8));
	const o = digitToPerm(Number.parseInt(body[2], 8));
	return {
		user: u,
		group: g,
		other: o,
		setuid: (special & 4) !== 0,
		setgid: (special & 2) !== 0,
		sticky: (special & 1) !== 0,
	};
};

/**
 * ChmodValue → 4 位八进制字符串 (首位为特殊位)
 *
 * @example
 *   chmodToOctal({ user: rwx, group: rx, other: rx })       // "0755"
 *   chmodToOctal({ ..., setuid: true })                     // "4755"
 */
export const chmodToOctal = (value: ChmodValue): string => {
	assertValue(value);
	const special =
		(value.setuid ? 4 : 0) +
		(value.setgid ? 2 : 0) +
		(value.sticky ? 1 : 0);
	const u = permToDigit(value.user);
	const g = permToDigit(value.group);
	const o = permToDigit(value.other);
	return `${special}${u}${g}${o}`;
};

/* ═══════════════════════════════════════════════════════════════
   符号 ↔ 结构化
   ═══════════════════════════════════════════════════════════════ */

/**
 * ChmodValue → 9 字符符号串
 *
 * @example
 *   chmodToSymbolic({ rwx, rx, rx })                  // "rwxr-xr-x"
 *   chmodToSymbolic({ rwx, rx, rx, setuid: true })    // "rwsr-xr-x"
 *   chmodToSymbolic({ rw_, rx, rx, setuid: true })    // "rwSr-xr-x"
 */
export const chmodToSymbolic = (value: ChmodValue): string => {
	assertValue(value);
	const u = permToTriad(value.user, "u", value.setuid ?? false);
	const g = permToTriad(value.group, "g", value.setgid ?? false);
	const o = permToTriad(value.other, "o", value.sticky ?? false);
	return u + g + o;
};

/**
 * 9 字符符号串 → ChmodValue
 *
 * 容忍前导文件类型字符 (例如 ls -l 的 "-rwxr-xr-x" / "drwxr-xr-x"),
 * 自动剥离开头的非 r/w/x/s/S/t/T/- 字符.
 */
export const symbolicToChmod = (symbolic: string): ChmodValue => {
	if (typeof symbolic !== "string") {
		throw new TypeError("symbolicToChmod 输入必须是字符串");
	}
	let s = symbolic.trim();
	// 容忍 "-rwxr-xr-x" / "drwxr-xr-x" 形式, 剥离前导的文件类型字符
	if (s.length === 10) {
		s = s.slice(1);
	}
	if (s.length !== 9) {
		throw new Error(
			`非法符号串: "${symbolic}", 必须是 9 字符 (或带前导类型字符的 10 字符)`,
		);
	}
	const u = triadToPerm(s.slice(0, 3), "u");
	const g = triadToPerm(s.slice(3, 6), "g");
	const o = triadToPerm(s.slice(6, 9), "o");
	return {
		user: u.perm,
		group: g.perm,
		other: o.perm,
		setuid: u.special,
		setgid: g.special,
		sticky: o.special,
	};
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 0-7 数字 → ChmodPerm
 *
 * 位映射: r=4, w=2, x=1
 */
const digitToPerm = (n: number): ChmodPerm => {
	if (!Number.isInteger(n) || n < 0 || n > 7) {
		throw new Error(`权限段数字必须是 0-7, 收到 ${n}`);
	}
	return {
		read: (n & 4) !== 0,
		write: (n & 2) !== 0,
		exec: (n & 1) !== 0,
	};
};

/**
 * ChmodPerm → 0-7 数字
 */
const permToDigit = (p: ChmodPerm): number => {
	return (p.read ? 4 : 0) + (p.write ? 2 : 0) + (p.exec ? 1 : 0);
};

/**
 * ChmodPerm → 3 字符符号 (含特殊位 s/S/t/T 的复合表示)
 *
 * @param who "u" / "g" / "o" — 决定特殊位字符 (sticky 仅 other 段)
 * @param special 是否有对应特殊位 (setuid/setgid/sticky)
 */
const permToTriad = (
	p: ChmodPerm,
	who: "u" | "g" | "o",
	special: boolean,
): string => {
	const r = p.read ? "r" : "-";
	const w = p.write ? "w" : "-";
	let x: string;
	if (special) {
		// sticky 用 t/T, setuid/setgid 用 s/S
		const lower = who === "o" ? "t" : "s";
		const upper = who === "o" ? "T" : "S";
		x = p.exec ? lower : upper;
	} else {
		x = p.exec ? "x" : "-";
	}
	return r + w + x;
};

/**
 * 3 字符符号 → ChmodPerm + 特殊位
 *
 * 对位置 [2] (执行位) 进行特殊位识别:
 *   "s" → exec + special
 *   "S" → !exec + special
 *   "t" → exec + special (仅 other)
 *   "T" → !exec + special (仅 other)
 */
const triadToPerm = (
	triad: string,
	who: "u" | "g" | "o",
): { perm: ChmodPerm; special: boolean } => {
	if (triad.length !== 3) {
		throw new Error(`段必须是 3 字符, 收到 "${triad}"`);
	}
	const c0 = triad[0];
	const c1 = triad[1];
	const c2 = triad[2];

	if (c0 !== "r" && c0 !== "-") {
		throw new Error(`段 ${who} 第 1 位必须是 'r' 或 '-', 收到 '${c0}'`);
	}
	if (c1 !== "w" && c1 !== "-") {
		throw new Error(`段 ${who} 第 2 位必须是 'w' 或 '-', 收到 '${c1}'`);
	}

	const read = c0 === "r";
	const write = c1 === "w";

	let exec = false;
	let special = false;
	const allowedSpecialLower = who === "o" ? "t" : "s";
	const allowedSpecialUpper = who === "o" ? "T" : "S";

	if (c2 === "x") {
		exec = true;
	} else if (c2 === "-") {
		exec = false;
	} else if (c2 === allowedSpecialLower) {
		exec = true;
		special = true;
	} else if (c2 === allowedSpecialUpper) {
		exec = false;
		special = true;
	} else {
		throw new Error(
			`段 ${who} 第 3 位非法: '${c2}', 期望 'x'/'-'/'${allowedSpecialLower}'/'${allowedSpecialUpper}'`,
		);
	}

	return {
		perm: { read, write, exec },
		special,
	};
};

/**
 * 校验 ChmodValue 结构合法
 */
const assertValue = (v: ChmodValue): void => {
	if (!v || typeof v !== "object") {
		throw new TypeError("ChmodValue 必须是对象");
	}
	for (const k of ["user", "group", "other"] as const) {
		const p = v[k];
		if (
			!p ||
			typeof p.read !== "boolean" ||
			typeof p.write !== "boolean" ||
			typeof p.exec !== "boolean"
		) {
			throw new TypeError(`ChmodValue.${k} 必须含 read/write/exec 三个 boolean`);
		}
	}
};
