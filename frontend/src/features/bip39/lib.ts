/**
 * bip39/lib — BIP39 助记词生成 / 验证 / 熵转换
 *
 * 设计要点:
 * - 直接复用 `@scure/bip39`, 它由 paulmillr 维护, 经审计可信
 * - 单词数固定为 BIP39 标准的 5 个档位: 12/15/18/21/24
 *   对应熵位数: 128/160/192/224/256
 * - 验证 / 转熵采用英文词库 (wordlist), 与最常见钱包 (Trezor/Ledger/MetaMask)
 *   默认行为一致
 * - mnemonicToEntropyHex 内部把 Uint8Array 转 hex, 复用 toolkit.bytesToHex
 *
 * 注意: 本工具仅做生成/校验, 不做派生 (BIP32/BIP44 私钥推导),
 * 也不持久化助记词 — UI 层应明确提示"离线使用 / 不要在联网设备保存".
 */

import {
	generateMnemonic as gen,
	validateMnemonic as val,
	mnemonicToEntropy,
} from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { bytesToHex } from "../../lib/toolkit";

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 支持的助记词单词数 (BIP39 标准 5 档) */
export type WordCount = 12 | 15 | 18 | 21 | 24;

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/**
 * 单词数 → 熵位数 的映射
 *
 * BIP39 规定:
 *   12 词 → 128 bit
 *   15 词 → 160 bit
 *   18 词 → 192 bit
 *   21 词 → 224 bit
 *   24 词 → 256 bit
 */
const WORD_TO_BITS: Record<WordCount, number> = {
	12: 128,
	15: 160,
	18: 192,
	21: 224,
	24: 256,
};

/** 默认单词数 — 12 是钱包行业最常用的"够用且短"档位 */
const DEFAULT_WORDS: WordCount = 12;

/* ═══════════════════════════════════════════════════════════════
   生成
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成符合 BIP39 的英文助记词
 *
 * @param words 单词数 (12/15/18/21/24), 默认 12
 * @throws      传入非法档位时抛错
 *
 * @example
 *   generateMnemonic()    // "legal winner thank year wave..."
 *   generateMnemonic(24)  // 24 个单词
 */
export const generateMnemonic = (words: WordCount = DEFAULT_WORDS): string => {
	const bits = WORD_TO_BITS[words];
	if (!bits) {
		throw new Error(`不支持的单词数: ${words} (仅允许 12/15/18/21/24)`);
	}
	return gen(wordlist, bits);
};

/* ═══════════════════════════════════════════════════════════════
   验证
   ═══════════════════════════════════════════════════════════════ */

/**
 * 验证助记词是否合法 (词典 + 校验和)
 *
 * - 单词必须全部出现在英文词库中
 * - 末尾的校验位必须与熵的 SHA-256 前缀一致
 * - 输入会自动 trim 与 collapse 空白
 *
 * @example
 *   validateMnemonic("abandon abandon abandon ... about") // true
 */
export const validateMnemonic = (mnemonic: string): boolean => {
	if (typeof mnemonic !== "string") return false;
	const normalized = mnemonic.trim().replace(/\s+/g, " ");
	if (normalized.length === 0) return false;
	try {
		return val(normalized, wordlist);
	} catch {
		return false;
	}
};

/* ═══════════════════════════════════════════════════════════════
   熵转换
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把助记词反向解码为熵 (hex 字符串, 小写)
 *
 * @throws 助记词非法时抛错 (词不在表内 / 校验和不匹配)
 *
 * @example
 *   mnemonicToEntropyHex("abandon abandon ... about")
 *   // "00000000000000000000000000000000"
 */
export const mnemonicToEntropyHex = (mnemonic: string): string => {
	if (typeof mnemonic !== "string") {
		throw new Error("mnemonic 必须是字符串");
	}
	const normalized = mnemonic.trim().replace(/\s+/g, " ");
	if (normalized.length === 0) {
		throw new Error("mnemonic 不能为空");
	}
	const bytes = mnemonicToEntropy(normalized, wordlist);
	return bytesToHex(bytes);
};
