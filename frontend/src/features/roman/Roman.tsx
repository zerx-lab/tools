import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	ArrowLeftRight,
	Check,
	Copy,
	ListOrdered,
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
import { toRoman, fromRoman } from "./lib";

/**
 * Roman — 罗马数字 ↔ 整数 互转页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / 罗马数字) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea) / 右输出 (CodeView)
 * - 方向切换: encode (整数→罗马) / decode (罗马→整数)
 * - 输入侧支持每行一个数据, 多行批量转换
 * - 错误处理: 单行失败不影响其它行, 失败行原样回填并标注错误
 *
 * 支持范围: 1-3999 (传统罗马数字的有效范围)
 */

/** 转换方向: encode = 整数→罗马, decode = 罗马→整数 */
type Direction = "encode" | "decode";

/** 示例 (多行展示批量转换能力) */
const SAMPLE_NUMBERS = ["1", "4", "9", "58", "1994", "2024", "3999"].join("\n");
const SAMPLE_ROMANS = ["I", "IV", "IX", "LVIII", "MCMXCIV", "MMXXIV", "MMMCMXCIX"].join("\n");

interface LineResult {
	/** 原始行 (剥离前后空白前) */
	raw: string;
	/** 转换后的输出, 失败时为空串 */
	output: string;
	/** 是否成功 */
	ok: boolean;
	/** 失败原因 */
	error?: string;
}

interface ConvertResult {
	/** 整体是否全部成功 (用于状态徽章) */
	ok: boolean;
	/** 拼接后的输出 (供复制) */
	output: string;
	/** 每一行的明细 (供错误面板展示) */
	lines: LineResult[];
	/** 整体错误提示 (例如全部空) */
	error?: string;
}

/**
 * 单行转换 — 把一段输入按方向解析为整数或罗马
 *
 * 失败抛错, 由调用方包 try/catch 收集.
 */
const convertOne = (raw: string, direction: Direction): string => {
	if (direction === "encode") {
		// encode: 输入应为一个整数
		const trimmed = raw.trim();
		if (trimmed.length === 0) {
			throw new Error("空行无法转换");
		}
		// 严格校验: 仅允许整数 (含可选 +)
		if (!/^\+?\d+$/.test(trimmed)) {
			throw new Error(`"${trimmed}" 不是合法整数`);
		}
		const n = Number(trimmed);
		return toRoman(n);
	}
	// decode: 输入应为罗马数字
	return String(fromRoman(raw));
};

/**
 * 多行批量转换
 *
 * - 输入按 \n 切分, 每行单独转换
 * - 单行失败不会终止整体, 错误信息记录在 lines 中
 * - 输出仅包含成功的行, 失败行不写入 (避免污染复制内容)
 *   完整的成功/失败明细在 lines 中, 由 UI 决定如何展示
 */
