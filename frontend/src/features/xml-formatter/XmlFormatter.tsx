import { useMemo, useState } from "react";
import {
	Check,
	Copy,
	FileCode2,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	CodeView,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip } from "../../components/ui";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { cn } from "../../lib/cn";
import { formatXml, minifyXml } from "./lib";

/**
 * XmlFormatter — XML 格式化 / 压缩页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 模式切换 (format / minify) + 缩进选择 + 操作按钮
 * - 主体 IOSplit: 左输入 / 右输出
 * - 错误处理: 任何运行时异常都用 StatusBadge + ErrorPane 友好显示
 */

type ViewMode = "format" | "minify";
type IndentMode = 2 | 4;

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<bookstore>
  <book id="1" lang="en"><title>Refactoring</title><author>Martin Fowler</author><year>1999</year></book>
  <book id="2" lang="zh"><title>代码整洁之道</title><author>Robert C. Martin</author><year>2008</year></book>
  <!-- 末尾注释 -->
</bookstore>`;

interface ConvertResult {
	ok: boolean;
	output: string;
	error?: string;
}

/**
 * 根据模式计算输出
 *
 * - format: formatXml(input, indent)
 * - minify: minifyXml(input)
 */
const runConvert = (
	input: string,
	mode: ViewMode,
	indent: IndentMode,
): ConvertResult => {
	if (input.trim().length === 0) return { ok: true, output: "" };
	try {
		const out = mode === "format" ? formatXml(input, indent) : minifyXml(input);
		return { ok: true, output: out };
	} catch (err) {
		return {
			ok: false,
			output: "",
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const XmlFormatter = () => {
	const [input, setInput] = useState<string>(SAMPLE_XML);
	const [mode, setMode] = useState<ViewMode>("format");
	const [indent, setIndent] = useState<IndentMode>(2);
	const [copied, setCopied] = useState(false);

	const result = useMemo(
		() => runConvert(input, mode, indent),
		[input, mode, indent],
	);
	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(result.output), [result.output]);

	const handleCopy = async () => {
		if (!result.ok || !result.output) return;
		const ok = await copyToClipboard(result.output);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleSample = () => setInput(SAMPLE_XML);
	const handleClear = () => setInput("");

	return (
		<ToolLayout
			title="XML 格式化"
			category="数据"
			icon={<FileCode2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					{/* 模式切换 */}
					<Segmented
						options={[
							{ label: "格式化", value: "format" },
							{ label: "压缩", value: "minify" },
						]}
						value={mode}
						onChange={(v) => setMode(v as ViewMode)}
					/>

					{/* 缩进选择, 仅 format 模式下展示 */}
					{mode === "format" && (
						<Segmented
							options={[
								{ label: "2", value: "2" },
								{ label: "4", value: "4" },
							]}
							value={String(indent)}
							onChange={(v) => setIndent(Number(v) as IndentMode)}
						/>
					)}

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
					>
						示例
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
					>
						清空
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copied ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopy}
						disabled={!result.ok || !result.output}
					>
						{copied ? "已复制" : "复制"}
					</Button>
				</>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.xml"
						lang="XML"
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{inputStats.bytes} B · {inputStats.lines} 行
							</span>
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							placeholder="在此粘贴 XML…"
							aria-label="XML 输入"
							language="xml"
						/>
					</Panel>
				}
				right={
					<Panel
						title={mode === "format" ? "output.xml" : "output.min.xml"}
						lang={mode === "format" ? "formatted" : "minified"}
						rightMeta={
							<div className="flex items-center gap-1.5">
								{result.ok ? (
									result.output ? (
										<StatusBadge state="ok">有效</StatusBadge>
									) : (
										<Chip variant="default" size="sm">
											等待输入
										</Chip>
									)
								) : (
									<StatusBadge state="err">解析错误</StatusBadge>
								)}
								{result.ok && result.output && (
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B · {outputStats.lines} 行
									</span>
								)}
							</div>
						}
					>
						{result.ok ? (
							<CodeView
								value={result.output}
								whitespace={mode === "format" ? "pre" : "pre-wrap"}
								emptyText="(等待输入)"
								language="xml"
							/>
						) : (
							<ErrorPane message={result.error ?? "未知错误"} />
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

XmlFormatter.displayName = "XmlFormatter";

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
						role="tab"
						aria-selected={active}
						onClick={() => onChange(opt.value)}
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
   错误展示
   ═══════════════════════════════════════════════════════════════ */

interface ErrorPaneProps {
	message: string;
}

const ErrorPane = ({ message }: ErrorPaneProps) => {
	return (
		<div className="flex h-full flex-col gap-3 overflow-auto bg-bg-code px-4 py-4 font-mono text-[12px] leading-[1.6]">
			<div className="flex items-start gap-2 text-err">
				<AlertCircle
					size={14}
					strokeWidth={1.5}
					className="mt-0.5 shrink-0"
				/>
				<div className="flex flex-col gap-1">
					<span className="font-medium">XML 解析失败</span>
					<span className="text-fg-muted whitespace-pre-wrap">{message}</span>
				</div>
			</div>
		</div>
	);
};
