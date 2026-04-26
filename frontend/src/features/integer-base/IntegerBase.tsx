import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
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
import { parseToBigInt, formatBigInt } from "./lib";

/**
 * IntegerBase — 任意进制 (2-36) 整数互转页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / 整数进制) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea + 进制选择) / 右输出 (4 个常用进制并行展示)
 * - 输入侧支持任意进制 (2-36, 通过下拉选择)
 * - 输出侧并行展示 BIN / OCT / DEC / HEX 四种最常用结果, 一目了然
 * - 全程使用 BigInt, 支持任意大整数
 * - 错误处理: 全部包在 try/catch 中, 友好显示错误信息, 不让组件崩溃
 */

/** 输入侧支持的进制下拉选项 (常用 + 36 进制兜底) */
const INPUT_BASE_OPTIONS: ReadonlyArray<{ label: string; value: number }> = [
	{ label: "2 (BIN)", value: 2 },
	{ label: "8 (OCT)", value: 8 },
	{ label: "10 (DEC)", value: 10 },
	{ label: "16 (HEX)", value: 16 },
	{ label: "32", value: 32 },
	{ label: "36", value: 36 },
];

/** 输出侧并行展示的四种进制 (仅保留结构信息, label 在组件内用 t() 生成) */
const OUTPUT_BASE_KEYS: ReadonlyArray<{ key: string; base: number }> = [
	{ key: "bin", base: 2 },
	{ key: "oct", base: 8 },
	{ key: "dec", base: 10 },
	{ key: "hex", base: 16 },
];

/** 示例: 一个含义丰富的中等整数 */
const SAMPLE_VALUES: Record<number, string> = {
	2: "11111111",
	8: "377",
	10: "255",
	16: "FF",
	32: "7V",
	36: "73",
};

interface ConvertResult {
	ok: boolean;
	/** 解析得到的 bigint, 用于在多个进制下并行 format */
	value?: bigint;
	error?: string;
}

/**
 * 解析输入为 bigint, 失败时返回 error
 *
 * 把所有可能抛错的逻辑集中在这里, 由调用方根据 result.ok 分支渲染.
 */
