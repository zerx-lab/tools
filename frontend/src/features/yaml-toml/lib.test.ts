/**
 * yaml-toml/lib.test.ts — YAML ↔ TOML 互转测试
 *
 * 覆盖:
 * - 基础对象 YAML → TOML
 * - 基础对象 TOML → YAML
 * - 嵌套结构互转
 * - 空串处理
 * - 顶层非对象 YAML → TOML 抛错
 * - 互逆性
 */

import { describe, it, expect } from "vitest";
import { yamlToToml, tomlToYaml } from "./lib";
import { yamlToJson } from "../json-yaml/lib";
import { tomlToJson } from "../json-toml/lib";

describe("yamlToToml", () => {
	it("空串 → 空 TOML", () => {
		expect(yamlToToml("")).toBe("");
		expect(yamlToToml("   \n  ")).toBe("");
	});

	it("基础键值对 → TOML", () => {
		const toml = yamlToToml("name: ztool\nversion: 0.1.0");
		expect(toml).toContain('name = "ztool"');
		expect(toml).toContain('version = "0.1.0"');
	});

	it("嵌套对象 → 子表", () => {
		const toml = yamlToToml("user:\n  name: li\n  age: 20");
		expect(toml).toContain("[user]");
		expect(toml).toContain('name = "li"');
		expect(toml).toContain("age = 20");
	});

	it("YAML 顶层为数组 → 抛错 (TOML 规范要求顶层为表)", () => {
		expect(() => yamlToToml("- 1\n- 2\n- 3")).toThrow(TypeError);
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() => yamlToToml(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("tomlToYaml", () => {
	it("空串 → 空 YAML 对象表示", () => {
		// 空对象在 yaml 库中序列化为 "{}\n"
		const r = tomlToYaml("");
		// 反向解析为空对象即可
		expect(yamlToJson(r)).toEqual({});
	});

	it("基础键值对 → YAML", () => {
		const yaml = tomlToYaml('name = "ztool"\nversion = "0.1.0"');
		expect(yaml).toContain("name: ztool");
		expect(yaml).toContain("version: 0.1.0");
	});

	it("子表 → 嵌套 YAML", () => {
		const yaml = tomlToYaml('[user]\nname = "li"\nage = 20');
		const back = yamlToJson(yaml);
		expect(back).toEqual({ user: { name: "li", age: 20 } });
	});

	it("非字符串输入抛 TypeError", () => {
		expect(() => tomlToYaml(123 as unknown as string)).toThrow(TypeError);
	});
});

describe("yamlToToml ↔ tomlToYaml 互逆", () => {
	it("基础对象互逆", () => {
		const yaml = "name: ztool\nversion: 0.1.0\ncount: 3\n";
		const toml = yamlToToml(yaml);
		const back = tomlToYaml(toml);
		// 经过 JSON 中转, 通过解析后比较语义
		expect(yamlToJson(back)).toEqual({
			name: "ztool",
			version: "0.1.0",
			count: 3,
		});
	});

	it("嵌套子表互逆", () => {
		const yaml = "package:\n  name: z\n  version: 1.0.0\ndeps:\n  react: \"18\"\n";
		const toml = yamlToToml(yaml);
		const back = tomlToYaml(toml);
		expect(yamlToJson(back)).toEqual({
			package: { name: "z", version: "1.0.0" },
			deps: { react: "18" },
		});
	});

	it("TOML → YAML → TOML 语义等价", () => {
		const toml = 'name = "ztool"\ncount = 3\n\n[user]\nname = "li"\nage = 20\n';
		const yaml = tomlToYaml(toml);
		const back = yamlToToml(yaml);
		expect(tomlToJson(back)).toEqual({
			name: "ztool",
			count: 3,
			user: { name: "li", age: 20 },
		});
	});
});
