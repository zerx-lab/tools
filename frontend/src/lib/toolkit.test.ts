import { describe, it, expect, vi, beforeEach } from "vitest";
import {
	byteLength,
	lineCount,
	measure,
	codePointLength,
	formatBytes,
	truncate,
	copyToClipboard,
	downloadText,
	tryParseJson,
	bytesToHex,
	hexToBytes,
	textToBytes,
	bytesToText,
	clamp,
	debounce,
	includesCi,
	interval,
	retry,
} from "./toolkit";

/**
 * toolkit.ts 的单元测试
 *
 * 设计原则:
 * - 每个导出函数至少 3 个用例: happy path / 边界 / 异常
 * - 不依赖时序的逻辑使用同步断言, 时序相关 (debounce/interval/retry)
 *   使用 vi.useFakeTimers + vi.advanceTimersByTime 避免实际等待
 * - clipboard / download 等 DOM 副作用通过 jsdom 验证
 */

/* ═══════════════════════════════════════════════════════════════
   1. 字节 / 行数 / 码点 统计
   ═══════════════════════════════════════════════════════════════ */

describe("byteLength", () => {
	it("空字符串返回 0", () => {
		expect(byteLength("")).toBe(0);
	});

	it("ASCII 字符 1 字节", () => {
		expect(byteLength("a")).toBe(1);
		expect(byteLength("hello")).toBe(5);
	});

	it("中文 3 字节 (UTF-8)", () => {
		expect(byteLength("中")).toBe(3);
		expect(byteLength("中文")).toBe(6);
	});

	it("Emoji 4 字节", () => {
		expect(byteLength("😀")).toBe(4);
	});

	it("非字符串输入返回 0", () => {
		// @ts-expect-error 测试容错
		expect(byteLength(undefined)).toBe(0);
		// @ts-expect-error 测试容错
		expect(byteLength(null)).toBe(0);
	});
});

describe("lineCount", () => {
	it("空字符串返回 0", () => {
		expect(lineCount("")).toBe(0);
	});

	it("单行文本返回 1", () => {
		expect(lineCount("hello")).toBe(1);
	});

	it("多行计算正确", () => {
		expect(lineCount("a\nb")).toBe(2);
		expect(lineCount("a\nb\nc")).toBe(3);
	});

	it("以 \\n 结尾时统计末尾空行", () => {
		expect(lineCount("a\n")).toBe(2);
		expect(lineCount("a\nb\n")).toBe(3);
	});

	it("仅换行符的字符串", () => {
		expect(lineCount("\n")).toBe(2);
		expect(lineCount("\n\n")).toBe(3);
	});
});

describe("measure", () => {
	it("同时返回字节数与行数", () => {
		expect(measure("")).toEqual({ bytes: 0, lines: 0 });
		expect(measure("hi")).toEqual({ bytes: 2, lines: 1 });
		expect(measure("a\nb")).toEqual({ bytes: 3, lines: 2 });
		expect(measure("中\n文")).toEqual({ bytes: 7, lines: 2 });
	});
});

describe("codePointLength", () => {
	it("ASCII 与 String.length 相同", () => {
		expect(codePointLength("hello")).toBe(5);
	});

	it("Emoji 算 1 个码点 (而不是 2)", () => {
		expect("😀".length).toBe(2);
		expect(codePointLength("😀")).toBe(1);
	});

	it("混合中英文表情", () => {
		expect(codePointLength("a中😀")).toBe(3);
	});

	it("空字符串与非法输入返回 0", () => {
		expect(codePointLength("")).toBe(0);
		// @ts-expect-error 测试容错
		expect(codePointLength(null)).toBe(0);
	});
});

describe("formatBytes", () => {
	it("0 B", () => {
		expect(formatBytes(0)).toBe("0 B");
	});

	it("不到 1024 显示 B", () => {
		expect(formatBytes(512)).toBe("512 B");
		expect(formatBytes(1023)).toBe("1023 B");
	});

	it("KB / MB / GB", () => {
		expect(formatBytes(1024)).toBe("1.0 KB");
		expect(formatBytes(1536)).toBe("1.5 KB");
		expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
		expect(formatBytes(1024 * 1024 * 1024)).toBe("1.0 GB");
	});

	it("自定义小数位", () => {
		expect(formatBytes(1536, 2)).toBe("1.50 KB");
		expect(formatBytes(1536, 0)).toBe("2 KB"); // toFixed(0) 四舍五入
	});

	it("非法输入返回占位", () => {
		expect(formatBytes(NaN)).toBe("—");
		expect(formatBytes(-1)).toBe("—");
		expect(formatBytes(Infinity)).toBe("—");
	});
});

