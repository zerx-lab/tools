/**
 * ztool 自定义 CodeMirror 主题
 *
 * 使用 CodeMirror 6 原生 API:
 * - EditorView.theme()           — 编辑器基础颜色 (背景 / 光标 / 选区)
 * - HighlightStyle.define()      — 语法 token 颜色
 * - syntaxHighlighting()         — 将 HighlightStyle 包装为可用 Extension
 *
 * 颜色与 globals.css 设计 token 对齐:
 * - Light: bg-code #f7f7f7, fg #0b0b0c, accent indigo #4f46e5
 * - Dark:  bg-code #0a0a0c, fg #ededf0, accent indigo #818cf8
 */

import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import type { Extension } from "@codemirror/state";

/* ══════════════════════════════════════════════════════════════
   Light Theme
   ══════════════════════════════════════════════════════════════ */

const lightBase = EditorView.theme(
	{
		"&": {
			backgroundColor: "#f7f7f7",  /* --bg-code (light) */
			color: "#0b0b0c",            /* --fg (light) */
		},
		".cm-cursor, .cm-dropCursor": {
			borderLeftColor: "#4f46e5",
			borderLeftWidth: "2px",
		},
		"&.cm-focused .cm-cursor": {
			borderLeftColor: "#4f46e5",
		},
		".cm-selectionBackground": {
			backgroundColor: "rgba(79,70,229,0.13) !important",
		},
		"&.cm-focused .cm-selectionBackground": {
			backgroundColor: "rgba(79,70,229,0.13) !important",
		},
		"::selection": {
			backgroundColor: "rgba(79,70,229,0.13)",
		},
		".cm-gutters": {
			backgroundColor: "#f7f7f7",
			color: "#b8b8be",
			border: "none",
		},
		".cm-activeLineGutter": {
			backgroundColor: "transparent",
		},
		".cm-activeLine": {
			backgroundColor: "transparent",
		},
		".cm-placeholder": {
			color: "#b8b8be",
		},
		".cm-matchingBracket": {
			backgroundColor: "rgba(79,70,229,0.15)",
			outline: "1px solid rgba(79,70,229,0.35)",
		},
		".cm-nonmatchingBracket": {
			backgroundColor: "rgba(220,38,38,0.12)",
		},
	},
	{ dark: false },
);

