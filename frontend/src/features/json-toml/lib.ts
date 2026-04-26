/**
 * json-toml/lib.ts — JSON ↔ TOML 互转
 *
 * 设计要点:
 * - 使用 @iarna/toml 包做序列化与解析
 * - TOML 顶层必须是对象 (规范要求), 传非对象 / 数组 / null 时抛错
 * - tomlToJson 解析失败时由库抛 Error, 不再额外包裹
 * - 保持 tomlToJson(jsonToToml(x)) 在常见对象结构上语义等价
 */

import TOML from "@iarna/toml";

/* ═══════════════════════════════════════════════════════════════
   工具
   ═══════════════════════════════════════════════════════════════ */

/** 判断是否为"普通对象" (TOML 顶层唯一允许的类型) */
const isPlainObject = (v: unknown): v is Record<string, unknown> => {
	return (
		typeof v === "object" &&
		v !== null &&
		!Array.isArray(v) &&
		Object.getPrototypeOf(v) !== null
	);
};

/* ═══════════════════════════════════════════════════════════════
   JSON → TOML
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将 JS 对象序列化为 TOML 字符串
 *
 * - 顶层必须是普通对象, 否则抛错
 * - undefined 字段会被库自动忽略
 *
 * @example
 *   jsonToToml({ name: "ztool", version: "0.1.0" })
 *   // 'name = "ztool"\nversion = "0.1.0"\n'
 */
export const jsonToToml = (value: unknown): string => {
	if (!isPlainObject(value)) {
		throw new TypeError(
			"jsonToToml 输入必须是普通对象 (TOML 规范要求顶层为表)",
		);
	}
	// @iarna/toml 的 stringify 接受 JsonMap, 这里用类型断言桥接
	return TOML.stringify(value as unknown as TOML.JsonMap);
};

/* ═══════════════════════════════════════════════════════════════
   TOML → JSON
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 TOML 字符串为 JS 对象
 *
 * - 空串 / 仅空白返回空对象 {}
 * - 非法 TOML 抛错
 *
 * @example
 *   tomlToJson('a = 1\nb = "x"')   // { a: 1, b: "x" }
 */
export const tomlToJson = (toml: string): unknown => {
	if (typeof toml !== "string") {
		throw new TypeError("tomlToJson 输入必须是字符串");
	}
	if (toml.trim().length === 0) return {};
	return TOML.parse(toml);
};
