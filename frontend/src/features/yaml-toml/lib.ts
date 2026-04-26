/**
 * yaml-toml/lib.ts — YAML ↔ TOML 互转
 *
 * 设计要点:
 * - 直接组合 json-yaml 与 json-toml 两个 lib, 走 JSON 作为中间表示
 * - YAML → TOML: 先 yamlToJson 再 jsonToToml
 *   - YAML 顶层若不是对象 (例如纯数组 / 标量), TOML 规范无法承载, 由 jsonToToml 抛错
 * - TOML → YAML: 先 tomlToJson 再 jsonToYaml
 * - 错误信息透传, 调用方根据 throw 走错误展示分支
 */
import { jsonToYaml, yamlToJson } from "../json-yaml/lib";
import { jsonToToml, tomlToJson } from "../json-toml/lib";

/* ═══════════════════════════════════════════════════════════════
   YAML → TOML
   ═══════════════════════════════════════════════════════════════ */

/**
 * YAML 字符串 → TOML 字符串
 *
 * 限制:
 * - YAML 顶层必须解析为普通对象 (TOML 规范要求顶层为表)
 * - 否则 jsonToToml 会抛 TypeError
 *
 * @example
 *   yamlToToml("a: 1\nb: 2")   // 'a = 1\nb = 2\n'
 */
export const yamlToToml = (yaml: string): string => {
	if (typeof yaml !== "string") {
		throw new TypeError("yamlToToml 输入必须是字符串");
	}
	const parsed = yamlToJson(yaml);
	if (parsed === null) {
		// 空 YAML → 空 TOML
		return "";
	}
	return jsonToToml(parsed);
};

/* ═══════════════════════════════════════════════════════════════
   TOML → YAML
   ═══════════════════════════════════════════════════════════════ */

/**
 * TOML 字符串 → YAML 字符串
 *
 * @example
 *   tomlToYaml('a = 1\nb = "x"')   // "a: 1\nb: x\n"
 */
export const tomlToYaml = (toml: string): string => {
	if (typeof toml !== "string") {
		throw new TypeError("tomlToYaml 输入必须是字符串");
	}
	const parsed = tomlToJson(toml);
	return jsonToYaml(parsed);
};
