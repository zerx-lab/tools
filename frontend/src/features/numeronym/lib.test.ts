/**
 * numeronym/lib.test — Numeronym 缩写生成测试
 */

import { describe, it, expect } from "vitest";
import { toNumeronym, batchNumeronym } from "./lib";

describe("toNumeronym", () => {
	it("经典案例: internationalization → i18n", () => {
		expect(toNumeronym("internationalization")).toBe("i18n");
	});

	it("kubernetes → k8s", () => {
		expect(toNumeronym("kubernetes")).toBe("k8s");
	});

	it("accessibility → a11y", () => {
		expect(toNumeronym("accessibility")).toBe("a11y");
	});

	it("长度恰好为 4 的词缩写为 X2X", () => {
		expect(toNumeronym("test")).toBe("t2t");
	});

	it("长度 < 4 的词原样返回", () => {
		expect(toNumeronym("hi")).toBe("hi");
		expect(toNumeronym("abc")).toBe("abc");
		expect(toNumeronym("a")).toBe("a");
	});

	it("空字符串返回空字符串", () => {
		expect(toNumeronym("")).toBe("");
	});

	it("非字符串返回空字符串", () => {
		expect(toNumeronym(undefined as unknown as string)).toBe("");
		expect(toNumeronym(123 as unknown as string)).toBe("");
	});

	it("保留首字母大小写", () => {
		expect(toNumeronym("Internationalization")).toBe("I18n");
		expect(toNumeronym("Kubernetes")).toBe("K8s");
	});
});

describe("batchNumeronym", () => {
	it("按空白拆词, 各自缩写", () => {
		expect(batchNumeronym("internationalization and localization")).toBe(
			"i18n and l10n",
		);
	});

	it("保留多空白格式", () => {
		expect(batchNumeronym("hello   world")).toBe("h3o   w3d");
	});

	it("保留换行结构", () => {
		expect(batchNumeronym("hello\nworld")).toBe("h3o\nw3d");
	});

	it("短词不缩写", () => {
		expect(batchNumeronym("hi to you")).toBe("hi to you");
	});

	it("混合长短词", () => {
		expect(batchNumeronym("hi internationalization")).toBe(
			"hi i18n",
		);
	});

	it("空字符串返回空字符串", () => {
		expect(batchNumeronym("")).toBe("");
	});

	it("纯空白返回原样", () => {
		expect(batchNumeronym("   ")).toBe("   ");
	});

	it("非字符串返回空字符串", () => {
		expect(batchNumeronym(null as unknown as string)).toBe("");
	});
});
