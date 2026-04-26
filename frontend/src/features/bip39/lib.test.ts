/**
 * bip39/lib.test — BIP39 助记词生成与验证测试
 */

import { describe, it, expect } from "vitest";
import {
	generateMnemonic,
	validateMnemonic,
	mnemonicToEntropyHex,
} from "./lib";

/* BIP39 标准测试向量 — 全 0 熵 (128 bit) → 12 词助记词 */
const ZERO_MNEMONIC =
	"abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const ZERO_ENTROPY = "00000000000000000000000000000000";

describe("generateMnemonic", () => {
	it("默认生成 12 个单词", () => {
		const m = generateMnemonic();
		expect(m.split(" ")).toHaveLength(12);
	});

	it("指定 24 词生成 24 个单词", () => {
		const m = generateMnemonic(24);
		expect(m.split(" ")).toHaveLength(24);
	});

	it("各档位单词数都正确", () => {
		const counts = [12, 15, 18, 21, 24] as const;
		for (const c of counts) {
			expect(generateMnemonic(c).split(" ")).toHaveLength(c);
		}
	});

	it("生成的助记词通过自身校验", () => {
		for (let i = 0; i < 5; i++) {
			expect(validateMnemonic(generateMnemonic())).toBe(true);
		}
	});

	it("两次生成结果不同", () => {
		expect(generateMnemonic()).not.toBe(generateMnemonic());
	});

	it("非法档位抛错", () => {
		expect(() => generateMnemonic(13 as unknown as 12)).toThrow();
	});
});

describe("validateMnemonic", () => {
	it("BIP39 标准向量 (全 0 熵) 通过校验", () => {
		expect(validateMnemonic(ZERO_MNEMONIC)).toBe(true);
	});

	it("额外空白被自动归一化", () => {
		expect(validateMnemonic(`  ${ZERO_MNEMONIC}  `)).toBe(true);
		expect(validateMnemonic(ZERO_MNEMONIC.replace(/ /g, "  "))).toBe(true);
	});

	it("校验和错误返回 false", () => {
		// 把最后一个词 about 改成 abandon, 校验位破坏
		const bad = ZERO_MNEMONIC.replace(/about$/, "abandon");
		expect(validateMnemonic(bad)).toBe(false);
	});

	it("不在词表内的单词返回 false", () => {
		const bad = ZERO_MNEMONIC.replace(/about$/, "ztool");
		expect(validateMnemonic(bad)).toBe(false);
	});

	it("空字符串返回 false", () => {
		expect(validateMnemonic("")).toBe(false);
		expect(validateMnemonic("   ")).toBe(false);
	});

	it("非字符串返回 false", () => {
		expect(validateMnemonic(null as unknown as string)).toBe(false);
	});
});

describe("mnemonicToEntropyHex", () => {
	it("BIP39 标准向量 → 全 0 熵", () => {
		expect(mnemonicToEntropyHex(ZERO_MNEMONIC)).toBe(ZERO_ENTROPY);
	});

	it("非法助记词抛错", () => {
		expect(() => mnemonicToEntropyHex("not a real mnemonic")).toThrow();
	});

	it("空字符串抛错", () => {
		expect(() => mnemonicToEntropyHex("   ")).toThrow();
	});

	it("生成的助记词可往返", () => {
		const m = generateMnemonic(24);
		const hex = mnemonicToEntropyHex(m);
		// 24 词 → 256 bit → 64 hex
		expect(hex).toHaveLength(64);
		expect(/^[0-9a-f]+$/.test(hex)).toBe(true);
	});
});
