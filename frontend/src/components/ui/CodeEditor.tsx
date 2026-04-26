/**
 * CodeEditor — 统一代码编辑器/展示器
 *
 * 基于 CodeMirror 6 (@uiw/react-codemirror), 取代原来的 textarea / pre.
 *
 * 特性:
 * - 语法高亮: json / xml / sql / yaml / html / markdown
 * - 双模式: 可编辑 (readOnly=false) / 只读展示 (readOnly=true)
 * - 主题自动跟随 ztool light / dark (通过 useThemeStore)
 * - 撑满父容器高度 (h-full), 无行号, 无折叠控件
 * - 滚动条风格与全局 .scrollbar-thin 一致
 * - 支持 wordWrap / placeholder / aria-label
 */

import ReactCodeMirror, { type Extension } from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { json } from "@codemirror/lang-json";
import { xml } from "@codemirror/lang-xml";
import { sql } from "@codemirror/lang-sql";
import { yaml } from "@codemirror/lang-yaml";
import { html } from "@codemirror/lang-html";
import { markdown } from "@codemirror/lang-markdown";
import { useThemeStore } from "../../stores/themeStore";
import { ztoolLight, ztoolDark } from "../../lib/cm-theme";
import { cn } from "../../lib/cn";

/* ──────────────────────────────────────────────────────────────
   类型
   ────────────────────────────────────────────────────────────── */

export type CodeLang =
	| "json"
	| "xml"
	| "sql"
	| "yaml"
	| "html"
	| "markdown";

export interface CodeEditorProps {
	value: string;
	onChange?: (value: string) => void;
	readOnly?: boolean;
	language?: CodeLang;
	placeholder?: string;
	/** 自动换行 (对应旧 CodeView whitespace="pre-wrap") */
	wordWrap?: boolean;
	/** 是否显示光标 (readOnly 默认隐藏, 可读文本不需要光标) */
	hideCursor?: boolean;
	className?: string;
	"aria-label"?: string;
}

/* ──────────────────────────────────────────────────────────────
   语言扩展映射
   ────────────────────────────────────────────────────────────── */

const LANG_EXT: Record<CodeLang, () => Extension> = {
	json: () => json(),
	xml: () => xml(),
	sql: () => sql(),
	yaml: () => yaml(),
	html: () => html(),
	markdown: () => markdown(),
};

/* ──────────────────────────────────────────────────────────────
   布局 & 样式扩展 (结构性 CSS, 不涉及颜色)
   ────────────────────────────────────────────────────────────── */

/**
 * 编辑器布局: 占满父容器, 自定义滚动条, 内容间距, 字体
 */
const layoutTheme = EditorView.theme({
	/* 编辑器根容器 */
	"&": {
		height: "100%",
		fontSize: "12.5px",
	},
	/* 去掉聚焦时的蓝色 outline (由主题颜色提供视觉反馈) */
	"&.cm-focused": {
		outline: "none",
	},
	/* 滚动容器 */
	".cm-scroller": {
		overflow: "auto",
		fontFamily:
			'"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
		lineHeight: "1.6",
		/* Firefox 细滚动条 */
		scrollbarWidth: "thin",
		scrollbarColor: "var(--border-strong) transparent",
	},
	/* 内容区域: 上下左右内边距 */
	".cm-content": {
		padding: "8px 12px",
		minHeight: "100%",
		caretColor: "var(--accent)",
	},
	/* 每行去掉额外 padding */
	".cm-line": {
		padding: "0",
	},
	/* 不高亮当前行 (保持统一背景) */
	".cm-activeLine": {
		backgroundColor: "transparent",
	},
	/* 激活行的行号背景 */
	".cm-activeLineGutter": {
		backgroundColor: "transparent",
	},
	/* Placeholder 使用 --fg-faint 颜色 */
	".cm-placeholder": {
		color: "var(--fg-faint)",
		fontStyle: "normal",
	},
	/* 选中区域 */
	".cm-selectionBackground": {
		backgroundColor: "var(--accent-soft) !important",
	},
	"&.cm-focused .cm-selectionBackground": {
		backgroundColor: "var(--accent-soft) !important",
	},
	/* 光标 */
	".cm-cursor, .cm-cursor-primary": {
		borderLeftColor: "var(--accent)",
		borderLeftWidth: "2px",
	},
	/* 隐藏行号区 (无 lineNumbers 时仍可能存在的边距) */
	".cm-gutters": {
		display: "none",
	},
	/* 搜索高亮 */
	".cm-searchMatch": {
		backgroundColor: "var(--accent-soft)",
		outline: "1px solid var(--accent-line)",
	},
	".cm-searchMatch.cm-searchMatch-selected": {
		backgroundColor: "var(--accent-soft)",
	},
});

/** 单词自动换行扩展 */
const wordWrapExt = EditorView.lineWrapping;

/** 禁止编辑 + 隐藏光标 (纯展示模式) */
const readOnlyState = EditorState.readOnly.of(true);
const noEditExt = EditorView.editable.of(false);

/* ──────────────────────────────────────────────────────────────
   主组件
   ────────────────────────────────────────────────────────────── */

export const CodeEditor = ({
	value,
	onChange,
	readOnly = false,
	language,
	placeholder,
	wordWrap = false,
	hideCursor = readOnly,
	className,
	"aria-label": ariaLabel,
}: CodeEditorProps) => {
	const isDark = useThemeStore((s) => s.theme === "dark");

	/* 组装扩展列表 */
	const extensions: Extension[] = [layoutTheme];

	if (language && LANG_EXT[language]) {
		extensions.push(LANG_EXT[language]());
	}

	if (wordWrap) {
		extensions.push(wordWrapExt);
	}

	if (readOnly) {
		extensions.push(readOnlyState);
	}

	if (hideCursor) {
		extensions.push(noEditExt);
	}

	return (
		<ReactCodeMirror
			value={value}
			onChange={readOnly ? undefined : onChange}
			theme={isDark ? ztoolDark : ztoolLight}
			extensions={extensions}
			basicSetup={{
				/* 关闭视觉噪音 */
				lineNumbers: false,
				foldGutter: false,
				autocompletion: false,
				highlightActiveLine: false,
				highlightActiveLineGutter: false,
				highlightSelectionMatches: false,
				rectangularSelection: false,
				crosshairCursor: false,
				searchKeymap: false,
				foldKeymap: false,
				completionKeymap: false,
				lintKeymap: false,
				/* 输入增强 (仅编辑模式) */
				bracketMatching: !readOnly,
				closeBrackets: !readOnly,
				closeBracketsKeymap: !readOnly,
				defaultKeymap: !readOnly,
				historyKeymap: !readOnly,
				indentOnInput: !readOnly,
				/* 其余保留默认 */
				tabSize: 2,
				syntaxHighlighting: true,
				drawSelection: true,
				dropCursor: false,
			}}
			placeholder={placeholder}
			aria-label={ariaLabel}
			/* 使组件填满父容器 */
			className={cn("h-full min-h-0 w-full", className)}
			/* 禁用 React 端的 spellcheck */
			spellCheck={false}
		/>
	);
};

CodeEditor.displayName = "CodeEditor";
