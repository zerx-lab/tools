import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Network,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { convertIpv4, type Ipv4Forms } from "./lib";

/**
 * Ipv4Converter — IPv4 多进制并行展示页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (网络 / IPv4 进制转换) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea) / 右输出 (5 种表达并行展示)
 * - 输入侧支持自动识别格式 (点分 / 十进制 / 十六进制 / 二进制点分 / 八进制点分)
 * - 输出侧并行展示 dotted / decimal / hex / binary / octal 五种规范化表达
 * - 错误处理: 全部包在 try/catch 中, 友好显示错误信息, 不让组件崩溃
 */

const SAMPLE_INPUT = "192.168.1.1";

interface OutputRowDef {
	key: keyof Ipv4Forms;
	short: string;
	hint: string;
}

/** 输出侧并行展示的 5 种表达 (hint 为技术说明, 不需要本地化) */
const OUTPUT_ROWS: ReadonlyArray<OutputRowDef> = [
	{
		key: "dotted",
		short: "Dotted",
		hint: "标准 IPv4 写法 (人类可读)",
	},
	{
		key: "decimal",
		short: "Decimal",
		hint: "32 位无符号整数",
	},
	{
		key: "hex",
		short: "Hex",
		hint: "0x 前缀, 8 位 hex 字符",
	},
	{
		key: "binary",
		short: "Binary",
		hint: "每段 8 bit, 共 32 bit",
	},
	{
		key: "octal",
		short: "Octal",
		hint: "每段 0o 前缀, 三位八进制",
	},
];

interface ConvertResult {
	ok: boolean;
	forms?: Ipv4Forms;
	error?: string;
}