/* ═══════════════════════════════════════════════════════════════
   2. 截断
   ═══════════════════════════════════════════════════════════════ */

describe("truncate", () => {
	it("长度内不截断", () => {
		expect(truncate("abc", 10)).toBe("abc");
		expect(truncate("abcde", 5)).toBe("abcde");
	});

	it("超长则追加 ellipsis", () => {
		expect(truncate("hello world", 5)).toBe("hell…");
	});

	it("自定义 ellipsis", () => {
		expect(truncate("hello world", 8, "...")).toBe("hello...");
	});

	it("代理对不会被切断", () => {
		const out = truncate("ab😀cd", 4);
		// 应为 "ab…" 或 "ab😀…" — 关键是不能出现孤立高代理
		// 4 - 1(ellipsis) = 3, slice(0,3) = "ab\uD83D" → 末尾是高代理 → 退到 "ab"
		expect(out).toBe("ab…");
		// 验证没有孤立高代理
		const last = out.charCodeAt(out.length - 2); // ellipsis 前的字符
		expect(last >= 0xd800 && last <= 0xdbff).toBe(false);
	});

	it("maxLen <= 0 返回 ellipsis", () => {
		expect(truncate("hi", 0)).toBe("…");
		expect(truncate("hi", -1)).toBe("…");
	});

	it("非字符串输入返回空串", () => {
		// @ts-expect-error 测试容错
		expect(truncate(null, 5)).toBe("");
		// @ts-expect-error 测试容错
		expect(truncate(undefined, 5)).toBe("");
	});
});

/* ═══════════════════════════════════════════════════════════════
   3. 剪贴板
   ═══════════════════════════════════════════════════════════════ */

describe("copyToClipboard", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	/**
	 * 注入一个 execCommand stub
	 *
	 * jsdom 默认没有实现 document.execCommand, vi.spyOn 会因为 "property is
	 * not defined" 抛错. 这里通过 Object.defineProperty 显式注入一个 mock,
	 * 测试结束后会被 vi.restoreAllMocks() 清理 (因为我们用 vi.fn).
	 */
	const stubExecCommand = (returnValue: boolean): ReturnType<typeof vi.fn> => {
		const fn = vi.fn().mockReturnValue(returnValue);
		Object.defineProperty(document, "execCommand", {
			value: fn,
			configurable: true,
			writable: true,
		});
		return fn;
	};

	it("调用 navigator.clipboard.writeText 并返回 true", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(navigator, "clipboard", {
			value: { writeText },
			configurable: true,
			writable: true,
		});
		const ok = await copyToClipboard("hello");
		expect(ok).toBe(true);
		expect(writeText).toHaveBeenCalledWith("hello");
	});

	it("clipboard 抛错时回退到 execCommand", async () => {
		const writeText = vi.fn().mockRejectedValue(new Error("blocked"));
		Object.defineProperty(navigator, "clipboard", {
			value: { writeText },
			configurable: true,
			writable: true,
		});
		const exec = stubExecCommand(true);
		const ok = await copyToClipboard("fallback");
		expect(ok).toBe(true);
		expect(exec).toHaveBeenCalledWith("copy");
	});

	it("非字符串输入返回 false", async () => {
		// @ts-expect-error 测试容错
		const ok = await copyToClipboard(123);
		expect(ok).toBe(false);
	});

	it("execCommand 返回 false 时也返回 false", async () => {
		Object.defineProperty(navigator, "clipboard", {
			value: undefined,
			configurable: true,
			writable: true,
		});
		stubExecCommand(false);
		const ok = await copyToClipboard("x");
		expect(ok).toBe(false);
	});
});

/* ═══════════════════════════════════════════════════════════════
   4. 下载
   ═══════════════════════════════════════════════════════════════ */

