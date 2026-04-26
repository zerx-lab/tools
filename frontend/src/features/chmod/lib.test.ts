/**
 * chmod/lib.test.ts — Unix 权限位互转测试
 *
 * 覆盖:
 * - 数字 ↔ 结构化 ↔ 符号 三向互转
 * - 边界: 000, 777, 4755 (setuid), 2755 (setgid), 1755 (sticky), 7777
 * - 特殊位的 s/S/t/T 复合表示
 * - 异常: 非法数字 / 非法符号串
 */

import { describe, it, expect } from "vitest";
import {
	octalToChmod,
	chmodToOctal,
	chmodToSymbolic,
	symbolicToChmod,
	type ChmodValue,
} from "./lib";

/** 构造 ChmodPerm 的小帮手 */
const p = (read: boolean, write: boolean, exec: boolean) => ({
	read,
	write,
	exec,
});

describe("octalToChmod — 基础解析", () => {
	it("755 → rwxr-xr-x 结构", () => {
		const v = octalToChmod("755");
		expect(v.user).toEqual(p(true, true, true));
		expect(v.group).toEqual(p(true, false, true));
		expect(v.other).toEqual(p(true, false, true));
		expect(v.setuid).toBe(false);
		expect(v.setgid).toBe(false);
		expect(v.sticky).toBe(false);
	});

	it("0755 (前导 0) 等价 755", () => {
		const a = octalToChmod("0755");
		const b = octalToChmod("755");
		expect(a).toEqual(b);
	});

	it("000 → 全部无权限", () => {
		const v = octalToChmod("000");
		expect(v.user).toEqual(p(false, false, false));
		expect(v.group).toEqual(p(false, false, false));
		expect(v.other).toEqual(p(false, false, false));
	});

	it("777 → 全部满权限", () => {
		const v = octalToChmod("777");
		expect(v.user).toEqual(p(true, true, true));
		expect(v.group).toEqual(p(true, true, true));
		expect(v.other).toEqual(p(true, true, true));
	});

	it("644 → rw-r--r--", () => {
		const v = octalToChmod("644");
		expect(v.user).toEqual(p(true, true, false));
		expect(v.group).toEqual(p(true, false, false));
		expect(v.other).toEqual(p(true, false, false));
	});
});

describe("octalToChmod — 特殊位", () => {
	it("4755 setuid", () => {
		const v = octalToChmod("4755");
		expect(v.setuid).toBe(true);
		expect(v.setgid).toBe(false);
		expect(v.sticky).toBe(false);
		expect(v.user).toEqual(p(true, true, true));
	});

	it("2755 setgid", () => {
		const v = octalToChmod("2755");
		expect(v.setuid).toBe(false);
		expect(v.setgid).toBe(true);
		expect(v.sticky).toBe(false);
	});

	it("1755 sticky", () => {
		const v = octalToChmod("1755");
		expect(v.sticky).toBe(true);
		expect(v.setuid).toBe(false);
		expect(v.setgid).toBe(false);
	});

	it("7777 三特殊位全开", () => {
		const v = octalToChmod("7777");
		expect(v.setuid).toBe(true);
		expect(v.setgid).toBe(true);
		expect(v.sticky).toBe(true);
	});
});

describe("chmodToOctal — 反向", () => {
	it("rwxr-xr-x → 0755", () => {
		const v: ChmodValue = {
			user: p(true, true, true),
			group: p(true, false, true),
			other: p(true, false, true),
		};
		expect(chmodToOctal(v)).toBe("0755");
	});

	it("setuid + 755 → 4755", () => {
		const v: ChmodValue = {
			user: p(true, true, true),
			group: p(true, false, true),
			other: p(true, false, true),
			setuid: true,
		};
		expect(chmodToOctal(v)).toBe("4755");
	});

	it("空权限 → 0000", () => {
		const v: ChmodValue = {
			user: p(false, false, false),
			group: p(false, false, false),
			other: p(false, false, false),
		};
		expect(chmodToOctal(v)).toBe("0000");
	});
});