const runConvert = (input: string, direction: Direction): ConvertResult => {
	if (input.length === 0) {
		return { ok: true, output: "", lines: [] };
	}
	const rawLines = input.split("\n");
	const lines: LineResult[] = rawLines.map((raw) => {
		// 完全空行直接跳过 (不算错也不算成功)
		if (raw.trim().length === 0) {
			return { raw, output: "", ok: true };
		}
		try {
			const out = convertOne(raw, direction);
			return { raw, output: out, ok: true };
		} catch (err) {
			return {
				raw,
				output: "",
				ok: false,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	});
	// 整体仅在每个非空行都成功时才算 ok
	const allOk = lines.every((l) => l.ok);
	// 输出: 跟输入按行对齐, 成功的行写入结果, 失败的行写空 (保持行号一致)
	const output = lines
		.map((l) => (l.ok ? l.output : ""))
		.join("\n")
		.replace(/\n+$/, ""); // 去掉末尾多余的换行, 避免复制时多一行空
	return {
		ok: allOk,
		output,
		lines,
	};
};

export const Roman = () => {
	const { t } = useTranslation();
	const [direction, setDirection] = useState<Direction>("encode");
	const [input, setInput] = useState<string>(SAMPLE_NUMBERS);
	const [copied, setCopied] = useState(false);

	const result = useMemo(
		() => runConvert(input, direction),
		[input, direction],
	);

	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(result.output), [result.output]);

	/** 失败行汇总, 供错误面板展示 */
	const failedLines = useMemo(
		() => result.lines.filter((l) => !l.ok),
		[result.lines],
	);

	/* ─── 工具栏动作 ─── */

	const handleClear = () => setInput("");

	const handleSample = () => {
		setInput(direction === "encode" ? SAMPLE_NUMBERS : SAMPLE_ROMANS);
	};

	const handleCopy = async () => {
		if (!result.output) return;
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
		if (result.output) {
			setInput(result.output);
		}
		setDirection(next);
	};

	/* ─── 渲染辅助 ─── */

	const inputTitle =
		direction === "encode" ? "input.numbers" : "input.roman";
	const outputTitle =
		direction === "encode" ? "output.roman" : "output.numbers";
	const inputLang = direction === "encode" ? "INT" : "ROMAN";
	const outputLang = direction === "encode" ? "ROMAN" : "INT";

	return (
		<ToolLayout
			title={t("tools.roman.name")}
			category={t("groups.converter")}
			icon={<ListOrdered size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<DirectionSwitch value={direction} onChange={setDirection} />

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					<Button
						variant="default"
						size="sm"
						leftIcon={<ArrowLeftRight size={11} strokeWidth={1.5} />}
						onClick={handleSwap}
						title={t("roman.swapTitle", "切换方向（并把输出搬到输入侧）")}
					>
						{t("common.swap")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("roman.sampleTitle", "加载示例数据（多行）")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("roman.clearTitle", "清空输入")}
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
						disabled={!result.output}
					>
						{copied ? t("common.copied") : t("common.copy")}
					</Button>
				</>
			}
			footer={
				<span>
					{t(
						"roman.footer",
						"支持范围: 1-3999 · 多行批量转换 · 大小写不敏感 · 减法形式 (IV / IX / XL / XC / CD / CM)",
					)}
				</span>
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
									? t("roman.encodePlaceholder", "在此输入整数（1-3999），每行一个…")
									: t("roman.decodePlaceholder", "在此输入罗马数字，每行一个（大小写不敏感）…")
							}
							aria-label={t("roman.inputAriaLabel", "罗马数字输入")}
						/>
					</Panel>
				}
				right={
					<Panel
						title={outputTitle}
						lang={outputLang}
						rightMeta={
							<div className="flex items-center gap-1.5">
								{result.output ? (
									result.ok ? (
										<StatusBadge state="ok">{t("common.valid")}</StatusBadge>
									) : (
										<StatusBadge state="warn">
											{t("roman.failedLines", { count: failedLines.length, defaultValue: `${failedLines.length} 行失败` })}
										</StatusBadge>
									)
								) : failedLines.length > 0 ? (
									<StatusBadge state="err">{t("common.error")}</StatusBadge>
								) : (
									<Chip variant="default" size="sm">
										{t("common.waitingInput")}
									</Chip>
								)}
								{result.output && (
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B · {outputStats.lines} {t("common.lines")}
									</span>
								)}
							</div>
						}
					>
						{failedLines.length === 0 ? (
							<CodeView
								value={result.output}
								whitespace="pre-wrap"
								emptyText={t("common.empty")}
							/>
						) : (
							<MixedPane
								output={result.output}
								failed={failedLines}
							/>
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

Roman.displayName = "Roman";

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
		{ label: t("roman.direction.toRoman"), value: "encode" },
		{ label: t("roman.direction.fromRoman"), value: "decode" },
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
   混合展示面板 — 上方为成功输出, 下方列出失败行
   ═══════════════════════════════════════════════════════════════ */

interface MixedPaneProps {
	output: string;
	failed: LineResult[];
}

const MixedPane = ({ output, failed }: MixedPaneProps) => {
	const { t } = useTranslation();
	return (
		<div className="flex h-full flex-col">
			{/* 上半: 成功部分 (固定占据约一半高度, 不足时收缩) */}
			{output && (
				<div className="min-h-0 flex-1 overflow-hidden border-b border-border">
					<CodeView
						value={output}
						whitespace="pre-wrap"
						emptyText={t("roman.noSuccessLines", "（无成功的行）")}
					/>
				</div>
			)}
			{/* 下半: 失败明细 */}
			<div className="scrollbar-thin max-h-[60%] overflow-auto bg-bg-code px-4 py-3">
				<div className="flex items-start gap-2 text-err mb-2">
					<AlertCircle
						size={14}
						strokeWidth={1.5}
						className="mt-0.5 shrink-0"
					/>
					<span className="text-[12px] font-medium">
						{t("roman.parseFailedCount", { count: failed.length, defaultValue: `${failed.length} 行解析失败` })}
					</span>
				</div>
				<ul className="flex flex-col gap-1.5 font-mono text-[11.5px]">
					{failed.map((l, i) => (
						<li
							key={`${i}-${l.raw}`}
							className="rounded-sm border border-border bg-bg-surface px-2.5 py-1.5"
						>
							<div className="text-fg truncate">
								{l.raw || t("roman.emptyLine", "（空行）")}
							</div>
							<div className="text-err text-[11px]">{l.error}</div>
						</li>
					))}
				</ul>
				<div className="mt-3 rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11.5px]">
					<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
						{t("roman.commonIssues", "常见问题")}
					</div>
					<ul className="list-disc pl-4 space-y-0.5">
						<li>{t("roman.errorIssue1", "整数→罗马：仅支持 1-3999 之间的整数")}</li>
						<li>{t("roman.errorIssue2", "罗马→整数：仅允许字符 I V X L C D M（大小写不敏感）")}</li>
						<li>{t("roman.errorIssue3", "不允许 IIII / VV / IL / IC 等不合法形态")}</li>
						<li>{t("roman.errorIssue4", "支持减法形式：IV (4) / IX (9) / XL (40) / XC (90) / CD (400) / CM (900)")}</li>
					</ul>
				</div>
			</div>
		</div>
	);
};
