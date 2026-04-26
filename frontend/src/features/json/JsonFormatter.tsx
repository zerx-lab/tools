import { useMemo, useState } from "react";
import {
	Copy,
	Play,
	RefreshCw,
	Check,
	AlertCircle,
	FileJson,
} from "lucide-react";
import { Button, Chip, CodeEditor } from "../../components/ui";
import { cn } from "../../lib/cn";
import { useTranslation } from "react-i18next";

/**
 * JsonFormatter — JSON 格式化工具
 *
 * 设计要点:
 * - 顶部工具栏: 模式切换 (Format/Minify/Tree) + 缩进选择 + 操作按钮
 * - 主体: 左右双栏 (输入 / 输出)
 *   - 输入区: textarea, 等宽字体, 行号占位
 *   - 输出区: 只读, 显示格式化结果或错误信息
 * - 输出区头部显示校验状态 chip (valid/invalid) + 行数/字节数
 *
 * 当前实现:
 * - 解析 JSON 使用原生 JSON.parse, 失败时显示错误位置 (line/column 估算)
 * - 后续可接入 Wails Go 服务做更强的 JSON 处理 (例如 JSONPath, JSON5 兼容等)
 */

type ViewMode = "format" | "minify" | "tree";
type IndentMode = 2 | 4 | 0;

const SAMPLE_JSON = `{"name":"ztool","version":"0.1.0","authors":[{"name":"li","role":"core"},{"name":"chen","role":"ui"}],"features":{"theme":["light","dark"],"tools":3,"wails":true},"settings":{"startup":"/home","telemetry":false,"hotkeys":{"launcher":"Ctrl+K","settings":"Ctrl+,"}}}`;

interface ParseResult {
	ok: boolean;
	output: string;
	error?: string;
	stats: { lines: number; bytes: number };
}

/**
 * 估算 JSON.parse 错误位置
 *
 * V8 / SpiderMonkey 错误信息中通常包含 "position N",
 * 这里粗略提取并补充行号/列号信息, 提高错误可读性
 */
const enhanceError = (raw: string, source: string): string => {
	const m = /position\s+(\d+)/i.exec(raw);
	if (!m) return raw;
	const pos = Number(m[1]);
	if (Number.isNaN(pos)) return raw;
	const before = source.slice(0, pos);
	const line = before.split("\n").length;
	const lastNl = before.lastIndexOf("\n");
	const col = lastNl < 0 ? pos + 1 : pos - lastNl;
	return `${raw} (行 ${line}, 列 ${col})`;
};

/**
 * 根据输入与模式计算输出
 */
const formatJson = (
	input: string,
	mode: ViewMode,
	indent: IndentMode,
): ParseResult => {
	const trimmed = input.trim();
	if (!trimmed) {
		return {
			ok: true,
			output: "",
			stats: { lines: 0, bytes: 0 },
		};
	}
	try {
		const parsed = JSON.parse(trimmed);
		let output = "";
		if (mode === "minify") {
			output = JSON.stringify(parsed);
		} else {
			// format / tree 都先返回缩进字符串, tree 视图后续在 UI 层进一步处理
			output = JSON.stringify(parsed, null, indent || 2);
		}
		return {
			ok: true,
			output,
			stats: {
				lines: output.split("\n").length,
				bytes: new Blob([output]).size,
			},
		};
	} catch (err) {
		const raw = err instanceof Error ? err.message : String(err);
		return {
			ok: false,
			output: "",
			error: enhanceError(raw, trimmed),
			stats: { lines: 0, bytes: 0 },
		};
	}
};