describe("chmodToSymbolic / symbolicToChmod — 互逆", () => {
	it("755 → rwxr-xr-x", () => {
		const v = octalToChmod("755");
		expect(chmodToSymbolic(v)).toBe("rwxr-xr-x");
	});

	it("644 → rw-r--r--", () => {
		const v = octalToChmod("644");
		expect(chmodToSymbolic(v)).toBe("rw-r--r--");
	});

	it("4755 setuid + x → rwsr-xr-x", () => {
		const v = octalToChmod("4755");
		expect(chmodToSymbolic(v)).toBe("rwsr-xr-x");
	});

	it("4644 setuid 但无 x → rwSr--r--", () => {
		const v = octalToChmod("4644");
		expect(chmodToSymbolic(v)).toBe("rwSr--r--");
	});

	it("2755 setgid + x → rwxr-sr-x", () => {
		const v = octalToChmod("2755");
		expect(chmodToSymbolic(v)).toBe("rwxr-sr-x");
	});

	it("1755 sticky + x → rwxr-xr-t", () => {
		const v = octalToChmod("1755");
		expect(chmodToSymbolic(v)).toBe("rwxr-xr-t");
	});

	it("1644 sticky 但 other 无 x → rwxr-xr-T (其实 644 → rwxr-xr-T 不对, 用 1754)", () => {
		// 1754: u=rwx, g=r-x, o=r-T (sticky 但无 x)
		const v = octalToChmod("1754");
		expect(chmodToSymbolic(v)).toBe("rwxr-xr-T");
	});

	it("symbolicToChmod 反向解析 rwxr-xr-x", () => {
		const v = symbolicToChmod("rwxr-xr-x");
		expect(chmodToOctal(v)).toBe("0755");
	});

	it("容忍前导文件类型字符 -rwxr-xr-x", () => {
		const v = symbolicToChmod("-rwxr-xr-x");
		expect(chmodToOctal(v)).toBe("0755");
		const v2 = symbolicToChmod("drwxr-xr-x");
		expect(chmodToOctal(v2)).toBe("0755");
	});

	it("rwsr-xr-x 反向解析得到 setuid", () => {
		const v = symbolicToChmod("rwsr-xr-x");
		expect(v.setuid).toBe(true);
		expect(chmodToOctal(v)).toBe("4755");
	});

	it("rwxr-xr-t 反向解析得到 sticky", () => {
		const v = symbolicToChmod("rwxr-xr-t");
		expect(v.sticky).toBe(true);
		expect(chmodToOctal(v)).toBe("1755");
	});
});

describe("chmod — 三向互逆 (octal ↔ value ↔ symbolic)", () => {
	const samples = [
		"0000",
		"0755",
		"0644",
		"0700",
		"0777",
		"4755",
		"2755",
		"1755",
		"4644",
		"1754",
		"7777",
	];

	it("octal → value → octal 还原", () => {
		for (const s of samples) {
			expect(chmodToOctal(octalToChmod(s))).toBe(s);
		}
	});

	it("octal → symbolic → value → octal 还原", () => {
		for (const s of samples) {
			const v1 = octalToChmod(s);
			const sym = chmodToSymbolic(v1);
			const v2 = symbolicToChmod(sym);
			expect(chmodToOctal(v2)).toBe(s);
		}
	});
});

describe("chmod — 异常处理", () => {
	it("非法数字抛错", () => {
		expect(() => octalToChmod("")).toThrow();
		expect(() => octalToChmod("abc")).toThrow();
		expect(() => octalToChmod("888")).toThrow();
		expect(() => octalToChmod("12")).toThrow();
		expect(() => octalToChmod("12345")).toThrow();
	});

	it("非法符号串抛错", () => {
		expect(() => symbolicToChmod("rwx")).toThrow();
		expect(() => symbolicToChmod("rwxr-xr-xx")).toThrow();
		expect(() => symbolicToChmod("zwxr-xr-x")).toThrow();
	});

	it("special 字符出现在错误段抛错", () => {
		// "t" 仅允许出现在 other 段, 出现在 user 段应当报错
		expect(() => symbolicToChmod("rwtr-xr-x")).toThrow();
		// "s" 仅允许出现在 user/group 段, 出现在 other 段应当报错
		expect(() => symbolicToChmod("rwxr-xr-s")).toThrow();
	});
});
