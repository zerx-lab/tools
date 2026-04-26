import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	ArrowLeftRight,
	Check,
	Copy,
	Link2,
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
import { encodeUrl, decodeUrl } from "./lib";

/**
 * UrlEncode — URL 编/解码页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / URL 编码) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea) / 右输出 (CodeView)
 * - 方向切换: encode / decode
 * - 编码模式: component (encodeURIComponent) / full (encodeURI)
 * - 错误处理: 全部包在 try/catch 中, 友好显示错误信息, 不让组件崩溃
 */

/** 转换方向: encode = 文本→URL, decode = URL→文本 */
type Direction = "encode" | "decode";
/** 编码模式: component = 全保留字符编码; full = 保留 URL 结构字符 */
type EncodeMode = "component" | "full";

/** 示例: 一个含中文 / 空格 / 特殊字符的 URL */
const SAMPLE_TEXT = "https://example.com/搜索?q=hello world&lang=zh-CN#标题";
const SAMPLE_ENCODED =
	"https%3A%2F%2Fexample.com%2F%E6%90%9C%E7%B4%A2%3Fq%3Dhello%20world%26lang%3Dzh-CN%23%E6%A0%87%E9%A2%98";

interface ConvertResult {
	ok: boolean;
	output: string;
	error?: string;
}

/**
 * 根据方向 / 模式计算输出
 *
 * 把所有可能抛错的逻辑集中在这里, 由调用方根据 result.ok 分支渲染.
 */
const runConvert = (
	input: string,
	direction: Direction,
	mode: EncodeMode,
): ConvertResult => {
	if (input.length === 0) {
		return { ok: true, output: "" };
	}
	try {
		const output =
			direction === "encode" ? encodeUrl(input, mode) : decodeUrl(input);
		return { ok: true, output };
	} catch (err) {
		return {
			ok: false,
			output: "",
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const UrlEncode = () => {
	const { t } = useTranslation();
	const [direction, setDirection] = useState<Direction>("encode");
	const [mode, setMode] = useState<EncodeMode>("component");
	const [input, setInput] = useState<string>(SAMPLE_TEXT);
	const [copied, setCopied] = useState(false);

	const result = useMemo(
		() => runConvert(input, direction, mode),
		[input, direction, mode],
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

	const inputTitle = direction === "encode" ? "input.txt" : "input.url";
	const outputTitle = direction === "encode" ? "output.url" : "output.txt";
	const inputLang = direction === "encode" ? "TEXT" : "URL";
	const outputLang = direction === "encode" ? "URL" : "TEXT";

	return (
		<ToolLayout
			title={t("tools.url-encode.name")}
			category={t("groups.converter")}
			icon={<Link2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<DirectionSwitch value={direction} onChange={setDirection} />

					{/* 编码模式 (仅 encode 方向有意义) */}
					{direction === "encode" && (
						<ModeSwitch value={mode} onChange={setMode} />
					)}

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					<Button
						variant="default"
						size="sm"
						leftIcon={<ArrowLeftRight size={11} strokeWidth={1.5} />}
						onClick={handleSwap}
						title={t("urlEncode.swapTitle", "切换方向（并把输出搬到输入侧）")}
					>
						{t("common.swap")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("urlEncode.sampleTitle", "加载示例数据")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("urlEncode.clearTitle", "清空输入")}
					>
						{t("common.clear")}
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
						{copied ? t("common.copied") : t("common.copy")}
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
								{inputStats.bytes} B · {inputStats.lines} {t("common.lines")}
							</span>
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							placeholder={
								direction === "encode"
									? t("urlEncode.inputPlaceholder")
									: t(
											"urlEncode.decodePlaceholder",
											"在此粘贴 URL 编码字符串（支持 + 转空格）…",
										)
							}
							aria-label={t("urlEncode.inputAriaLabel", "URL 编码输入")}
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
										<StatusBadge state="ok">{t("common.valid")}</StatusBadge>
									) : (
										<Chip variant="default" size="sm">
											{t("common.waitingInput")}
										</Chip>
									)
								) : (
									<StatusBadge state="err">{t("common.error")}</StatusBadge>
								)}
								{result.ok && result.output && (
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B · {outputStats.lines}{" "}
										{t("common.lines")}
									</span>
								)}
							</div>
						}
					>
						{result.ok ? (
							<CodeView
								value={result.output}
								whitespace="pre-wrap"
								emptyText={t("common.empty")}
							/>
						) : (
							<ErrorPane message={result.error ?? t("common.unknown")} />
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

UrlEncode.displayName = "UrlEncode";

/* ═══════════════════════════════════════════════════════════════
   方向切换器 (encode / decode)
   ═══════════════════════════════════════════════════════════════ */

interface DirectionSwitchProps {
	value: Direction;
	onChange: (v: Direction) => void;
}

const DirectionSwitch = ({ value, onChange }: DirectionSwitchProps) => {
	const { t } = useTranslation();
	const options: { label: string; value: Direction }[] = [
		{ label: t("urlEncode.direction.encode"), value: "encode" },
		{ label: t("urlEncode.direction.decode"), value: "decode" },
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
   编码模式切换器 (component / full)
   ═══════════════════════════════════════════════════════════════ */

interface ModeSwitchProps {
	value: EncodeMode;
	onChange: (v: EncodeMode) => void;
}

const ModeSwitch = ({ value, onChange }: ModeSwitchProps) => {
	const { t } = useTranslation();
	const options: { label: string; value: EncodeMode; hint: string }[] = [
		{
			label: "Component",
			value: "component",
			hint: t(
				"urlEncode.modeComponentHint",
				"encodeURIComponent — 全部保留字符也会被编码（适合 URL 参数）",
			),
		},
		{
			label: "Full URL",
			value: "full",
			hint: t(
				"urlEncode.modeFullHint",
				"encodeURI — 保留 : / ? # & = 等结构字符",
			),
		},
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
	const { t } = useTranslation();
	return (
		<div className="flex h-full flex-col gap-3 overflow-auto bg-bg-code px-4 py-4 font-mono text-[12px] leading-[1.6]">
			<div className="flex items-start gap-2 text-err">
				<AlertCircle
					size={14}
					strokeWidth={1.5}
					className="mt-0.5 shrink-0"
				/>
				<div className="flex flex-col gap-1">
					<span className="font-medium">
						{t("urlEncode.parseErrorTitle", "URL 解析失败")}
					</span>
					<span className="text-fg-muted">{message}</span>
				</div>
			</div>
			<div className="mt-2 rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11.5px]">
				<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
					{t("urlEncode.commonIssues", "常见问题")}
				</div>
				<ul className="list-disc pl-4 space-y-0.5">
					<li>
						{t(
							"urlEncode.errorIssue1",
							"检查 % 后是否跟了完整的两位十六进制字符（例如 %20）",
						)}
					</li>
					<li>
						{t(
							"urlEncode.errorIssue2",
							"多字节字符（UTF-8）的 % 序列是否被截断",
						)}
					</li>
					<li>
						{t(
							"urlEncode.errorIssue3",
							"表单语义下 + 会被解码为空格，如不想要请先把 + 替换为 %2B",
						)}
					</li>
					<li>
						{t(
							"urlEncode.errorIssue4",
							"编码方向若选错，把 encode / decode 互换试试",
						)}
					</li>
				</ul>
			</div>
		</div>
	);
};
