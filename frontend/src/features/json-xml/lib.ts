/**
 * json-xml/lib.ts — JSON ↔ XML 互转
 *
 * 设计要点:
 * - 使用 fast-xml-parser 的 XMLParser / XMLBuilder
 * - 属性以 "@_" 前缀表示 (库默认), 文本节点以 "#text" 表示
 * - rootName 默认 "root"; 当 JSON 顶层是数组或原始值时, 包裹一层 root 元素
 * - 解析时数组节点会被自动识别 (库的 alwaysCreateTextNode=false 默认行为)
 * - 保持 xmlToJson(jsonToXml(x)) 在常见对象/数组结构上语义等价
 */

import { XMLParser, XMLBuilder } from "fast-xml-parser";

/* ═══════════════════════════════════════════════════════════════
   配置
   ═══════════════════════════════════════════════════════════════ */

/** 属性键前缀 (库内部使用 "@_" 区分属性 / 子节点) */
const ATTR_PREFIX = "@_";
/** 文本节点键名 */
const TEXT_NODE = "#text";

/** XMLParser 配置 — 解析 XML 为 JS 值 */
const PARSER_OPTIONS = {
	ignoreAttributes: false,
	attributeNamePrefix: ATTR_PREFIX,
	textNodeName: TEXT_NODE,
	parseAttributeValue: false,
	parseTagValue: false,
	trimValues: true,
	allowBooleanAttributes: true,
	processEntities: true,
} as const;

/** XMLBuilder 配置 — 序列化 JS 值为 XML */
const BUILDER_OPTIONS = {
	ignoreAttributes: false,
	attributeNamePrefix: ATTR_PREFIX,
	textNodeName: TEXT_NODE,
	format: true,
	indentBy: "  ",
	suppressEmptyNode: false,
	processEntities: true,
} as const;

/* ═══════════════════════════════════════════════════════════════
   工具
   ═══════════════════════════════════════════════════════════════ */

/** 判断是否为"普通对象" */
const isPlainObject = (v: unknown): v is Record<string, unknown> => {
	return (
		typeof v === "object" &&
		v !== null &&
		!Array.isArray(v) &&
		Object.getPrototypeOf(v) !== null
	);
};

/* ═══════════════════════════════════════════════════════════════
   JSON → XML
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将任意 JSON 值序列化为 XML 字符串
 *
 * - 顶层为对象时, 直接使用对象的 key 作为根元素
 *   (若有多个 key, 则用 rootName 包裹一层)
 * - 顶层为数组 / 原始值时, 用 rootName 包裹一层
 *
 * @param value    任意 JSON 可序列化值
 * @param rootName 根元素名 (默认 "root")
 *
 * @example
 *   jsonToXml({ user: { name: "li", age: 20 } })
 *   // <user><name>li</name><age>20</age></user>
 */
export const jsonToXml = (value: unknown, rootName = "root"): string => {
	const builder = new XMLBuilder(BUILDER_OPTIONS);

	let payload: Record<string, unknown>;
	if (isPlainObject(value)) {
		const keys = Object.keys(value);
		if (keys.length === 1) {
			// 单 key 对象 → 直接以该 key 为根
			payload = value;
		} else {
			// 多 key 对象 → 包裹一层 rootName
			payload = { [rootName]: value };
		}
	} else {
		// 数组 / 原始值 → 包裹一层 rootName
		payload = { [rootName]: value };
	}

	const xml = builder.build(payload);
	return typeof xml === "string" ? xml.trim() : String(xml).trim();
};

/* ═══════════════════════════════════════════════════════════════
   XML → JSON
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 XML 字符串为 JS 值
 *
 * - 属性以 "@_xxx" 形式保留
 * - 文本节点以 "#text" key 保留 (仅在节点同时含属性 + 文本时出现)
 * - 同名子元素自动聚合为数组
 *
 * @example
 *   xmlToJson('<user><name>li</name></user>')
 *   // { user: { name: "li" } }
 */
export const xmlToJson = (xml: string): unknown => {
	if (typeof xml !== "string") {
		throw new TypeError("xmlToJson 输入必须是字符串");
	}
	const trimmed = xml.trim();
	if (trimmed.length === 0) return null;

	const parser = new XMLParser(PARSER_OPTIONS);
	const result = parser.parse(trimmed);
	return result;
};
