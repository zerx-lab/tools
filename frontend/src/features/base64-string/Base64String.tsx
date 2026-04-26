import { useMemo, useState } from "react";
import {
	ArrowLeftRight,
	Check,
	Copy,
	Code2,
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
import { encodeBase64, decodeBase64 } from "./lib";

/**
 * Base64String — Base64 字符串编/解码页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / Base64 字符串) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea) / 右输出 (CodeView)
 * - 方向切换: encode / decode 一键切换, 输入输出语义随之变化
 * - 状态指示: 输出区头部显示有效 / 错误 Chip
 * - 错误处理: 全部包在 try/catch 中, 友好显示错误信息, 不让组件崩溃
 */

/** 转换方向: encode = 文本→Base64, decode = Base64→文本 */
type Direction = "encode" | "decode";

/** 示例数据: 同时演示 ASCII / 中文 / emoji 多字节场景 */
const SAMPLE_TEXT = "你好, ztool! 👋 Base64 编码示例 — Hello, World!";
const SAMPLE_B64 = "5L2g5aW9LCB6dG9vbCEg8J+Riyi8gQmFzZTY0IOe8lueggeekuuS+iyDigJQgSGVsbG8sIFdvcmxkIQ==";

interface ConvertResult {
	ok: boolean;
	output: string;
	error?: string;
}

/**
 * 根据方向 + url-safe 选项计算输出
 *
 * 把所有可能抛错的逻辑集中在这里, 由调用方根据 result.ok 分支渲染.
 */
const runConvert = (
	input: string,
	direction: Direction,
	urlSafe: boolean,
): ConvertResult => {
	if (input.length === 0) {
		return { ok: true, output: "" };
	}
	try {
		const output =
			direction === "encode"
				? encodeBase64(input, urlSafe)
				: decodeBase64(input);
		return { ok: true, output };
	} catch (err) {
		return {
			ok: false,
			output: "",
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const Base64String = () => {
	const [direction, setDirection] = useState<Direction>("encode");
	const [urlSafe, setUrlSafe] = useState(false);
	const [input, setInput] = useState<string>(SAMPLE_TEXT);
	const [copied, setCopied] = useState(false);

	/** 实时计算输出 (输入 / 方向 / url-safe 变化时重算) */
	const result = useMemo(
		() => runConvert(input, direction, urlSafe),
		[input, direction, urlSafe],
	);

	/** 输入区右上角的字节 / 行数统计 */
	const inputStats = useMemo(() => measure(input), [input]);
	/** 输出区右上角的字节 / 行数统计 (仅在成功时显示) */
	const outputStats = useMemo(() => measure(result.output), [result.output]);

	/* ─── 工具栏动作 ─── */

	const handleClear = () => setInput("");

	const handleSample = () => {
		// 加载示例时, 顺带把方向调到能正确演示的那一侧
		setInput(direction === "encode" ? SAMPLE_TEXT : SAMPLE_B64);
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
	 * 切换方向 — 同时把当前输出搬到输入侧, 这样可以快速做"再编码 / 再解码"的链式操作
	 *
	 * 仅在输出有效时搬运, 否则避免把错误信息当作输入塞回去.
	 */
	const handleSwap = () => {
		const next: Direction = direction === "encode" ? "decode" : "encode";
		if (result.ok && result.output) {
			setInput(result.output);
		}
		setDirection(next);
	};

	/* ─── 渲染辅助 ─── */

	const inputTitle =
		direction === "encode" ? "input.txt" : "input.b64";
	const outputTitle =
		direction === "encode" ? "output.b64" : "output.txt";
	const inputLang = direction === "encode" ? "TEXT" : "Base64";
	const outputLang = direction === "encode" ? "Base64" : "TEXT";

	return (
		<ToolLayout
			title="Base64 字符串"
			category="转换器"
			icon={<Code2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					{/* 方向切换器 */}
					<DirectionSwitch
						value={direction}
						onChange={setDirection}
					/>

					{/* url-safe 切换 (仅 encode 时直观, decode 自动识别两种字符集) */}
					{direction === "encode" && (
						<button
							type="button"
							onClick={() => setUrlSafe((v) => !v)}
							className={
								urlSafe
									? "inline-flex items-center gap-1 h-[22px] px-2 rounded-sm border border-accent-line bg-accent-soft text-accent text-[11px] font-medium select-none"
									: "inline-flex items-center gap-1 h-[22px] px-2 rounded-sm border border-border-strong bg-bg-raised text-fg-muted hover:text-fg text-[11px] font-medium select-none"
							}
							title="url-safe: 使用 - _ 替换 + /, 去除 padding"
						>
							URL-safe
						</button>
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
									? "在此输入需要编码的文本…"
									: "在此粘贴 Base64 字符串 (支持标准 / url-safe / 缺失 padding)…"
							}
							aria-label="Base64 输入"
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
								whitespace={direction === "encode" ? "pre-wrap" : "pre-wrap"}
								emptyText={
									direction === "encode" ? "(等待输入)" : "(等待输入)"
								}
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

Base64String.displayName = "Base64String";

/* ═══════════════════════════════════════════════════════════════
   方向切换器 (encode / decode)
   ═══════════════════════════════════════════════════════════════ */

interface DirectionSwitchProps {
	value: Direction;
	onChange: (v: Direction) => void;
}

const DirectionSwitch = ({ value, onChange }: DirectionSwitchProps) => {
	const options: { label: string; value: Direction }[] = [
		{ label: "编码", value: "encode" },
		{ label: "解码", value: "decode" },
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
					<span className="font-medium">Base64 解析失败</span>
					<span className="text-fg-muted">{message}</span>
				</div>
			</div>
			<div className="mt-2 rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11.5px]">
				<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
					常见问题
				</div>
				<ul className="list-disc pl-4 space-y-0.5">
					<li>检查是否含有非 Base64 字符 (合法字符仅为 A-Z a-z 0-9 + / = -_)</li>
					<li>长度异常时尝试自动补 padding 仍不对齐, 可能输入截断</li>
					<li>url-safe 与标准混用没问题, 内部已自动归一化</li>
				</ul>
			</div>
		</div>
	);
};