export const JsonFormatter = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_JSON);
	const [mode, setMode] = useState<ViewMode>("format");
	const [indent, setIndent] = useState<IndentMode>(2);
	const [copied, setCopied] = useState(false);

	const result = useMemo(
		() => formatJson(input, mode, indent),
		[input, mode, indent],
	);

	const inputStats = useMemo(
		() => ({
			lines: input.split("\n").length,
			bytes: new Blob([input]).size,
		}),
		[input],
	);

	const handleCopy = async () => {
		if (!result.output) return;
		try {
			await navigator.clipboard.writeText(result.output);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1500);
		} catch (err) {
			console.error("[json] 复制失败:", err);
		}
	};

	const handleSample = () => {
		setInput(SAMPLE_JSON);
	};

	const handleClear = () => {
		setInput("");
	};

	return (
		<div className="flex flex-1 flex-col min-h-0 bg-bg-app">
			{/* ─── 工具栏 ─── */}
			<div
				className={cn(
					"flex h-[38px] min-h-[38px] items-center gap-2 px-3",
					"border-b border-border bg-bg-surface",
				)}
			>
				<Breadcrumb items={[t('groups.data'), t('tools.json.name')]} />
				<div className="flex-1" />

				{/* 模式切换 */}
				<Segmented
					options={[
							{ label: t('jsonFormatter.modes.format'), value: "format" },
							{ label: t('jsonFormatter.modes.minify'), value: "minify" },
							{ label: t('jsonFormatter.modes.tree'), value: "tree" },
						]}
					value={mode}
					onChange={(v) => setMode(v as ViewMode)}
				/>

				{/* 缩进选择 */}
				<Segmented
					options={[
						{ label: "2", value: "2" },
						{ label: "4", value: "4" },
					]}
					value={String(indent)}
					onChange={(v) => setIndent(Number(v) as IndentMode)}
				/>

				<span className="h-3.5 w-px bg-border" aria-hidden="true" />

				<Button
					variant="default"
					size="sm"
					leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
					onClick={handleSample}
					title={t('common.sample')}
				>
					{t('common.sample')}
				</Button>
				<Button
					variant="default"
					size="sm"
					onClick={handleClear}
					title={t('common.clear')}
				>
					{t('common.clear')}
				</Button>
				<Button
					variant="default"
					size="sm"
					leftIcon={
						copied ? (
							<Check size={11} strokeWidth={2} />
						) : (
							<Copy size={11} strokeWidth={1.5} />
						)
					}
					onClick={handleCopy}
					disabled={!result.output}
				>
					{copied ? t('common.copied') : t('common.copy')}
				</Button>
				<Button
					variant="primary"
					size="sm"
					leftIcon={<Play size={11} strokeWidth={1.5} />}
					title={t('common.run')}
				>
					{t('common.run')}
				</Button>
			</div>

			{/* ─── 主体: 左右分栏 ─── */}
			<div className="grid flex-1 min-h-0 grid-cols-2">
				{/* 输入区 */}
				<EditorPanel
					title="input.json"
					lang="JSON"
					rightMeta={
						<span className="font-mono text-[10.5px] text-fg-muted">
							{inputStats.bytes} B · {inputStats.lines} 行
						</span>
					}
					className="border-r border-border"
				>
					<CodeEditor
							value={input}
							onChange={setInput}
							language="json"
							placeholder={t('jsonFormatter.inputPlaceholder')}
							aria-label={t('jsonFormatter.inputAriaLabel', 'JSON 输入')}
							className="h-full w-full"
						/>
				</EditorPanel>

				{/* 输出区 */}
				<EditorPanel
					title="output.json"
					lang={mode === "minify" ? "minified" : "formatted"}
					rightMeta={
						<div className="flex items-center gap-1.5">
							{result.ok ? (
								result.output ? (
									<Chip
										variant="ok"
										size="sm"
										leading={<Check size={9} strokeWidth={2} />}
									>
										{t('common.valid')}
									</Chip>
								) : (
									<Chip variant="default" size="sm">
										{t('common.waitingInput')}
									</Chip>
								)
							) : (
								<Chip
									variant="err"
									size="sm"
									leading={<AlertCircle size={9} strokeWidth={2} />}
								>
									{t('jsonFormatter.error.parse', '解析错误')}
								</Chip>
							)}
							{result.ok && result.output && (
								<span className="font-mono text-[10.5px] text-fg-muted">
									{result.stats.bytes} B · {result.stats.lines} 行
								</span>
							)}
						</div>
					}
				>
					{result.ok ? (
						<CodeEditor
							value={result.output}
							readOnly
							language="json"
							placeholder={t('common.empty')}
							className="h-full w-full"
						/>
					) : (
						<div
							className={cn(
								"flex h-full flex-col gap-3 overflow-auto",
								"bg-bg-code px-4 py-4",
								"font-mono text-[12px] leading-[1.6]",
							)}
						>
							<div className="flex items-start gap-2 text-err">
								<AlertCircle
									size={14}
									strokeWidth={1.5}
									className="mt-0.5 shrink-0"
								/>
								<div className="flex flex-col gap-1">
									<span className="font-medium">{t('jsonFormatter.error.parse')}</span>
									<span className="text-fg-muted">{result.error}</span>
								</div>
							</div>
							<div
								className={cn(
									"mt-2 rounded-sm border border-border bg-bg-surface",
									"px-3 py-2 text-fg-muted text-[11.5px]",
								)}
							>
								<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
									{t('jsonFormatter.commonIssues', '常见问题')}
								</div>
								<ul className="list-disc pl-4 space-y-0.5">
									<li>{t('jsonFormatter.issue1', '检查是否使用了单引号 (JSON 仅支持双引号)')}</li>
									<li>{t('jsonFormatter.issue2', '检查最后一个属性是否多了逗号')}</li>
									<li>{t('jsonFormatter.issue3', '检查字符串中的转义字符是否正确')}</li>
								</ul>
							</div>
						</div>
					)}
				</EditorPanel>
			</div>
		</div>
	);
};

