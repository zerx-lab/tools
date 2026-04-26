import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	IdCard,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { parseIban, type IbanInfo } from "./lib";

/**
 * Iban — IBAN mod-97 校验页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (校验 / IBAN 校验) + 工具栏按钮
 * - 主体单列:
 *     - 输入条: IBAN 字符串 (允许任意大小写 / 空格分隔)
 *     - 状态徽章: valid / invalid 一目了然
 *     - 字段拆分: country / checkDigits / bban / formatted
 *     - 速查表: 常见国家 IBAN 示例
 * - parseIban 不抛错, valid 字段直接驱动 UI 状态
 */

const SAMPLE_IBAN = "GB82 WEST 1234 5698 7654 32";

/** 常见国家 IBAN 示例 (用于速查表点击载入) */
const PRESETS: ReadonlyArray<{ iban: string; country: string }> = [
	{ iban: "GB82 WEST 1234 5698 7654 32", country: "英国" },
	{ iban: "DE89 3704 0044 0532 0130 00", country: "德国" },
	{ iban: "FR14 2004 1010 0505 0001 3M02 606", country: "法国" },
	{ iban: "ES91 2100 0418 4502 0005 1332", country: "西班牙" },
	{ iban: "IT60 X054 2811 1010 0000 0123 456", country: "意大利" },
	{ iban: "NL91 ABNA 0417 1643 00", country: "荷兰" },
	{ iban: "CH93 0076 2011 6238 5295 7", country: "瑞士" },
	{ iban: "BE68 5390 0754 7034", country: "比利时" },
];

interface ParseResult {
	info: IbanInfo;
	empty: boolean;
}

const runParse = (input: string): ParseResult => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return {
			empty: true,
			info: {
				country: "",
				checkDigits: "",
				bban: "",
				valid: false,
				formatted: "",
			},
		};
	}
	return { empty: false, info: parseIban(trimmed) };
};

