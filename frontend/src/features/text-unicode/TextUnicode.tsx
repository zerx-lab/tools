import { useMemo, useState } from "react";
import {
	ArrowLeftRight,
	Check,
	Copy,
	Binary,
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
import { textToUnicode, unicodeToText } from "./lib";

/**
 * TextUnicode — 文本 ↔ Unicode 转义序列 互转页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / 文本 ↔ Unicode) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea) / 右输出 (CodeView)
 * - 方向切换: encode (文本→Unicode) / decode (Unicode→文本)
 * - 输出格式 (仅 encode): \uXXXX / 0xXXXX / 十进制
 * - 解码自动识别 \uXXXX / \u{XXXXX} / 0xXXXX 三种格式
 * - 错误处理: 全部包在 try/catch 中, 友好显示错误信息, 不让组件崩溃
 */

/** 转换方向: encode = 文本→Unicode, decode = Unicode→文本 */
type Direction = "encode" | "decode";
/** 输出格式: u (\uXXXX) / hex (0xXXXX) / decimal (十进制) */
type Format = "u" | "hex" | "decimal";

/** 示例: ASCII + 中文 + emoji 混合 */
const SAMPLE_TEXT = "中文 😀 abc";
const SAMPLE_ENCODED = "\\u4e2d\\u6587\\u0020\\u{1f600}\\u0020\\u0061\\u0062\\u0063";

interface ConvertResult {
	ok: boolean;
	output: string;
	error?: string;
}

/**
 * 根据方向 / 格式计算输出
 *
 * 把所有可能抛错的逻辑集中在这里, 由调用方根据 result.ok 分支渲染.
 */
const runConvert = (
	input: string,
	direction: Direction,
	format: Format,
): ConvertResult => {
	if (input.length === 0) {
		return { ok: true, output: "" };
	}
	try {
		const output =
			direction === "encode"
				? textToUnicode(input, format)
				: unicodeToText(input);
		return { ok: true, output };
	} catch (err) {
		return {
			ok: false,
			output: "",
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const TextUnicode = () => {
	const [direction, setDirection] = useState<Direction>("encode");
	const [format, setFormat] = useState<Format>("u");
	const [input, setInput] = useState<string>(SAMPLE_TEXT);
	const [copied, setCopied] = useState(false);

	const result = useMemo(
		() => runConvert(input, direction, format),
		[input, direction, format],
	);

	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(result.output), [result.output]);

	/* ─── 工具栏动作 ─── */

	const handleClear = () => setInput("");

	const handleSample = () => {
		setInput(direction === "encode" ? SAMPLE_TEXT : SAMPLE_ENCODED);
	};

	const handleCopy = async () => {
		if (!result.ok || !result.output) return;
		const ok = await copyToClipboard(result.output);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	/**
	 * 切换方向 — 同时把当前输出搬到输入侧, 实现链式 encode → decode
	 */
	const handleSwap = () => {
		const next: Direction = direction === "encode" ? "decode" : "encode";
		if (result.ok && result.output) {
			setInput(result.output);
		}
		setDirection(next);
	};

	/* ─── 渲染辅助 ─── */

	const inputTitle = direction === "encode" ? "input.txt" : "input.uni";
	const outputTitle = direction === "encode" ? "output.uni" : "output.txt";
	const inputLang = direction === "encode" ? "TEXT" : "UNICODE";
	const outputLang = direction === "encode" ? "UNICODE" : "TEXT";

	return (
		<ToolLayout
			title="文本 ↔ Unicode"
			category="转换器"
			icon={<Binary size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<DirectionSwitch value={direction} onChange={setDirection} />

					{/* 输出格式 (仅 encode 方向有意义, decode 自动识别多格式) */}
					{direction === "encode" && (
						<FormatSwitch value={format} onChange={setFormat} />
					)}

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					<Button
						variant="default"
						size="sm"
						leftIcon={<ArrowLeftRight size={11} strokeWidth={1.5} />}
						onClick={handleSwap}
						title="切换方向 (并把输出搬到输入侧)"
					>
						互换
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title="加载示例数据"
					>
						示例
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title="清空输入"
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
						title={inputTitle}
						lang={inputLang}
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
							placeholder={
								direction === "encode"
									? "在此输入需要转义的文本 (支持中文 / emoji)…"
									: "在此粘贴 Unicode 序列 (支持 \\uXXXX / \\u{XXXXX} / 0xXXXX)…"
							}
							aria-label="文本-Unicode 输入"
						/>
					</Panel>
				}
				right={
					<Panel
						title={outputTitle}
						lang={outputLang}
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
								whitespace="pre-wrap"
								emptyText="(等待输入)"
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

TextUnicode.displayName = "TextUnicode";

/* ═══════════════════════════════════════════════════════════════
   方向切换器 (encode / decode)
   ═══════════════════════════════════════════════════════════════ */

interface DirectionSwitchProps {
	value: Direction;
	onChange: (v: Direction) => void;
}

const DirectionSwitch = ({ value, onChange }: DirectionSwitchProps) => {
	const options: { label: string; value: Direction }[] = [
		{ label: "文本→Unicode", value: "encode" },
		{ label: "Unicode→文本", value: "decode" },
	];
	return (
		<div
			className="inline-flex items-center gap-0 rounded-sm border border-border bg-bg-hover p-0.5"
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
						className={
							active
								? "px-2.5 py-0.5 text-[11px] font-medium rounded-xs bg-bg-raised text-fg shadow-sm transition-colors duration-100"
								: "px-2.5 py-0.5 text-[11px] font-medium rounded-xs text-fg-muted hover:text-fg transition-colors duration-100"
						}
					>
						{opt.label}
					</button>
				);
			})}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   输出格式切换器 (\uXXXX / 0xXXXX / 十进制)
   ═══════════════════════════════════════════════════════════════ */

interface FormatSwitchProps {
	value: Format;
	onChange: (v: Format) => void;
}

const FormatSwitch = ({ value, onChange }: FormatSwitchProps) => {
	const options: { label: string; value: Format; hint: string }[] = [
		{ label: "\\u", value: "u", hint: "BMP 内 \\uXXXX, 超出 BMP 用 \\u{XXXXX}" },
		{ label: "0x", value: "hex", hint: "0xXXXX 形式, 空格分隔, 大写" },
		{ label: "十进制", value: "decimal", hint: "十进制码点, 空格分隔" },
	];
	return (
		<div
			className="inline-flex items-center gap-0 rounded-sm border border-border bg-bg-hover p-0.5"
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
						title={opt.hint}
						onClick={() => onChange(opt.value)}
						className={
							active
								? "px-2.5 py-0.5 text-[11px] font-medium rounded-xs bg-bg-raised text-fg shadow-sm transition-colors duration-100"
								: "px-2.5 py-0.5 text-[11px] font-medium rounded-xs text-fg-muted hover:text-fg transition-colors duration-100"
						}
					>
						{opt.label}
					</button>
				);
			})}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   错误展示面板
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
					<span className="font-medium">Unicode 解析失败</span>
					<span className="text-fg-muted">{message}</span>
				</div>
			</div>
			<div className="mt-2 rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11.5px]">
				<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
					支持的格式
				</div>
				<ul className="list-disc pl-4 space-y-0.5">
					<li>\uXXXX — 固定 4 位十六进制 (BMP)</li>
					<li>\u{"{XXXXX}"} — 1-6 位十六进制, 全 Unicode 范围</li>
					<li>0xXXXX — 任意位数十六进制前缀</li>
					<li>未匹配到任何模式的字符会原样保留</li>
					<li>非法码点 (越界 / 代理区) 会保留原文片段, 不抛错</li>
				</ul>
			</div>
		</div>
	);
};