describe("downloadText", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("创建 a[download] 并触发 click", () => {
		const click = vi.fn();
		const origCreate = document.createElement.bind(document);
		const create = vi
			.spyOn(document, "createElement")
			.mockImplementation((tag: string) => {
				const el = origCreate(tag);
				if (tag === "a") {
					(el as HTMLAnchorElement).click = click;
				}
				return el;
			});
		// jsdom URL.createObjectURL 默认未实现, 必须 mock
		(URL as unknown as { createObjectURL: (b: Blob) => string }).createObjectURL =
			vi.fn().mockReturnValue("blob:mock");
		(URL as unknown as { revokeObjectURL: (u: string) => void }).revokeObjectURL =
			vi.fn();

		const ok = downloadText("a.txt", "hello");
		expect(ok).toBe(true);
		expect(click).toHaveBeenCalled();
		create.mockRestore();
	});
});

/* ═══════════════════════════════════════════════════════════════
   5. tryParseJson
   ═══════════════════════════════════════════════════════════════ */

describe("tryParseJson", () => {
	it("合法 JSON 返回 ok=true", () => {
		const r = tryParseJson<{ a: number }>('{"a":1}');
		expect(r.ok).toBe(true);
		if (r.ok) expect(r.value).toEqual({ a: 1 });
	});

	it("非法 JSON 返回 ok=false 且包含错误信息", () => {
		const r = tryParseJson("xxx");
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
	});

	it("空字符串视为非法", () => {
		const r = tryParseJson("");
		expect(r.ok).toBe(false);
	});

	it("数组 / 字面量也合法", () => {
		expect(tryParseJson("[1,2,3]").ok).toBe(true);
		expect(tryParseJson("null").ok).toBe(true);
		expect(tryParseJson("true").ok).toBe(true);
		expect(tryParseJson("123").ok).toBe(true);
	});
});

/* ═══════════════════════════════════════════════════════════════
   6. bytes / hex / text 互转
   ═══════════════════════════════════════════════════════════════ */

describe("bytesToHex", () => {
	it("空数组返回空串", () => {
		expect(bytesToHex(new Uint8Array(0))).toBe("");
	});

	it("常见字节正确转换", () => {
		expect(bytesToHex(new Uint8Array([0x00]))).toBe("00");
		expect(bytesToHex(new Uint8Array([0xff]))).toBe("ff");
		expect(bytesToHex(new Uint8Array([0xde, 0xad, 0xbe, 0xef]))).toBe(
			"deadbeef",
		);
	});

	it("接受 ArrayBuffer", () => {
		const buf = new Uint8Array([0x12, 0x34]).buffer;
		expect(bytesToHex(buf)).toBe("1234");
	});
});

describe("hexToBytes", () => {
	it("空字符串返回空数组", () => {
		expect(hexToBytes("")).toEqual(new Uint8Array(0));
	});

	it("剥离 0x 前缀与空白", () => {
		expect(Array.from(hexToBytes("0xdeadbeef"))).toEqual([
			0xde, 0xad, 0xbe, 0xef,
		]);
		expect(Array.from(hexToBytes("de ad be ef"))).toEqual([
			0xde, 0xad, 0xbe, 0xef,
		]);
		expect(Array.from(hexToBytes("DE AD"))).toEqual([0xde, 0xad]);
	});

	it("奇数长度抛错", () => {
		expect(() => hexToBytes("abc")).toThrow(/偶数/);
	});

	it("非 hex 字符抛错", () => {
		expect(() => hexToBytes("zz")).toThrow(/非法 hex/);
	});

	it("非字符串输入抛 TypeError", () => {
		// @ts-expect-error 测试容错
		expect(() => hexToBytes(123)).toThrow(TypeError);
	});

	it("与 bytesToHex 互逆", () => {
		const orig = new Uint8Array([0x00, 0x7f, 0x80, 0xff, 0x10, 0x20]);
		const hex = bytesToHex(orig);
		const back = hexToBytes(hex);
		expect(Array.from(back)).toEqual(Array.from(orig));
	});
});