export const Iban = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_IBAN);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(() => runParse(input), [input]);
	const { info, empty } = result;

	const handleSample = () => setInput(SAMPLE_IBAN);
	const handleClear = () => setInput("");

	const handleCopy = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyAll = async () => {
		if (empty) return;
		const lines = [
			`输入        ${input.trim()}`,
			`合规        ${info.valid ? "是" : "否"}`,
			`国家码      ${info.country}`,
			`校验位      ${info.checkDigits}`,
			`BBAN        ${info.bban}`,
			`格式化      ${info.formatted}`,
		];
		await handleCopy("all", lines.join("\n"));
	};

	const status: "ok" | "err" | "idle" = empty
		? "idle"
		: info.valid
			? "ok"
			: "err";

	return (
		<ToolLayout
			title={t('tools.iban.name')}
			category={t('groups.validator')}
			icon={<IdCard size={13} strokeWidth={1.5} />}
			toolbar={
				<>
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
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
							onClick={handleClear}
							title={t('common.clear')}
						>
							{t('common.clear')}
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
						disabled={empty}
					>
						{copiedKey === "all" ? t('common.copied') : t('common.copyAll')}
					</Button>
				</>
			}
			footer={
				<span>
					mod-97 校验: 把字母转为数字 (A=10..Z=35), 把前 4 字符移到末尾, 大整数 mod 97 应等于 1
				</span>
			}
		>
			<Panel
				title="iban"
				lang={info.country || "IBAN"}
				rightMeta={
					status === "ok" ? (
						<StatusBadge state="ok">{t('iban.status.valid')}</StatusBadge>
					) : status === "err" ? (
						<StatusBadge state="err">{t('iban.status.invalid')}</StatusBadge>
					) : (
						<Chip variant="default" size="sm">
							{t('common.waitingInput')}
						</Chip>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* 输入条 */}
					<div className="mb-3 flex items-center gap-2">
						<label
							htmlFor="iban-input"
								className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
							>
								{t('iban.inputLabel')}
						</label>
						<Input
							id="iban-input"
							mono
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder={t('iban.inputPlaceholder')}
							className="flex-1"
							aria-label={t('iban.inputLabel')}
						/>
					</div>

					{/* 校验失败但仍解析出基本结构时, 显示提示 */}
					{!empty && !info.valid && (
						<div className="mb-3 flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
							<AlertCircle
								size={12}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>
								mod-97 校验未通过 — 请检查输入是否含错字或位数不正确
							</span>
						</div>
					)}

					{!empty && (
						<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
							<Section title={t('iban.fieldsTitle', '字段拆分')}>
								<FieldRow
									label={t('iban.labels.country')}
									value={info.country || "—"}
									hint="ISO 3166 2 字母"
									copied={copiedKey === "country"}
									onCopy={() => handleCopy("country", info.country)}
								/>
								<FieldRow
									label={t('iban.labels.bank', '校验位')}
									value={info.checkDigits || "—"}
									hint="第 3-4 字符"
									copied={copiedKey === "check"}
									onCopy={() => handleCopy("check", info.checkDigits)}
								/>
								<FieldRow
									label={t('iban.labels.account', 'BBAN')}
									value={info.bban || "—"}
									hint="国别相关账户主体"
									copied={copiedKey === "bban"}
									onCopy={() => handleCopy("bban", info.bban)}
								/>
							</Section>

							<Section title={t('iban.normalizeTitle', '规范化')}>
								<FieldRow
									label={t('iban.labels.valid', '格式化')}
									value={info.formatted || "—"}
									hint="每 4 字符空格分隔"
									copied={copiedKey === "formatted"}
									onCopy={() => handleCopy("formatted", info.formatted)}
								/>
								<FieldRow
									label="紧凑"
									value={
										info.formatted
											? info.formatted.replace(/\s+/g, "")
											: "—"
									}
									hint="去除所有空格"
									copied={copiedKey === "compact"}
									onCopy={() =>
										handleCopy(
											"compact",
											info.formatted.replace(/\s+/g, ""),
										)
									}
								/>
								<FieldRow
									label="长度"
									value={
										info.formatted
											? `${info.formatted.replace(/\s+/g, "").length} 字符`
											: "—"
									}
									hint="按 ISO 13616 国别预期"
									copied={copiedKey === "length"}
									onCopy={() =>
										handleCopy(
											"length",
											String(info.formatted.replace(/\s+/g, "").length),
										)
									}
								/>
							</Section>
						</div>
					)}

					<Section title="常见国家示例" className="mt-3">
						<div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
							{PRESETS.map((p) => (
								<button
									key={p.iban}
									type="button"
									onClick={() => setInput(p.iban)}
									className="flex items-center gap-2 px-2 py-1.5 rounded-xs hover:bg-bg-hover text-left transition-colors duration-100"
									title={`载入 ${p.country} 示例`}
								>
									<span className="text-[11px] text-fg-muted w-10 shrink-0">
										{p.country}
									</span>
									<span className="font-mono text-[11.5px] text-fg truncate">
										{p.iban}
									</span>
								</button>
							))}
						</div>
					</Section>
				</div>
			</Panel>
		</ToolLayout>
	);
};

Iban.displayName = "Iban";

/* ═══════════════════════════════════════════════════════════════
   字段单行
   ═══════════════════════════════════════════════════════════════ */

interface FieldRowProps {
	label: string;
	value: string;
	hint: string;
	copied: boolean;
	onCopy: () => void;
}

const FieldRow = ({ label, value, hint, copied, onCopy }: FieldRowProps) => {
	const isPlaceholder = value === "—";
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0 w-20">
				{label}
			</span>
			<span
				className={
					isPlaceholder
						? "flex-1 font-mono text-[12.5px] text-fg-faint"
						: "flex-1 font-mono text-[12.5px] text-fg break-all"
				}
			>
				{value}
			</span>
			<span className="text-[10.5px] text-fg-faint shrink-0 hidden sm:inline">
				{hint}
			</span>
			<button
				type="button"
				onClick={onCopy}
				disabled={isPlaceholder}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] disabled:opacity-50 disabled:pointer-events-none transition-colors duration-100"
				title={`复制 ${label}`}
			>
				{copied ? (
					<Check size={10} strokeWidth={2} />
				) : (
					<Copy size={10} strokeWidth={1.5} />
				)}
			</button>
		</div>
	);
};
