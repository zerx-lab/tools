import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Timer,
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
import { calculateEta, formatDuration, type EtaResult } from "./lib";

/**
 * Eta — 剩余时间 (ETA) 估算页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (数学 / ETA 估算) + 工具栏按钮
 * - 主体单列:
 *     - 三个数字输入: processed / total / elapsedSec
 *     - 实时计算结果区: 进度百分比 / 速率 / 剩余秒 / 预计完成时刻
 *     - "现在 + 剩余" 推算结束时间 (使用浏览器本地时区)
 * - 错误处理: 输入非法 / 越界时给出局部错误信息, 不让组件崩溃
 */

const SAMPLE = { processed: "320", total: "1000", elapsedSec: "45" };

interface ParseNum {
	ok: boolean;
	value?: number;
	error?: string;
}

const parseNum = (raw: string): ParseNum => {
	const cleaned = raw.trim().replace(/[,_]/g, "");
	if (cleaned.length === 0) return { ok: true };
	if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned)) {
		return { ok: false, error: `"${raw}" 不是合法数字` };
	}
	const v = Number(cleaned);
	if (!Number.isFinite(v)) {
		return { ok: false, error: `"${raw}" 解析为非有限数` };
	}
	return { ok: true, value: v };
};

interface CalcResult {
	ok: boolean;
	eta?: EtaResult;
	error?: string;
	empty?: boolean;
}

/**
 * 解析三个数字 + 调用 calculateEta
 *
 * 任一空 → empty (UI 显示等待); 任一非法或越界 → ok=false + error
 */