const lightHighlight = HighlightStyle.define([
	/* 字符串 */
	{ tag: [t.string, t.special(t.string)], color: "#16a34a" },
	{ tag: t.regexp,                        color: "#15803d" },
	{ tag: t.escape,                        color: "#0369a1" },

	/* 数字 */
	{ tag: t.number,                        color: "#ea580c" },
	{ tag: t.integer,                       color: "#ea580c" },
	{ tag: t.float,                         color: "#ea580c" },

	/* 布尔 / null / atom / unit / color */
	{ tag: [t.bool, t.null, t.atom, t.unit, t.color], color: "#7c3aed" },

	/* 关键字 */
	{ tag: t.keyword,                       color: "#4f46e5" },
	{ tag: t.modifier,                      color: "#4f46e5" },
	{ tag: t.controlKeyword,                color: "#4f46e5" },
	{ tag: t.operatorKeyword,               color: "#4f46e5" },
	{ tag: t.definitionKeyword,             color: "#4f46e5" },
	{ tag: t.moduleKeyword,                 color: "#4f46e5" },
	{ tag: t.self,                          color: "#7c3aed" },

	/* 属性名 / 对象 key */
	{ tag: t.propertyName,                  color: "#1d4ed8" },
	{ tag: t.definition(t.propertyName),    color: "#1d4ed8" },

	/* XML / HTML 标签 & 属性 */
	{ tag: t.tagName,                       color: "#4f46e5" },
	{ tag: t.attributeName,                 color: "#0369a1" },
	{ tag: [t.attributeValue, t.url],       color: "#16a34a" },
	{ tag: t.angleBracket,                  color: "#52525b" },
	{ tag: t.processingInstruction,         color: "#0369a1" },
	{ tag: t.documentMeta,                  color: "#7c3aed" },

	/* 类型 / 命名空间 */
	{ tag: t.typeName,                      color: "#0369a1" },
	{ tag: t.namespace,                     color: "#4f46e5" },
	{ tag: t.className,                     color: "#0369a1" },
	{ tag: t.macroName,                     color: "#4f46e5" },

	/* 注释 */
	{ tag: t.comment,                       color: "#9ca3af", fontStyle: "italic" },
	{ tag: t.lineComment,                   color: "#9ca3af", fontStyle: "italic" },
	{ tag: t.blockComment,                  color: "#9ca3af", fontStyle: "italic" },
	{ tag: t.docComment,                    color: "#9ca3af", fontStyle: "italic" },

	/* 运算符 / 标点 */
	{ tag: t.operator,                      color: "#52525b" },
	{ tag: t.punctuation,                   color: "#52525b" },
	{ tag: t.separator,                     color: "#52525b" },
	{ tag: t.bracket,                       color: "#52525b" },
	{ tag: t.angleBracket,                  color: "#52525b" },
	{ tag: t.squareBracket,                 color: "#52525b" },
	{ tag: t.paren,                         color: "#52525b" },
	{ tag: t.brace,                         color: "#52525b" },
	{ tag: t.derefOperator,                 color: "#52525b" },
	{ tag: t.updateOperator,                color: "#52525b" },
	{ tag: t.definitionOperator,            color: "#52525b" },
	{ tag: t.typeOperator,                  color: "#52525b" },
	{ tag: t.controlOperator,               color: "#4f46e5" },
	{ tag: t.logicOperator,                 color: "#4f46e5" },
	{ tag: t.arithmeticOperator,            color: "#ea580c" },
	{ tag: t.compareOperator,               color: "#4f46e5" },
	{ tag: t.bitwiseOperator,               color: "#4f46e5" },

	/* 标识符 / 变量 */
	{ tag: t.variableName,                  color: "#0b0b0c" },
	{ tag: t.local(t.variableName),         color: "#0369a1" },
	{ tag: t.function(t.variableName),      color: "#1d4ed8" },
	{ tag: t.function(t.propertyName),      color: "#1d4ed8" },
	{ tag: t.definition(t.variableName),    color: "#1d4ed8" },
	{ tag: t.constant(t.variableName),      color: "#7c3aed" },
	{ tag: t.labelName,                     color: "#0369a1" },

	/* Markdown */
	{ tag: t.heading,                       color: "#4f46e5", fontWeight: "600" },
	{ tag: t.heading1,                      color: "#4f46e5", fontWeight: "700" },
	{ tag: t.heading2,                      color: "#4f46e5", fontWeight: "600" },
	{ tag: t.heading3,                      color: "#1d4ed8", fontWeight: "600" },
	{ tag: t.heading4,                      color: "#1d4ed8" },
	{ tag: t.heading5,                      color: "#1d4ed8" },
	{ tag: t.heading6,                      color: "#1d4ed8" },
	{ tag: t.contentSeparator,              color: "#9ca3af" },
	{ tag: t.list,                          color: "#0369a1" },
	{ tag: t.quote,                         color: "#6b7280", fontStyle: "italic" },
	{ tag: t.emphasis,                      fontStyle: "italic" },
	{ tag: t.strong,                        fontWeight: "600" },
	{ tag: t.strikethrough,                 textDecoration: "line-through" },
	{ tag: t.link,                          color: "#0369a1", textDecoration: "underline" },
	{ tag: t.url,                           color: "#0369a1" },
	{ tag: t.monospace,                     color: "#ea580c" },

	/* 元信息 */
	{ tag: t.meta,                          color: "#7c3aed" },
	{ tag: t.annotation,                    color: "#7c3aed" },

	/* 差异标注 */
	{ tag: t.inserted,                      color: "#16a34a" },
	{ tag: t.deleted,                       color: "#dc2626" },
	{ tag: t.changed,                       color: "#ea580c" },

	/* 错误 */
	{ tag: t.invalid,                       color: "#dc2626", textDecoration: "underline wavy" },
]);

