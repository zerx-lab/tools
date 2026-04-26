import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Calendar,
	RefreshCw,
	Trash2,
	AlertCircle,
	Clock,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { parseDate, dateToForms, type DateForms } from "./lib";

/**
 * DateTime — 日期时间多格式互转页面
 */

const SAMPLE_INPUT = "2024-01-15T12:00:00Z";

interface ParseResult {
	ok: boolean;
	forms?: DateForms;
	date?: Date;
	error?: string;
	empty?: boolean;
}

const runParse = (input: string): ParseResult => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return { ok: true, empty: true };
	}
	try {
		if (/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) {
			const n = Number(trimmed);
			if (!Number.isFinite(n)) {
				return { ok: false, error: `"${trimmed}" 不是有限数字` };
			}
			const isSec = Math.abs(n) < 1e11;
			const ms = isSec ? n * 1000 : n;
			const d = parseDate(ms);
			return { ok: true, date: d, forms: dateToForms(d) };
		}
		const d = parseDate(trimmed);
		return { ok: true, date: d, forms: dateToForms(d) };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

/** 输出行定义 */
interface OutputRowDef {
	key: keyof DateForms;
	labelKey: string;
	hint: string;
}

const OUTPUT_ROW_DEFS: ReadonlyArray<OutputRowDef> = [
	{ key: "unixSec",  labelKey: "dateTime.labels.unixSec",  hint: "Unix 秒级时间戳（向下取整）" },
	{ key: "unixMs",   labelKey: "dateTime.labels.unixMs",   hint: "Unix 毫秒级时间戳" },
	{ key: "iso",      labelKey: "dateTime.labels.iso",      hint: "标准 ISO 字符串（含毫秒，末尾 Z）" },
	{ key: "utc",      labelKey: "dateTime.labels.utc",      hint: "UTC 字符串（RFC 1123 风格）" },
	{ key: "local",    labelKey: "dateTime.labels.local",    hint: "运行环境时区下的本地化字符串" },
	{ key: "rfc2822",  labelKey: "dateTime.labels.rfc2822",  hint: "邮件协议常用格式" },
];

/**
 * 一年中的第 N 天 (1-based)
 */
const dayOfYear = (d: Date): number => {
	const start = new Date(d.getFullYear(), 0, 0);
	const diff = d.getTime() - start.getTime();
	return Math.floor(diff / (24 * 60 * 60 * 1000));
};

/**
 * ISO 8601 周数 (周一为一周开始)
 */
const isoWeek = (d: Date): number => {
	const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
	const dayNum = target.getUTCDay() || 7;
	target.setUTCDate(target.getUTCDate() + 4 - dayNum);
	const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
	const week = Math.ceil(
		((target.getTime() - yearStart.getTime()) / (24 * 60 * 60 * 1000) + 1) / 7,
	);
	return week;
};

export const DateTime = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);
	const [tz, setTz] = useState<string>("");

	useEffect(() => {
		try {
			const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone;
			setTz(tzName || "");
		} catch {
			setTz("");
		}
	}, []);

	const result = useMemo(() => runParse(input), [input]);

	/** "X 时间前 / 后" 友好相对描述 (使用 t 的 defaultValue 回退) */
	const relativeTo = (d: Date): string => {
		const diffMs = d.getTime() - Date.now();
		const past = diffMs < 0;
		const abs = Math.abs(diffMs);
		const sec = Math.floor(abs / 1000);
		if (sec < 60)
			return past
				? t("dateTime.secondsAgo", `${sec} 秒前`)
				: t("dateTime.secondsLater", `${sec} 秒后`);
		const min = Math.floor(sec / 60);
		if (min < 60)
			return past
				? t("dateTime.minutesAgo", `${min} 分钟前`)
				: t("dateTime.minutesLater", `${min} 分钟后`);
		const h = Math.floor(min / 60);
		if (h < 24)
			return past
				? t("dateTime.hoursAgo", `${h} 小时前`)
				: t("dateTime.hoursLater", `${h} 小时后`);
		const day = Math.floor(h / 24);
		if (day < 30)
			return past
				? t("dateTime.daysAgo", `${day} 天前`)
				: t("dateTime.daysLater", `${day} 天后`);
		const month = Math.floor(day / 30);
		if (month < 12)
			return past
				? t("dateTime.monthsAgo", `${month} 个月前`)
				: t("dateTime.monthsLater", `${month} 个月后`);
		const year = Math.floor(day / 365);
		return past
			? t("dateTime.yearsAgo", `${year} 年前`)
			: t("dateTime.yearsLater", `${year} 年后`);
	};

	const handleSample = () => setInput(SAMPLE_INPUT);
	const handleClear = () => setInput("");
	const handleNow = () => {
		setInput(new Date().toISOString());
	};

	const handleCopy = async (key: string, text: string) => {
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
		const lines = OUTPUT_ROW_DEFS.map(
			(r) => `${t(r.labelKey).padEnd(10)} ${String(f[r.key])}`,
		);
		await handleCopy("all", lines.join("\n"));
	};

	const isEmpty = result.empty === true;
	const hasError = result.ok === false;
	const forms = result.forms;

	/** 星期名称数组 */
	const weekdays = [
		t("dateTime.weekday.sun", "日"),
		t("dateTime.weekday.mon", "一"),
		t("dateTime.weekday.tue", "二"),
		t("dateTime.weekday.wed", "三"),
		t("dateTime.weekday.thu", "四"),
		t("dateTime.weekday.fri", "五"),
		t("dateTime.weekday.sat", "六"),
	];

	return (
		<ToolLayout
			title={t("tools.date-time.name")}
			category={t("groups.converter")}
			icon={<Calendar size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Clock size={11} strokeWidth={1.5} />}
						onClick={handleNow}
						title={t("dateTime.nowBtnTitle", "使用当前时刻（ISO）")}
					>
						{t("dateTime.nowBtn")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("dateTime.sampleTitle", "加载示例时间")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("dateTime.clearTitle", "清空输入")}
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
						disabled={!forms}
					>
						{copiedKey === "all" ? t("common.copied") : t("common.copyAll")}
					</Button>
				</>
			}
			footer={
				<span>
					{t(
						"dateTime.footer",
						"自动识别: 纯数字 → 时间戳（10 位秒 / 13 位毫秒）；其它 → Date 构造器",
					)}
					{tz && (
						<>
							{" "}
							·{" "}
							{t("dateTime.currentTz", "当前时区")}:{" "}
							<span className="font-mono">{tz}</span>
						</>
					)}
				</span>
			}
		>
			<Panel
				title="datetime"
				lang="ANY → ALL"
				rightMeta={
					hasError ? (
						<StatusBadge state="err">{t("dateTime.status.invalid")}</StatusBadge>
					) : forms ? (
						<StatusBadge state="ok">{t("dateTime.status.valid")}</StatusBadge>
					) : (
						<Chip variant="default" size="sm">
							{t("dateTime.status.empty")}
						</Chip>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* 输入条 */}
					<div className="mb-3 flex items-center gap-2">
						<label
							htmlFor="dt-input"
							className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
						>
							{t("dateTime.inputLabel", "时间")}
						</label>
						<Input
							id="dt-input"
							mono
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder={t("dateTime.inputPlaceholder")}
							className="flex-1"
							aria-label={t("dateTime.inputAriaLabel", "日期时间输入")}
						/>
					</div>

					{hasError && (
						<div className="mb-3 flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
							<AlertCircle
								size={12}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>{result.error}</span>
						</div>
					)}

					{forms && (
						<Section title={t("dateTime.outputSection", "并行输出")}>
							{OUTPUT_ROW_DEFS.map((r) => {
								const v = String(forms[r.key]);
								return (
									<OutputRow
										key={r.key}
										label={t(r.labelKey)}
										hint={t(`dateTime.hint.${r.key}`, r.hint)}
										value={v}
										copied={copiedKey === r.key}
										onCopy={() => handleCopy(r.key, v)}
									/>
								);
							})}
						</Section>
					)}

					{forms && result.date && (
						<Section
							title={t("dateTime.metaSection", "元信息")}
							className="mt-3"
						>
							<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-fg-muted">
								<span>
									{t("dateTime.metaWeekday", "星期")}:{" "}
									<span className="font-mono text-fg">
										{weekdays[result.date.getDay()]}
									</span>
								</span>
								<span>
									{t("dateTime.metaRelative", "距今")}:{" "}
									<span className="font-mono text-fg">
										{relativeTo(result.date)}
									</span>
								</span>
								<span>
									{t("dateTime.metaDayOfYear", "年内第")}:{" "}
									<span className="font-mono text-fg">
										{dayOfYear(result.date)}{" "}
										{t("dateTime.metaDayUnit", "天")}
									</span>
								</span>
								<span>
									{t("dateTime.metaIsoWeek", "ISO 周")}:{" "}
									<span className="font-mono text-fg">
										W{isoWeek(result.date)}
									</span>
								</span>
							</div>
						</Section>
					)}

					{isEmpty && (
						<div className="rounded-md border border-border bg-bg-surface px-4 py-6 text-center text-fg-faint text-[12px]">
							{t(
								"dateTime.emptyHint",
								'请输入时间字符串或时间戳，或点击"现在"载入当前时刻',
							)}
						</div>
					)}
				</div>
			</Panel>
		</ToolLayout>
	);
};

DateTime.displayName = "DateTime";

/* ═══════════════════════════════════════════════════════════════
   单行输出
   ═══════════════════════════════════════════════════════════════ */

interface OutputRowProps {
	label: string;
	hint: string;
	value: string;
	copied: boolean;
	onCopy: () => void;
}

const OutputRow = ({ label, hint, value, copied, onCopy }: OutputRowProps) => {
	const { t } = useTranslation();
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span
				className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0 w-24"
				title={hint}
			>
				{label}
			</span>
			<span className="flex-1 font-mono text-[12.5px] text-fg break-all select-all">
				{value}
			</span>
			<button
				type="button"
				onClick={onCopy}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] transition-colors duration-100"
				title={t("dateTime.copyLabel", { label, defaultValue: `复制 ${label}` })}
			>
				{copied ? (
					<Check size={10} strokeWidth={2} />
				) : (
					<Copy size={10} strokeWidth={1.5} />
				)}
				{copied ? t("common.copied") : t("common.copy")}
			</button>
		</div>
	);
};