JsonFormatter.displayName = "JsonFormatter";

/* ═══════════════════════════════════════════════════════════════
   面包屑
   ═══════════════════════════════════════════════════════════════ */

interface BreadcrumbProps {
	items: string[];
}

const Breadcrumb = ({ items }: BreadcrumbProps) => {
	return (
		<div className="flex items-center gap-1.5 text-[12px]">
			<FileJson size={13} strokeWidth={1.5} className="text-fg-subtle" />
			{items.map((it, i) => (
				<span key={it} className="flex items-center gap-1.5">
					{i > 0 && <span className="text-fg-faint">/</span>}
					<span
						className={cn(
							i === items.length - 1 ? "font-medium text-fg" : "text-fg-muted",
						)}
					>
						{it}
					</span>
				</span>
			))}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   分段控制器
   ═══════════════════════════════════════════════════════════════ */

interface SegmentedProps {
	options: { label: string; value: string }[];
	value: string;
	onChange: (value: string) => void;
}

const Segmented = ({ options, value, onChange }: SegmentedProps) => {
	return (
		<div
			className={cn(
				"inline-flex items-center gap-0",
				"rounded-sm border border-border bg-bg-hover",
				"p-0.5",
			)}
			role="tablist"
		>
			{options.map((opt) => {
				const active = opt.value === value;
				return (
					<button
						key={opt.value}
						type="button"
						onClick={() => onChange(opt.value)}
						role="tab"
						aria-selected={active}
						className={cn(
							"px-2.5 py-0.5 text-[11px] font-medium rounded-xs",
							"transition-colors duration-100",
							active
								? "bg-bg-raised text-fg shadow-sm"
								: "text-fg-muted hover:text-fg",
						)}
					>
						{opt.label}
					</button>
				);
			})}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   编辑器面板 — 带头部 (文件名 + 语言 chip + 右侧 meta) 的容器
   ═══════════════════════════════════════════════════════════════ */

interface EditorPanelProps {
	/** 头部左侧的文件名 */
	title: string;
	/** 头部语言标签 (例如 "JSON" / "formatted") */
	lang?: string;
	/** 头部右侧元信息 (字节数 / 状态 chip 等) */
	rightMeta?: React.ReactNode;
	/** 容器追加 className */
	className?: string;
	/** 主体内容 (textarea / pre 等) */
	children: React.ReactNode;
}

/**
 * EditorPanel — 编辑器/代码块容器
 *
 * 设计要点:
 * - 头部 28px, 文件名使用等宽字体, 语言 chip 紧随其后
 * - 主体填满剩余高度, 由调用者决定具体渲染 (textarea / pre)
 * - 整体使用列布局, 父容器需限定高度 (例如 grid 单元格)
 */
const EditorPanel = ({
	title,
	lang,
	rightMeta,
	className,
	children,
}: EditorPanelProps) => {
	return (
		<div className={cn("flex min-h-0 flex-col bg-bg-code", className)}>
			{/* 头部 */}
			<div
				className={cn(
					"flex h-7 min-h-7 items-center gap-2 px-2.5",
					"border-b border-border bg-bg-surface",
					"text-[11px] text-fg-muted",
				)}
			>
				<span className="font-mono text-fg-muted">{title}</span>
				{lang && (
					<Chip variant="default" size="sm">
						{lang}
					</Chip>
				)}
				<span className="flex-1" />
				{rightMeta}
			</div>

			{/* 主体 */}
			<div className="min-h-0 flex-1 overflow-hidden">{children}</div>
		</div>
	);
};

EditorPanel.displayName = "EditorPanel";
