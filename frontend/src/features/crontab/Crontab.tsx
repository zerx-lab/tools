import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Workflow,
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
import {
	parseCron,
	describeCron,
	nextTriggerTimes,
	type CronParts,
} from "./lib";

/**
 * Crontab — Cron 表达式解析 + 下次触发时间预测页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (计量 / Crontab 解析) + 工具栏按钮
 * - 主体单列:
 *     - 输入条: cron 表达式 (支持 5 段或 @hourly/@daily/... 别名)
 *     - 字段拆分: minute / hour / dayOfMonth / month / dayOfWeek
 *     - 中文描述区: 大字号显示
 *     - 下次 5 次触发时间列表 (本地时区, YYYY-MM-DD HH:mm)
 *     - 速查表: 常见用例
 * - 错误处理: 解析失败时给出友好错误信息, 不让组件崩溃
 */

const SAMPLE_EXPR = "*/5 * * * *";

interface ParseResult {
	ok: boolean;
	parts?: CronParts;
	description?: string;
	nextTimes?: Date[];
	error?: string;
}

const runParse = (expr: string): ParseResult => {
	const trimmed = expr.trim();
	if (trimmed.length === 0) {
		return { ok: true };
	}
	try {
		const parts = parseCron(trimmed);
		const description = describeCron(trimmed);
		// @reboot 不支持 nextTriggerTimes; 用 try/catch 单独处理
		let nextTimes: Date[] | undefined;
		try {
			nextTimes = nextTriggerTimes(trimmed, 5);
		} catch {
			nextTimes = undefined;
		}
		return { ok: true, parts, description, nextTimes };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

/** 时刻格式化 (本地时区, YYYY-MM-DD HH:mm) */
const fmtDate = (d: Date): string => {
	if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "—";
	const y = d.getFullYear();
	const M = String(d.getMonth() + 1).padStart(2, "0");
	const D = String(d.getDate()).padStart(2, "0");
	const h = String(d.getHours()).padStart(2, "0");
	const m = String(d.getMinutes()).padStart(2, "0");
	return `${y}-${M}-${D} ${h}:${m}`;
};

/** 计算"距离现在的友好相对时间", 例如 "3 分钟后" / "2 小时 5 分钟后" */
const fmtRelative = (d: Date, now: Date): string => {
	const diff = d.getTime() - now.getTime();
	if (diff <= 0) return "刚刚";
	const sec = Math.floor(diff / 1000);
	if (sec < 60) return `${sec} 秒后`;
	const min = Math.floor(sec / 60);
	if (min < 60) return `${min} 分钟后`;
	const h = Math.floor(min / 60);
	const remMin = min % 60;
	if (h < 24) return remMin === 0 ? `${h} 小时后` : `${h} 小时 ${remMin} 分钟后`;
	const day = Math.floor(h / 24);
	const remH = h % 24;
	return remH === 0 ? `${day} 天后` : `${day} 天 ${remH} 小时后`;
};

/** 速查表预设 */
const PRESETS: ReadonlyArray<{ expr: string; hint: string }> = [
	{ expr: "* * * * *", hint: "每分钟" },
	{ expr: "*/5 * * * *", hint: "每 5 分钟" },
	{ expr: "0 * * * *", hint: "每小时整点" },
	{ expr: "0 9 * * 1-5", hint: "工作日 09:00" },
	{ expr: "0 0 * * *", hint: "每天 00:00" },
	{ expr: "0 0 1 * *", hint: "每月 1 日 00:00" },
	{ expr: "@hourly", hint: "整点别名" },
	{ expr: "@daily", hint: "每天零点" },
	{ expr: "@weekly", hint: "每周日零点" },
	{ expr: "@monthly", hint: "每月 1 日零点" },
	{ expr: "@yearly", hint: "每年 1 月 1 日零点" },
];

export const Crontab = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_EXPR);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(() => runParse(input), [input]);
	const now = useMemo(() => new Date(), [result]);

	const handleSample = () => setInput(SAMPLE_EXPR);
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
		if (!result.ok || !result.parts) return;
		const lines: string[] = [
			`表达式      ${input.trim()}`,
			`描述        ${result.description ?? ""}`,
			`minute      ${result.parts.minute}`,
			`hour        ${result.parts.hour}`,
			`dayOfMonth  ${result.parts.dayOfMonth}`,
			`month       ${result.parts.month}`,
			`dayOfWeek   ${result.parts.dayOfWeek}`,
		];
		if (result.nextTimes && result.nextTimes.length > 0) {
			lines.push("");
			lines.push("下次触发:");
			result.nextTimes.forEach((d, i) => {
				lines.push(`  #${i + 1}  ${fmtDate(d)}`);
			});
		}
		await handleCopy("all", lines.join("\n"));
	};

	const parts = result.parts;
	const hasError = result.ok === false;

	return (
		<ToolLayout
			title={t('tools.crontab.name')}
			category={t('groups.measure')}
			icon={<Workflow size={13} strokeWidth={1.5} />}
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
						disabled={!parts}
					>
						{copiedKey === "all" ? t('common.copied') : t('common.copyAll')}
					</Button>
				</>
			}
			footer={
				<span>
					支持 5 段标准 cron · 别名 @hourly @daily @weekly @monthly @yearly @reboot · 字段语法 a-b / a,b,c / 步进
				</span>
			}
		>
			<Panel
				title="crontab"
				lang={parts ? "PARSED" : "EXPR"}
				rightMeta={
					hasError ? (
						<StatusBadge state="err">{t('common.invalid', '解析错误')}</StatusBadge>
					) : parts ? (
						<StatusBadge state="ok">{t('common.valid')}</StatusBadge>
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
							htmlFor="cron-input"
							className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
						>
							{t('crontab.inputLabel')}
						</label>
						<Input
							id="cron-input"
							mono
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder={t('crontab.inputPlaceholder')}
							className="flex-1"
							aria-label={t('crontab.inputLabel')}
						/>
					</div>

					{/* 错误提示 */}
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

					{/* 中文描述 */}
					{parts && (
						<div className="mb-4 rounded-md border border-border bg-bg-surface px-4 py-4 flex flex-col gap-1">
							<div className="text-[10px] font-medium text-fg-subtle uppercase tracking-[0.12em]">
								中文描述
							</div>
							<div className="font-sans text-fg text-[18px] leading-snug">
								{result.description}
							</div>
						</div>
					)}

					{parts && (
						<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
							<Section title={t('crontab.fieldsTitle', '字段拆分')}>
								<FieldRow
									label="minute"
									value={parts.minute}
									hint="0-59"
									copied={copiedKey === "minute"}
									onCopy={() => handleCopy("minute", parts.minute)}
								/>
								<FieldRow
									label="hour"
									value={parts.hour}
									hint="0-23"
									copied={copiedKey === "hour"}
									onCopy={() => handleCopy("hour", parts.hour)}
								/>
								<FieldRow
									label="dayOfMonth"
									value={parts.dayOfMonth}
									hint="1-31"
									copied={copiedKey === "dom"}
									onCopy={() => handleCopy("dom", parts.dayOfMonth)}
								/>
								<FieldRow
									label="month"
									value={parts.month}
									hint="1-12"
									copied={copiedKey === "month"}
									onCopy={() => handleCopy("month", parts.month)}
								/>
								<FieldRow
									label="dayOfWeek"
									value={parts.dayOfWeek}
									hint="0-6 (0=周日)"
									copied={copiedKey === "dow"}
									onCopy={() => handleCopy("dow", parts.dayOfWeek)}
								/>
							</Section>

							<Section title={t('crontab.nextRuns')}>
								{result.nextTimes && result.nextTimes.length > 0 ? (
									result.nextTimes.map((d, i) => (
										<NextRow
											key={`${d.getTime()}-${i}`}
											index={i + 1}
											date={d}
											relative={fmtRelative(d, now)}
											copied={copiedKey === `next-${i}`}
											onCopy={() =>
												handleCopy(`next-${i}`, fmtDate(d))
											}
										/>
									))
								) : (
									<div className="px-2 py-3 text-fg-faint text-[11.5px]">
										{input.trim() === "@reboot"
											? "@reboot 仅在系统启动时触发, 无法预测时间"
											: "(未能预测下次触发, 请检查表达式)"}
									</div>
								)}
							</Section>
						</div>
					)}

					<Section title={t('crontab.presets')} className="mt-3">
						<div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
							{PRESETS.map((p) => (
								<button
									key={p.expr}
									type="button"
									onClick={() => setInput(p.expr)}
									className="flex items-center gap-2 px-2 py-1.5 rounded-xs hover:bg-bg-hover text-left transition-colors duration-100"
									title={`点击载入 "${p.expr}"`}
								>
									<span className="font-mono text-[11.5px] text-fg w-28 shrink-0">
										{p.expr}
									</span>
									<span className="text-[11px] text-fg-muted truncate">
										{p.hint}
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

Crontab.displayName = "Crontab";

/* ═══════════════════════════════════════════════════════════════
   字段拆分单行
   ═══════════════════════════════════════════════════════════════ */

interface FieldRowProps {
	label: string;
	value: string;
	hint: string;
	copied: boolean;
	onCopy: () => void;
}

const FieldRow = ({ label, value, hint, copied, onCopy }: FieldRowProps) => {
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0 w-24 font-mono">
				{label}
			</span>
			<span className="flex-1 font-mono text-[13px] text-fg break-all">
				{value}
			</span>
			<span className="text-[10.5px] text-fg-faint shrink-0 hidden sm:inline">
				{hint}
			</span>
			<button
				type="button"
				onClick={onCopy}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] transition-colors duration-100"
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

/* ═══════════════════════════════════════════════════════════════
   下次触发单行
   ═══════════════════════════════════════════════════════════════ */

interface NextRowProps {
	index: number;
	date: Date;
	relative: string;
	copied: boolean;
	onCopy: () => void;
}

const NextRow = ({ index, date, relative, copied, onCopy }: NextRowProps) => {
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span className="text-[10.5px] text-fg-faint font-mono w-8 shrink-0 text-right">
				#{index}
			</span>
			<span className="flex-1 font-mono text-[12.5px] text-fg tabular-nums">
				{fmtDate(date)}
			</span>
			<span className="text-[11px] text-fg-muted shrink-0 hidden sm:inline">
				{relative}
			</span>
			<button
				type="button"
				onClick={onCopy}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] transition-colors duration-100"
				title="复制时刻"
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