export const ztoolLight: Extension = [
	lightBase,
	syntaxHighlighting(lightHighlight),
];

/* ══════════════════════════════════════════════════════════════
   Dark Theme
   ══════════════════════════════════════════════════════════════ */

const darkBase = EditorView.theme(
	{
		"&": {
			backgroundColor: "#0a0a0c",  /* --bg-code (dark) */
			color: "#ededf0",            /* --fg (dark) */
		},
		".cm-cursor, .cm-dropCursor": {
			borderLeftColor: "#818cf8",
			borderLeftWidth: "2px",
		},
		"&.cm-focused .cm-cursor": {
			borderLeftColor: "#818cf8",
		},
		".cm-selectionBackground": {
			backgroundColor: "rgba(129,140,248,0.20) !important",
		},
		"&.cm-focused .cm-selectionBackground": {
			backgroundColor: "rgba(129,140,248,0.20) !important",
		},
		"::selection": {
			backgroundColor: "rgba(129,140,248,0.20)",
		},
		".cm-gutters": {
			backgroundColor: "#0a0a0c",
			color: "#48484e",
			border: "none",
		},
		".cm-activeLineGutter": {
			backgroundColor: "transparent",
		},
		".cm-activeLine": {
			backgroundColor: "transparent",
		},
		".cm-placeholder": {
			color: "#48484e",
		},
		".cm-matchingBracket": {
			backgroundColor: "rgba(129,140,248,0.18)",
			outline: "1px solid rgba(129,140,248,0.4)",
		},
		".cm-nonmatchingBracket": {
			backgroundColor: "rgba(248,113,113,0.15)",
		},
	},
	{ dark: true },
);

