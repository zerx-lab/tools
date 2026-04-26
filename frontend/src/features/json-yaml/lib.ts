/**
 * json-yaml/lib.ts — JSON ↔ YAML 互转
 *
 * 设计要点:
 * - 使用 `yaml` 包 (eemeli/yaml) 做序列化与解析, 它对锚点 / 别名 / 多文档支持完整
 * - jsonToYaml 输出默认缩进 2, 不使用 flow 风格 (块风格更易读)
 * - yamlToJson 解析失败时抛错 (库本身对非法 YAML 会抛 YAMLParseError)
 * - 保持 yamlToJson(jsonToYaml(x)) 在常见 JSON 结构上语义等价
 */

import YAML from "yaml";

/* ═══════════════════════════════════════════════════════════════
   JSON → YAML
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将任意 JSON 值序列化为 YAML 字符串
 *
 * - 默认缩进 2
 * - lineWidth=0 表示不强制换行 (避免长字符串被自动折断)
 *
 * @example
 *   jsonToYaml({ name: "ztool", list: [1, 2] })
 *   // "name: ztool\nlist:\n  - 1\n  - 2\n"
 */
export const jsonToYaml = (value: unknown): string => {
	return YAML.stringify(value, {
		indent: 2,
		lineWidth: 0,
	});
};

/* ═══════════════════════════════════════════════════════════════
   YAML → JSON
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 YAML 字符串为 JS 值
 *
 * - 空串 / 仅空白返回 null (与 yaml 库行为一致)
 * - 非法 YAML 抛错
 *
 * @example
 *   yamlToJson("a: 1\nb: 2")  // { a: 1, b: 2 }
 */
export const yamlToJson = (yaml: string): unknown => {
	if (typeof yaml !== "string") {
		throw new TypeError("yamlToJson 输入必须是字符串");
	}
	if (yaml.trim().length === 0) return null;
	return YAML.parse(yaml);
};