const runCalc = (
	processed: string,
	total: string,
	elapsedSec: string,
): CalcResult => {
	const pp = parseNum(processed);
	const pt = parseNum(total);
	const pe = parseNum(elapsedSec);
	if (!pp.ok) return { ok: false, error: pp.error ?? "processed 非法" };
	if (!pt.ok) return { ok: false, error: pt.error ?? "total 非法" };
	if (!pe.ok) return { ok: false, error: pe.error ?? "elapsedSec 非法" };
	if (
		pp.value === undefined ||
		pt.value === undefined ||
		pe.value === undefined
	) {
		return { ok: true, empty: true };
	}
	try {
		const eta = calculateEta({
			processed: pp.value,
			total: pt.value,
			elapsedSec: pe.value,
		});
		return { ok: true, eta };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

/** 数字格式化: 整数原样, 浮点 ≤ 2 位小数 */
const fmt2 = (n: number): string => {
	if (!Number.isFinite(n)) return n === Infinity ? "∞" : String(n);
	if (Number.isInteger(n)) return n.toString();
	return n.toFixed(2).replace(/\.?0+$/, "");
};

/** 时刻格式化 (本地时区, YYYY-MM-DD HH:mm:ss) */
const fmtDate = (d: Date): string => {
	if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "—";
	const y = d.getFullYear();
	const M = String(d.getMonth() + 1).padStart(2, "0");
	const D = String(d.getDate()).padStart(2, "0");
	const h = String(d.getHours()).padStart(2, "0");
	const m = String(d.getMinutes()).padStart(2, "0");
	const s = String(d.getSeconds()).padStart(2, "0");
	return `${y}-${M}-${D} ${h}:${m}:${s}`;
};

export const Eta = () => {
	const { t } = useTranslation();
	const [processed, setProcessed] = useState<string>(SAMPLE.processed);
	const [total, setTotal] = useState<string>(SAMPLE.total);
	const [elapsed, setElapsed] = useState<string>(SAMPLE.elapsedSec);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(
		() => runCalc(processed, total, elapsed),
		[processed, total, elapsed],
	);

	const handleSample = () => {
		setProcessed(SAMPLE.processed);
		setTotal(SAMPLE.total);
		setElapsed(SAMPLE.elapsedSec);
	};

	const handleClear = () => {
		setProcessed("");
		setTotal("");
		setElapsed("");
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
		if (!result.eta) return;
		const e = result.eta;
		const lines = [
			`已完成      ${fmt2(e.percent)}%`,
			`速率        ${fmt2(e.ratePerSec)} /s`,
			`剩余时间    ${formatDuration(e.remainingSec)}`,
			`剩余秒数    ${fmt2(e.remainingSec)}`,
			`预计完成    ${fmtDate(e.etaDate)}`,
		];
		await handleCopy("all", lines.join("\n"));
	};

	const eta = result.eta;
	const isEmpty = result.empty === true;
	const hasError = result.ok === false;

	return (
		<ToolLayout
			title={t('tools.eta.name')}
			category={t('groups.math')}
			icon={<Timer size={13} strokeWidth={1.5} />}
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
						disabled={!eta}
					>
						{copiedKey === "all" ? t('common.copied') : t('common.copyAll')}
					</Button>
				</>
			}
			footer={
				<span>
					算法: 速率 = processed ÷ elapsedSec; 剩余秒 = (total − processed) ÷ 速率; 速率为 0 时剩余时间为 ∞
				</span>
			}
		>
			<Panel
				title="eta"
				lang="ESTIMATE"
				rightMeta={
					hasError ? (
							<StatusBadge state="err">{t('common.error', '参数错误')}</StatusBadge>
						) : eta ? (
							<StatusBadge state="ok">{t('common.valid', '已计算')}</StatusBadge>
						) : (
							<Chip variant="default" size="sm">
								{t('common.waitingInput')}
							</Chip>
						)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
						<Section title="输入">
							<label className="flex flex-col gap-1">
								<span className="text-[10.5px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
										{t('eta.labels.done')}
									</span>
									<Input
										mono
										value={processed}
										onChange={(e) => setProcessed(e.target.value)}
										placeholder={t('eta.inputPlaceholder')}
										aria-label={t('eta.labels.done')}
									/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-[10.5px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
										{t('eta.labels.total')}
									</span>
									<Input
										mono
										value={total}
										onChange={(e) => setTotal(e.target.value)}
										placeholder={t('eta.inputPlaceholder')}
										aria-label={t('eta.labels.total')}
									/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-[10.5px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
										{t('eta.labels.elapsed')}
									</span>
									<Input
										mono
										value={elapsed}
										onChange={(e) => setElapsed(e.target.value)}
										placeholder={t('eta.inputPlaceholder')}
										aria-label={t('eta.labels.elapsed')}
									/>
							</label>

							{hasError && (
								<div className="flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
									<AlertCircle
										size={12}
										strokeWidth={1.5}
										className="mt-0.5 shrink-0"
									/>
									<span>{result.error}</span>
								</div>
							)}
						</Section>

						<Section title="结果">
							{eta ? (
								<>
									<MetricRow
										label={t('eta.labels.percent')}
										value={`${fmt2(eta.percent)} %`}
										copied={copiedKey === "percent"}
										onCopy={() =>
											handleCopy("percent", `${fmt2(eta.percent)}%`)
										}
									/>
									<MetricRow
										label={t('eta.labels.rate')}
										value={`${fmt2(eta.ratePerSec)} /s`}
										copied={copiedKey === "rate"}
										onCopy={() =>
											handleCopy("rate", `${fmt2(eta.ratePerSec)}/s`)
										}
									/>
									<MetricRow
										label={t('eta.labels.remaining')}
										value={formatDuration(eta.remainingSec)}
										copied={copiedKey === "remaining"}
										onCopy={() =>
											handleCopy(
												"remaining",
												formatDuration(eta.remainingSec),
											)
										}
									/>
									<MetricRow
										label={t('eta.labels.remaining', '剩余秒数')}
										value={fmt2(eta.remainingSec)}
										copied={copiedKey === "remainingSec"}
										onCopy={() =>
											handleCopy(
												"remainingSec",
												fmt2(eta.remainingSec),
											)
										}
									/>
									<MetricRow
										label={t('eta.labels.eta')}
										value={fmtDate(eta.etaDate)}
										copied={copiedKey === "etaDate"}
										onCopy={() =>
											handleCopy("etaDate", fmtDate(eta.etaDate))
										}
									/>
								</>
							) : isEmpty ? (
								<div className="flex items-center gap-2 px-2 py-3 text-fg-faint text-[11.5px]">
									{t('common.waitingInput')}
								</div>
							) : (
								<div className="flex items-center gap-2 px-2 py-3 text-fg-faint text-[11.5px]">
									{t('common.error', '参数错误, 请检查输入')}
								</div>
							)}
						</Section>

						{eta && eta.percent !== undefined && (
							<Section title="进度条" className="lg:col-span-2">
								<div className="flex flex-col gap-1.5">
									<div className="flex items-baseline justify-between">
										<span className="font-mono text-[13px] text-fg tabular-nums">
											{fmt2(eta.percent)}%
										</span>
										<span className="font-mono text-[11px] text-fg-muted">
											{processed} / {total}
										</span>
									</div>
									<div className="h-2 w-full rounded-sm bg-bg-surface overflow-hidden border border-border-soft">
										<div
											className="h-full bg-accent transition-all duration-150"
											style={{
												width: `${Math.max(0, Math.min(100, eta.percent))}%`,
											}}
										/>
									</div>
								</div>
							</Section>
						)}
					</div>
				</div>
			</Panel>
		</ToolLayout>
	);
};

Eta.displayName = "Eta";

/* ═══════════════════════════════════════════════════════════════
   单条指标
   ═══════════════════════════════════════════════════════════════ */

interface MetricRowProps {
	label: string;
	value: string;
	copied: boolean;
	onCopy: () => void;
}

const MetricRow = ({ label, value, copied, onCopy }: MetricRowProps) => {
	const { t } = useTranslation();
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0 w-24">
				{label}
			</span>
			<span className="flex-1 font-mono text-[13px] text-fg break-all">
				{value}
			</span>
			<button
				type="button"
				onClick={onCopy}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] transition-colors duration-100"
					title={t('common.copy')}
			>
				{copied ? (
					<Check size={10} strokeWidth={2} />
				) : (
					<Copy size={10} strokeWidth={1.5} />
				)}
				{copied ? t('common.copied') : t('common.copy')}
			</button>
		</div>
	);
};