const darkHighlight = HighlightStyle.define([
	/* 字符串 */
	{ tag: [t.string, t.special(t.string)], color: "#4ade80" },
	{ tag: t.regexp,                        color: "#86efac" },
	{ tag: t.escape,                        color: "#38bdf8" },

	/* 数字 */
	{ tag: t.number,                        color: "#fb923c" },
	{ tag: t.integer,                       color: "#fb923c" },
	{ tag: t.float,                         color: "#fb923c" },

	/* 布尔 / null / atom / unit / color */
	{ tag: [t.bool, t.null, t.atom, t.unit, t.color], color: "#c084fc" },

	/* 关键字 */
	{ tag: t.keyword,                       color: "#818cf8" },
	{ tag: t.modifier,                      color: "#818cf8" },
	{ tag: t.controlKeyword,                color: "#818cf8" },
	{ tag: t.operatorKeyword,               color: "#818cf8" },
	{ tag: t.definitionKeyword,             color: "#818cf8" },
	{ tag: t.moduleKeyword,                 color: "#818cf8" },
	{ tag: t.self,                          color: "#c084fc" },

	/* 属性名 / 对象 key */
	{ tag: t.propertyName,                  color: "#7dd3fc" },
	{ tag: t.definition(t.propertyName),    color: "#7dd3fc" },

	/* XML / HTML 标签 & 属性 */
	{ tag: t.tagName,                       color: "#818cf8" },
	{ tag: t.attributeName,                 color: "#38bdf8" },
	{ tag: [t.attributeValue, t.url],       color: "#4ade80" },
	{ tag: t.angleBracket,                  color: "#a1a1a8" },
	{ tag: t.processingInstruction,         color: "#38bdf8" },
	{ tag: t.documentMeta,                  color: "#c084fc" },

	/* 类型 / 命名空间 */
	{ tag: t.typeName,                      color: "#38bdf8" },
	{ tag: t.namespace,                     color: "#818cf8" },
	{ tag: t.className,                     color: "#38bdf8" },
	{ tag: t.macroName,                     color: "#818cf8" },

	/* 注释 */
	{ tag: t.comment,                       color: "#6e6e76", fontStyle: "italic" },
	{ tag: t.lineComment,                   color: "#6e6e76", fontStyle: "italic" },
	{ tag: t.blockComment,                  color: "#6e6e76", fontStyle: "italic" },
	{ tag: t.docComment,                    color: "#6e6e76", fontStyle: "italic" },

	/* 运算符 / 标点 */
	{ tag: t.operator,                      color: "#a1a1a8" },
	{ tag: t.punctuation,                   color: "#a1a1a8" },
	{ tag: t.separator,                     color: "#a1a1a8" },
	{ tag: t.bracket,                       color: "#a1a1a8" },
	{ tag: t.angleBracket,                  color: "#a1a1a8" },
	{ tag: t.squareBracket,                 color: "#a1a1a8" },
	{ tag: t.paren,                         color: "#a1a1a8" },
	{ tag: t.brace,                         color: "#a1a1a8" },
	{ tag: t.derefOperator,                 color: "#a1a1a8" },
	{ tag: t.updateOperator,                color: "#a1a1a8" },
	{ tag: t.definitionOperator,            color: "#a1a1a8" },
	{ tag: t.typeOperator,                  color: "#a1a1a8" },
	{ tag: t.controlOperator,               color: "#818cf8" },
	{ tag: t.logicOperator,                 color: "#818cf8" },
	{ tag: t.arithmeticOperator,            color: "#fb923c" },
	{ tag: t.compareOperator,               color: "#818cf8" },
	{ tag: t.bitwiseOperator,               color: "#818cf8" },

	/* 标识符 / 变量 */
	{ tag: t.variableName,                  color: "#ededf0" },
	{ tag: t.local(t.variableName),         color: "#38bdf8" },
	{ tag: t.function(t.variableName),      color: "#7dd3fc" },
	{ tag: t.function(t.propertyName),      color: "#7dd3fc" },
	{ tag: t.definition(t.variableName),    color: "#7dd3fc" },
	{ tag: t.constant(t.variableName),      color: "#c084fc" },
	{ tag: t.labelName,                     color: "#38bdf8" },

	/* Markdown */
	{ tag: t.heading,                       color: "#818cf8", fontWeight: "600" },
	{ tag: t.heading1,                      color: "#818cf8", fontWeight: "700" },
	{ tag: t.heading2,                      color: "#818cf8", fontWeight: "600" },
	{ tag: t.heading3,                      color: "#7dd3fc", fontWeight: "600" },
	{ tag: t.heading4,                      color: "#7dd3fc" },
	{ tag: t.heading5,                      color: "#7dd3fc" },
	{ tag: t.heading6,                      color: "#7dd3fc" },
	{ tag: t.contentSeparator,              color: "#6e6e76" },
	{ tag: t.list,                          color: "#38bdf8" },
	{ tag: t.quote,                         color: "#6e6e76", fontStyle: "italic" },
	{ tag: t.emphasis,                      fontStyle: "italic" },
	{ tag: t.strong,                        fontWeight: "600" },
	{ tag: t.strikethrough,                 textDecoration: "line-through" },
	{ tag: t.link,                          color: "#38bdf8", textDecoration: "underline" },
	{ tag: t.url,                           color: "#38bdf8" },
	{ tag: t.monospace,                     color: "#fb923c" },

	/* 元信息 */
	{ tag: t.meta,                          color: "#c084fc" },
	{ tag: t.annotation,                    color: "#c084fc" },

	/* 差异标注 */
	{ tag: t.inserted,                      color: "#4ade80" },
	{ tag: t.deleted,                       color: "#f87171" },
	{ tag: t.changed,                       color: "#fb923c" },

	/* 错误 */
	{ tag: t.invalid,                       color: "#f87171", textDecoration: "underline wavy" },
]);

export const ztoolDark: Extension = [
	darkBase,
	syntaxHighlighting(darkHighlight),
];
