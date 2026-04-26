/**
 * lorem/lib.test — Lorem Ipsum 占位文本生成测试
 */

import { describe, it, expect } from "vitest";
import { generateLorem } from "./lib";

describe("generateLorem", () => {
	it("默认生成 3 段", () => {
		const text = generateLorem();
		const paras = text.split("\n\n");
		expect(paras).toHaveLength(3);
	});

	it("paragraphs=1 生成单段 (无段落分隔符)", () => {
		const text = generateLorem({ paragraphs: 1 });
		expect(text).not.toContain("\n\n");
	});

	it("默认以 'Lorem ipsum dolor sit amet' 开头", () => {
		for (let i = 0; i < 5; i++) {
			const text = generateLorem();
			expect(text.startsWith("Lorem ipsum dolor sit amet")).toBe(true);
		}
	});

	it("startWithLorem=false 时不强制经典开头", () => {
		// 多次生成, 至少有一次首词不是 "Lorem"
		let nonLorem = 0;
		for (let i = 0; i < 30; i++) {
			const text = generateLorem({ startWithLorem: false });
			if (!text.startsWith("Lorem ipsum dolor sit amet")) nonLorem++;
		}
		expect(nonLorem).toBeGreaterThan(0);
	});

	it("每句以 . 结尾", () => {
		const text = generateLorem({ paragraphs: 2 });
		const sentences = text.split(/(?<=\.)\s+/);
		for (const s of sentences) {
			if (s.trim().length === 0) continue;
			expect(s.trim().endsWith(".")).toBe(true);
		}
	});

	it("段间用双换行分隔", () => {
		const text = generateLorem({ paragraphs: 4 });
		const paras = text.split("\n\n");
		expect(paras).toHaveLength(4);
	});

	it("自定义句长区间生效", () => {
		const text = generateLorem({
			paragraphs: 1,
			sentencesPerParagraph: [1, 1],
			wordsPerSentence: [3, 3],
			startWithLorem: false,
		});
		// 1 句 3 词 → "X y z."
		const words = text.replace(/\.$/, "").split(/\s+/);
		expect(words).toHaveLength(3);
	});

	it("paragraphs<1 抛错", () => {
		expect(() => generateLorem({ paragraphs: 0 })).toThrow();
		expect(() => generateLorem({ paragraphs: -2 })).toThrow();
	});

	it("非法 sentencesPerParagraph 抛错", () => {
		expect(() =>
			generateLorem({ sentencesPerParagraph: [5, 1] }),
		).toThrow();
		expect(() =>
			generateLorem({ sentencesPerParagraph: [0, 5] }),
		).toThrow();
	});

	it("非法 wordsPerSentence 抛错", () => {
		expect(() =>
			generateLorem({ wordsPerSentence: [10, 5] }),
		).toThrow();
		expect(() =>
			generateLorem({ wordsPerSentence: [0, 5] }),
		).toThrow();
	});

	it("首字母大写", () => {
		const text = generateLorem({ paragraphs: 2 });
		// 第一个非空白字符必为大写 ASCII 字母
		const firstChar = text.charAt(0);
		expect(firstChar).toBe(firstChar.toUpperCase());
		expect(/[A-Z]/.test(firstChar)).toBe(true);
	});
});