describe("textToBytes / bytesToText", () => {
	it("ASCII 互转", () => {
		const b = textToBytes("hello");
		expect(b.length).toBe(5);
		expect(bytesToText(b)).toBe("hello");
	});

	it("中文 UTF-8 互转", () => {
		const b = textToBytes("中文");
		expect(b.length).toBe(6);
		expect(bytesToText(b)).toBe("中文");
	});

	it("Emoji 互转", () => {
		const b = textToBytes("😀a");
		expect(bytesToText(b)).toBe("😀a");
	});

	it("空串互转", () => {
		expect(textToBytes("").length).toBe(0);
		expect(bytesToText(new Uint8Array(0))).toBe("");
	});

	it("bytesToText 接受 ArrayBuffer", () => {
		const buf = new Uint8Array([104, 105]).buffer; // "hi"
		expect(bytesToText(buf)).toBe("hi");
	});
});

/* ═══════════════════════════════════════════════════════════════
   7. 杂项
   ═══════════════════════════════════════════════════════════════ */

describe("clamp", () => {
	it("范围内不变", () => {
		expect(clamp(5, 0, 10)).toBe(5);
	});

	it("下溢取下限", () => {
		expect(clamp(-1, 0, 10)).toBe(0);
	});

	it("上溢取上限", () => {
		expect(clamp(11, 0, 10)).toBe(10);
	});

	it("边界值不变", () => {
		expect(clamp(0, 0, 10)).toBe(0);
		expect(clamp(10, 0, 10)).toBe(10);
	});

	it("NaN 取下限", () => {
		expect(clamp(Number.NaN, 0, 10)).toBe(0);
	});
});

describe("debounce", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	it("仅在最后一次调用后 ms 触发", () => {
		const fn = vi.fn();
		const d = debounce(fn, 100);
		d(1);
		d(2);
		d(3);
		expect(fn).not.toHaveBeenCalled();
		vi.advanceTimersByTime(99);
		expect(fn).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(fn).toHaveBeenCalledTimes(1);
		expect(fn).toHaveBeenCalledWith(3);
	});

	it("多次触发独立计时", () => {
		const fn = vi.fn();
		const d = debounce(fn, 50);
		d("a");
		vi.advanceTimersByTime(50);
		d("b");
		vi.advanceTimersByTime(50);
		expect(fn).toHaveBeenCalledTimes(2);
		expect(fn).toHaveBeenNthCalledWith(1, "a");
		expect(fn).toHaveBeenNthCalledWith(2, "b");
	});
});

describe("includesCi", () => {
	it("空 needle 视为 true", () => {
		expect(includesCi("hello", "")).toBe(true);
	});

	it("大小写不敏感匹配", () => {
		expect(includesCi("Hello World", "WORLD")).toBe(true);
		expect(includesCi("Hello World", "world")).toBe(true);
		expect(includesCi("Hello", "Foo")).toBe(false);
	});
});

describe("interval", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	it("按 ms 周期触发, stop 后不再触发", () => {
		const fn = vi.fn();
		const stop = interval(fn, 100);
		vi.advanceTimersByTime(350);
		expect(fn).toHaveBeenCalledTimes(3);
		stop();
		vi.advanceTimersByTime(500);
		expect(fn).toHaveBeenCalledTimes(3);
	});
});

describe("retry", () => {
	it("首次成功直接返回", async () => {
		const fn = vi.fn().mockResolvedValue(42);
		const r = await retry(fn, 3, 0);
		expect(r).toBe(42);
		expect(fn).toHaveBeenCalledTimes(1);
	});

	it("失败重试到成功", async () => {
		let n = 0;
		const fn = vi.fn().mockImplementation(async () => {
			n++;
			if (n < 3) throw new Error("fail");
			return "ok";
		});
		const r = await retry(fn, 5, 0);
		expect(r).toBe("ok");
		expect(fn).toHaveBeenCalledTimes(3);
	});

	it("全部失败抛最后一次错误", async () => {
		const fn = vi.fn().mockRejectedValue(new Error("nope"));
		await expect(retry(fn, 2, 0)).rejects.toThrow("nope");
		expect(fn).toHaveBeenCalledTimes(2);
	});

	it("非 Error 抛出会被包装", async () => {
		const fn = vi.fn().mockRejectedValue("string error");
		await expect(retry(fn, 1, 0)).rejects.toThrow("string error");
	});
});