const runConvert = (input: string): ConvertResult => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return { ok: true };
	}
	try {
		return { ok: true, forms: convertIpv4(trimmed) };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const Ipv4Converter = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(() => runConvert(input), [input]);

	/** 本地化输出行标签映射 */
	const OUTPUT_LABELS: Record<keyof Ipv4Forms, string> = {
		dotted: t("ipv4Converter.labels.dotted"),
		decimal: t("ipv4Converter.labels.decimal"),
		hex: t("ipv4Converter.labels.hex"),
		binary: t("ipv4Converter.labels.binary"),
		octal: t("ipv4Converter.labels.octal", "八进制点分"),
	};

	const handleClear = () => setInput("");
	const handleSample = () => setInput(SAMPLE_INPUT);

	const handleCopyOne = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyAll = async () => {
		if (!result.forms) return;
		const f = result.forms;
		const text = OUTPUT_ROWS.map(
			(r) => `${OUTPUT_LABELS[r.key].padEnd(12)} ${String(f[r.key])}`,
		).join("\n");
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey("all");
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	return (
		<ToolLayout
			title={t("tools.ipv4-converter.name")}
			category={t("groups.network")}
			icon={<Network size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("ipv4Converter.sampleTitle", "加载示例 IPv4")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("ipv4Converter.clearTitle", "清空输入")}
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
						disabled={!result.forms}
					>
						{copiedKey === "all"
							? t("common.copied", "已复制")
							: t("ipv4Converter.copyAll", "复制全部")}
					</Button>
				</>
			}
			footer={
				<span>
					{t(
						"ipv4Converter.footer",
						"自动识别输入格式: 点分十进制 / 十进制 / 0x 十六进制 / 二进制点分 / 八进制点分",
					)}
				</span>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.ipv4"
						lang="ANY FORMAT"
						className="border-r border-border"
						rightMeta={
							result.ok ? (
								result.forms ? (
									<StatusBadge state="ok">{t("common.valid")}</StatusBadge>
								) : (
									<Chip variant="default" size="sm">
										{t("common.waitingInput")}
									</Chip>
								)
							) : (
								<StatusBadge state="err">{t("common.invalid")}</StatusBadge>
							)
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							placeholder={t(
								"ipv4Converter.inputPlaceholder",
							)}
							aria-label={t("ipv4Converter.inputPlaceholder")}
						/>
					</Panel>
				}
				right={
					<Panel
						title="output.ipv4"
						lang="ALL FORMS"
						rightMeta={
							!result.ok ? (
								<StatusBadge state="err">{t("common.invalid")}</StatusBadge>
							) : null
						}
					>
						{result.ok ? (
							<div className="scrollbar-thin h-full overflow-auto bg-bg-code">
								{result.forms ? (
									OUTPUT_ROWS.map((r) => {
										const v = String(result.forms?.[r.key] ?? "");
										return (
											<OutputRow
												key={r.key}
												label={OUTPUT_LABELS[r.key]}
												short={r.short}
												hint={r.hint}
												text={v}
												copied={copiedKey === r.key}
												copyLabel={t("common.copy")}
												copiedLabel={t("common.copied", "已复制")}
												onCopy={() => handleCopyOne(r.key, v)}
											/>
										);
									})
								) : (
									<div className="px-4 py-4 text-fg-faint text-[12px] font-mono">
										{t("common.waitingInput")}
									</div>
								)}
							</div>
						) : (
							<ErrorPane
								message={result.error ?? t("common.error", "未知错误")}
								title={t("ipv4Converter.parseError", "IPv4 解析失败")}
								formatsLabel={t("ipv4Converter.supportedFormats", "支持格式")}
							/>
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

Ipv4Converter.displayName = "Ipv4Converter";

/* ═══════════════════════════════════════════════════════════════
   单行输出 (一种表达 + 复制按钮)
   ═══════════════════════════════════════════════════════════════ */

interface OutputRowProps {
	label: string;
	short: string;
	hint: string;
	text: string;
	copied: boolean;
	copyLabel: string;
	copiedLabel: string;
	onCopy: () => void;
}

const OutputRow = ({
	label,
	short,
	hint,
	text,
	copied,
	copyLabel,
	copiedLabel,
	onCopy,
}: OutputRowProps) => {
	return (
		<div className="flex flex-col gap-1 border-b border-border px-3 py-2.5 last:border-b-0">
			<div className="flex items-center gap-2">
				<span className="text-[11px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
					{label}
				</span>
				<Chip variant="default" size="sm">
					{short}
				</Chip>
				<span className="flex-1" />
				<button
					type="button"
					onClick={onCopy}
					disabled={!text}
					className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] disabled:opacity-50 disabled:pointer-events-none transition-colors duration-100"
					title={`${copyLabel} ${label}`}
				>
					{copied ? (
						<Check size={10} strokeWidth={2} />
					) : (
						<Copy size={10} strokeWidth={1.5} />
					)}
					{copied ? copiedLabel : copyLabel}
				</button>
			</div>
			<div
				className="font-mono text-[13px] text-fg break-all"
				title={hint}
			>
				{text}
			</div>
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   错误展示面板
   ═══════════════════════════════════════════════════════════════ */

interface ErrorPaneProps {
	message: string;
	title: string;
	formatsLabel: string;
}

const ErrorPane = ({ message, title, formatsLabel }: ErrorPaneProps) => {
	return (
		<div className="flex h-full flex-col gap-3 overflow-auto bg-bg-code px-4 py-4 font-mono text-[12px] leading-[1.6]">
			<div className="flex items-start gap-2 text-err">
				<AlertCircle size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
				<div className="flex flex-col gap-1">
					<span className="font-medium">{title}</span>
					<span className="text-fg-muted">{message}</span>
				</div>
			</div>
			<div className="mt-2 rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11.5px]">
				<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
					{formatsLabel}
				</div>
				<ul className="list-disc pl-4 space-y-0.5">
					<li>点分十进制: 192.168.1.1</li>
					<li>十进制整数: 3232235777</li>
					<li>十六进制 (0x): 0xC0A80101</li>
					<li>二进制点分: 11000000.10101000.00000001.00000001</li>
					<li>八进制点分: 0o0300.0o0250.0o0001.0o0001</li>
				</ul>
			</div>
		</div>
	);
};