const runParse = (input: string, base: number): ConvertResult => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return { ok: true };
	}
	try {
		const value = parseToBigInt(trimmed, base);
		return { ok: true, value };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const IntegerBase = () => {
	const { t } = useTranslation();
	const [fromBase, setFromBase] = useState<number>(10);
	const [input, setInput] = useState<string>(SAMPLE_VALUES[10]);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(() => runParse(input, fromBase), [input, fromBase]);

	const inputStats = useMemo(() => measure(input), [input]);

	/** 翻译后的进制标签 */
	const baseLabels = useMemo(
		() => ({
			bin: t("integerBase.labels.binary"),
			oct: t("integerBase.labels.octal"),
			dec: t("integerBase.labels.decimal"),
			hex: t("integerBase.labels.hex"),
		}),
		[t],
	);

	/**
	 * 把 bigint 在 4 种进制下都格式化, 失败时给空串
	 */
	const outputs = useMemo(() => {
		if (!result.ok || result.value === undefined) {
			return OUTPUT_BASE_KEYS.map((o) => ({
				...o,
				label: baseLabels[o.key as keyof typeof baseLabels] ?? o.key,
				text: "",
			}));
		}
		return OUTPUT_BASE_KEYS.map((o) => {
			try {
				return {
					...o,
					label: baseLabels[o.key as keyof typeof baseLabels] ?? o.key,
					text: formatBigInt(result.value as bigint, o.base),
				};
			} catch {
				return {
					...o,
					label: baseLabels[o.key as keyof typeof baseLabels] ?? o.key,
					text: "",
				};
			}
		});
	}, [result, baseLabels]);

	/* ─── 工具栏动作 ─── */

	const handleClear = () => setInput("");

	const handleSample = () => {
		setInput(SAMPLE_VALUES[fromBase] ?? "255");
	};

	const handleCopyAll = async () => {
		if (!result.ok || result.value === undefined) return;
		// 把四种进制串成多行, 便于粘贴到笔记
		const text = outputs
			.map((o) => `${o.label.padEnd(20)} ${o.text}`)
			.join("\n");
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey("all");
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyOne = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	/** 切换源进制时, 顺带把当前值在新进制下的示例载入 (仅当输入是当前示例时) */
	const handleChangeBase = (next: number) => {
		if (input.trim() === SAMPLE_VALUES[fromBase]) {
			setInput(SAMPLE_VALUES[next] ?? input);
		}
		setFromBase(next);
	};

	return (
		<ToolLayout
			title={t("tools.integer-base.name")}
			category={t("groups.converter")}
			icon={<Binary size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					{/* 源进制选择 */}
					<label className="flex items-center gap-1.5 text-[11px] text-fg-muted select-none">
						<span>{t("integerBase.sourceBase", "源进制")}</span>
						<select
							value={fromBase}
							onChange={(e) => handleChangeBase(Number(e.target.value))}
							className="h-[22px] px-1.5 rounded-sm border border-border-strong bg-bg-raised text-fg text-[11px] font-mono outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-line focus-visible:outline-offset-1"
						>
							{INPUT_BASE_OPTIONS.map((opt) => (
								<option key={opt.value} value={opt.value}>
									{opt.label}
								</option>
							))}
						</select>
					</label>

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("integerBase.sampleTitle", "加载示例数据")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("integerBase.clearTitle", "清空输入")}
					>
						{t("common.clear")}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copiedKey === "all" ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopyAll}
						disabled={!result.ok || result.value === undefined}
					>
						{copiedKey === "all" ? t("common.copied") : t("common.copyAll")}
					</Button>
				</>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.num"
						lang={`BASE ${fromBase}`}
						className="border-r border-border"
						rightMeta={
							<div className="flex items-center gap-1.5">
								{result.ok ? (
									result.value !== undefined ? (
										<StatusBadge state="ok">{t("common.valid")}</StatusBadge>
									) : (
										<Chip variant="default" size="sm">
											{t("common.waitingInput")}
										</Chip>
									)
								) : (
									<StatusBadge state="err">{t("common.error")}</StatusBadge>
								)}
								<span className="font-mono text-[10.5px] text-fg-muted">
									{inputStats.bytes} B
								</span>
							</div>
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							placeholder={t("integerBase.inputPlaceholder", {
								base: fromBase,
								defaultValue: `在此输入 ${fromBase} 进制整数（允许 +/- 与 _ 分隔符）…`,
							})}
							aria-label={t("integerBase.inputAriaLabel", "整数输入")}
						/>
					</Panel>
				}
				right={
					<Panel
						title="output.num"
						lang="ALL BASES"
						rightMeta={
							!result.ok ? (
								<StatusBadge state="err">{t("common.error")}</StatusBadge>
							) : null
						}
					>
						{result.ok ? (
							<div className="scrollbar-thin h-full overflow-auto bg-bg-code">
								{outputs.map((o) => (
									<OutputRow
										key={o.key}
										label={o.label}
										base={o.base}
										text={o.text}
										copied={copiedKey === o.key}
										onCopy={() => handleCopyOne(o.key, o.text)}
									/>
								))}
								{result.value !== undefined && (
									<MetaRow value={result.value} fromBase={fromBase} />
								)}
							</div>
						) : (
							<ErrorPane message={result.error ?? t("common.unknown")} />
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

IntegerBase.displayName = "IntegerBase";

/* ═══════════════════════════════════════════════════════════════
   单行输出 (一种进制 + 复制按钮)
   ═══════════════════════════════════════════════════════════════ */

interface OutputRowProps {
	label: string;
	base: number;
	text: string;
	copied: boolean;
	onCopy: () => void;
}

const OutputRow = ({ label, base, text, copied, onCopy }: OutputRowProps) => {
	const { t } = useTranslation();
	return (
		<div className="flex flex-col gap-1 border-b border-border px-3 py-2.5 last:border-b-0">
			<div className="flex items-center gap-2">
				<span className="text-[11px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
					{label}
				</span>
				<Chip variant="default" size="sm">
					base {base}
				</Chip>
				<span className="flex-1" />
				<button
					type="button"
					onClick={onCopy}
					disabled={!text}
					className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] disabled:opacity-50 disabled:pointer-events-none transition-colors duration-100"
					title={t("integerBase.copyLabel", { label, defaultValue: `复制 ${label}` })}
				>
					{copied ? (
						<Check size={10} strokeWidth={2} />
					) : (
						<Copy size={10} strokeWidth={1.5} />
					)}
					{copied ? t("common.copied") : t("common.copy")}
				</button>
			</div>
			<CodeView
				value={text}
				whitespace="pre-wrap"
				emptyText={t("common.empty")}
				className="!h-auto min-h-[1.6em] max-h-[120px] !px-0 !py-0 bg-transparent"
			/>
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   元信息行 (位宽 / 字节数等)
   ═══════════════════════════════════════════════════════════════ */

interface MetaRowProps {
	value: bigint;
	fromBase: number;
}

const MetaRow = ({ value, fromBase }: MetaRowProps) => {
	const { t } = useTranslation();
	// 位宽 = 二进制表示去掉负号的长度
	const abs = value < 0n ? -value : value;
	const bitWidth = abs === 0n ? 1 : abs.toString(2).length;
	// 字节数: 向上取整到 8 位
	const byteWidth = Math.ceil(bitWidth / 8);
	const sign =
		value < 0n
			? t("integerBase.signNeg", "负")
			: value === 0n
				? t("integerBase.signZero", "零")
				: t("integerBase.signPos", "正");

	return (
		<div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-bg-surface px-3 py-2 text-[11px] text-fg-muted">
			<span>
				{t("integerBase.metaSourceBase", "源进制")}:{" "}
				<span className="font-mono text-fg">{fromBase}</span>
			</span>
			<span>
				{t("integerBase.metaSign", "符号")}:{" "}
				<span className="font-mono text-fg">{sign}</span>
			</span>
			<span>
				{t("integerBase.metaBitWidth", "位宽")}:{" "}
				<span className="font-mono text-fg">{bitWidth} bit</span>
			</span>
			<span>
				{t("integerBase.metaByteWidth", "字节")}:{" "}
				<span className="font-mono text-fg">{byteWidth} B</span>
			</span>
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
						{t("integerBase.parseErrorTitle", "整数解析失败")}
					</span>
					<span className="text-fg-muted">{message}</span>
				</div>
			</div>
			<div className="mt-2 rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11.5px]">
				<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
					{t("integerBase.inputHintTitle", "输入说明")}
				</div>
				<ul className="list-disc pl-4 space-y-0.5">
					<li>
						{t(
							"integerBase.errorIssue1",
							"支持 2-36 任意进制，字符集为 0-9 + A-Z（大小写不敏感）",
						)}
					</li>
					<li>
						{t("integerBase.errorIssue2", "允许前导 +/- 表示符号")}
					</li>
					<li>
						{t(
							"integerBase.errorIssue3",
							"允许 _ 分隔符增强可读性（例如 1_000_000）",
						)}
					</li>
					<li>
						{t(
							"integerBase.errorIssue4",
							"所有计算使用 BigInt，支持任意大整数",
						)}
					</li>
					<li>
						{t(
							"integerBase.errorIssue5",
							"请确保字符都落在所选进制的字符集内",
						)}
					</li>
				</ul>
			</div>
		</div>
	);
};
