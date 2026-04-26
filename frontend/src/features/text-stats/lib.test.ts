/**
 * text-stats/lib.test — 文本统计测试
 */

import { describe, it, expect } from "vitest";
import { analyzeText } from "./lib";

describe("analyzeText", () => {
	it("空字符串全部为 0", () => {
		const r = analyzeText("");
		expect(r.characters).toBe(0);
		expect(r.charactersNoWhite).toBe(0);
		expect(r.words).toBe(0);
		expect(r.lines).toBe(0);
		expect(r.paragraphs).toBe(0);
		expect(r.bytes).toBe(0);
		expect(r.sentences).toBe(0);
		expect(r.readingTimeMin).toBe(0);
	});

	it("基础英文句子", () => {
		const r = analyzeText("Hello, world!");
		expect(r.characters).toBe(13);
		expect(r.charactersNoWhite).toBe(12);
		expect(r.words).toBe(2);
		expect(r.lines).toBe(1);
		expect(r.sentences).toBe(1);
	});

	it("多行文本", () => {
		const r = analyzeText("a\nb\nc");
		expect(r.lines).toBe(3);
		expect(r.words).toBe(3);
	});

	it("段落: 双换行分隔", () => {
		const r = analyzeText("段落一.\n\n段落二.\n\n段落三.");
		expect(r.paragraphs).toBe(3);
	});

	it("句子: . ! ? 各算一个", () => {
		const r = analyzeText("Hi. How are you? I am fine!");
		expect(r.sentences).toBe(3);
	});

	it("无终止标点的尾段也算一个句子", () => {
		const r = analyzeText("hello world");
		expect(r.sentences).toBe(1);
	});

	it("中文标点也被识别", () => {
		const r = analyzeText("你好。世界！再见？");
		expect(r.sentences).toBe(3);
	});

	it("UTF-8 字节数: 中文 3 字节 / emoji 4 字节", () => {
		expect(analyzeText("中").bytes).toBe(3);
		expect(analyzeText("a").bytes).toBe(1);
		expect(analyzeText("😀").bytes).toBe(4);
	});

	it("阅读时间: ceil(words / 200), 最低 1 分钟", () => {
		expect(analyzeText("hello").readingTimeMin).toBe(1);
		// 构造 250 词
		const text = Array.from({ length: 250 }, (_, i) => `w${i}`).join(" ");
		expect(analyzeText(text).readingTimeMin).toBe(2);
	});

	it("非字符串输入返回零值", () => {
		const r = analyzeText(undefined as unknown as string);
		expect(r.characters).toBe(0);
	});

	it("行数定义: 末尾换行也增加一行", () => {
		expect(analyzeText("a\nb\n").lines).toBe(3);
	});

	it("非空白字符与字符总数差为空白数", () => {
		const r = analyzeText("a b c\nd");
		expect(r.characters - r.charactersNoWhite).toBe(3);
	});
});
