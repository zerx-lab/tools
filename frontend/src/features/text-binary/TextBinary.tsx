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
import { textToBinary, binaryToText } from "./lib";

/**
 * TextBinary — 文本 ↔ 二进制串 互转页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / 文本 ↔ 二进制) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea) / 右输出 (CodeView)
 * - 方向切换: encode (文本→二进制) / decode (二进制→文本)
 * - 分隔符配置: 空格 / 无 / 自定义 (仅 encode 方向有意义, decode 自动容忍空白)
 * - 错误处理: 全部包在 try/catch 中, 友好显示错误信息, 不让组件崩溃
 */

/** 转换方向: encode = 文本→二进制, decode = 二进制→文本 */
type Direction = "encode" | "decode";
/** 分隔符预设: space (空格) / none (无) / dash (短横) */
type SepPreset = "space" | "none" | "dash";

const SEP_VALUES: Record<SepPreset, string> = {
	space: " ",
	none: "",
	dash: "-",
};

/** 示例: ASCII + 中文混合, 演示多字节 UTF-8 展开 */
const SAMPLE_TEXT = "ztool 中";
const SAMPLE_BINARY =
	"01111010 01110100 01101111 01101111 01101100 00100000 11100100 10111000 10101101";

interface ConvertResult {
	ok: boolean;
	output: string;
	error?: string;
}

/**
 * 根据方向 / 分隔符计算输出
 *
 * 把所有可能抛错的逻辑集中在这里, 由调用方根据 result.ok 分支渲染.
 */
const runConvert = (
	input: string,
	direction: Direction,
	separator: string,
): ConvertResult => {
	if (input.length === 0) {
		return { ok: true, output: "" };
	}
	try {
		const output =
			direction === "encode"
				? textToBinary(input, separator)
				: binaryToText(input);
		return { ok: true, output };
	} catch (err) {
		return {
			ok: false,
			output: "",
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const TextBinary = () => {
	const [direction, setDirection] = useState<Direction>("encode");
	const [sepPreset, setSepPreset] = useState<SepPreset>("space");
	const [input, setInput] = useState<string>(SAMPLE_TEXT);
	const [copied, setCopied] = useState(false);

	const separator = SEP_VALUES[sepPreset];

	const result = useMemo(
		() => runConvert(input, direction, separator),
		[input, direction, separator],
	);

	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(result.output), [result.output]);

	/* ─── 工具栏动作 ─── */

	const handleClear = () => setInput("");

	const handleSample = () => {
		setInput(direction === "encode" ? SAMPLE_TEXT : SAMPLE_BINARY);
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

	const inputTitle = direction === "encode" ? "input.txt" : "input.bin";
	const outputTitle = direction === "encode" ? "output.bin" : "output.txt";
	const inputLang = direction === "encode" ? "TEXT" : "BIN";
	const outputLang = direction === "encode" ? "BIN" : "TEXT";

	return (
		<ToolLayout
			title="文本 ↔ 二进制"
			category="转换器"
			icon={<Binary size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<DirectionSwitch value={direction} onChange={setDirection} />

					{/* 分隔符切换 (仅 encode 方向有意义) */}
					{direction === "encode" && (
						<SeparatorSwitch value={sepPreset} onChange={setSepPreset} />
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
									? "在此输入需要编码的文本 (支持中文 / emoji)…"
									: "在此粘贴 0/1 二进制串 (任意空白分隔, 或完全无分隔)…"
							}
							aria-label="文本-二进制输入"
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

TextBinary.displayName = "TextBinary";

/* ═══════════════════════════════════════════════════════════════
   方向切换器 (encode / decode)
   ═══════════════════════════════════════════════════════════════ */

interface DirectionSwitchProps {
	value: Direction;
	onChange: (v: Direction) => void;
}

const DirectionSwitch = ({ value, onChange }: DirectionSwitchProps) => {
	const options: { label: string; value: Direction }[] = [
		{ label: "文本→二进制", value: "encode" },
		{ label: "二进制→文本", value: "decode" },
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
   分隔符切换器 (空格 / 无 / 短横)
   ═══════════════════════════════════════════════════════════════ */

interface SeparatorSwitchProps {
	value: SepPreset;
	onChange: (v: SepPreset) => void;
}

const SeparatorSwitch = ({ value, onChange }: SeparatorSwitchProps) => {
	const options: { label: string; value: SepPreset; hint: string }[] = [
		{ label: "空格", value: "space", hint: "每个字节用空格分隔 (推荐)" },
		{ label: "无", value: "none", hint: "字节首尾相连, 无分隔" },
		{ label: "-", value: "dash", hint: "用短横线 - 分隔" },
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
					<span className="font-medium">二进制解析失败</span>
					<span className="text-fg-muted">{message}</span>
				</div>
			</div>
			<div className="mt-2 rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11.5px]">
				<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
					常见问题
				</div>
				<ul className="list-disc pl-4 space-y-0.5">
					<li>检查输入是否仅包含 0 和 1, 以及空白分隔字符</li>
					<li>剥离空白后总长度必须是 8 的倍数 (按字节切分)</li>
					<li>多字节字符 (中文 / emoji) 会展开为多组 8 位段</li>
					<li>解码失败可能是字节序列不构成合法 UTF-8</li>
				</ul>
			</div>
		</div>
	);
};
