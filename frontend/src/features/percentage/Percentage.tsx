import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Percent,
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
import { Chip, Input, Button } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { percentOf, whatPercent, changePercent } from "./lib";

/**
 * Percentage — 百分比互算页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (数学 / 百分比) + 工具栏按钮
 * - 主体单列: 三个独立 Section, 各自维护两个数字输入与一个结果显示
 *     1. percentOf  : "X% of Y"             — X 的百分之多少 = ?
 *     2. whatPercent: "X is what % of Y"    — X 是 Y 的百分之多少 = ?
 *     3. changePercent: "from X to Y"       — 从 X 变化到 Y, 变化百分比 = ?
 * - 三组完全解耦, 一组解析失败不影响其他组的渲染
 * - 错误处理: 输入非法 / 分母为 0 时显示局部错误, 不让组件崩溃
 */

/* ═══════════════════════════════════════════════════════════════
   通用工具
   ═══════════════════════════════════════════════════════════════ */

interface CalcOk {
	ok: true;
	value: number;
}
interface CalcErr {
	ok: false;
	error: string;
}
interface CalcEmpty {
	ok: true;
	empty: true;
}
type CalcResult = CalcOk | CalcErr | CalcEmpty;

/**
 * 解析数字 — 容忍千位分隔符 / 下划线 / 末尾百分号
 */
const parseNum = (raw: string): { ok: boolean; value?: number; error?: string } => {
	const cleaned = raw.trim().replace(/[,_]/g, "").replace(/%$/, "");
	if (cleaned.length === 0) {
		return { ok: true };
	}
	if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned)) {
		return { ok: false, error: `"${raw}" 不是合法数字` };
	}
	const v = Number(cleaned);
	if (!Number.isFinite(v)) {
		return { ok: false, error: `"${raw}" 解析为非有限数` };
	}
	return { ok: true, value: v };
};

/**
 * 数字格式化: 整数原样输出, 浮点最多 6 位小数 + 去尾零
 */
const formatNumber = (n: number, maxFrac = 6): string => {
	if (!Number.isFinite(n)) return String(n);
	if (Number.isInteger(n)) return n.toString();
	const fixed = n.toFixed(maxFrac);
	return fixed.replace(/\.?0+$/, "");
};

/**
 * 把"两个输入 + 计算函数"转化为 CalcResult
 *
 * - 任一输入为空 → empty (UI 显示等待)
 * - 任一输入非法 → err (本组报错)
 * - 计算抛错 (例如分母 0) → err
 * - 否则 → ok + value
 */
const computeBinary = (
	a: string,
	b: string,
	fn: (x: number, y: number) => number,
): CalcResult => {
	const pa = parseNum(a);
	const pb = parseNum(b);
	if (!pa.ok) return { ok: false, error: pa.error ?? "非法输入 A" };
	if (!pb.ok) return { ok: false, error: pb.error ?? "非法输入 B" };
	if (pa.value === undefined || pb.value === undefined) {
		return { ok: true, empty: true };
	}
	try {
		const v = fn(pa.value, pb.value);
		return { ok: true, value: v };
	} catch (err) {
		return { ok: false, error: err instanceof Error ? err.message : String(err) };
	}
};

/* ═══════════════════════════════════════════════════════════════
   主组件
   ═══════════════════════════════════════════════════════════════ */

export const Percentage = () => {
	const { t } = useTranslation();
	// 三组独立输入对
	const [a1, setA1] = useState<string>("20");
	const [b1, setB1] = useState<string>("150");

	const [a2, setA2] = useState<string>("30");
	const [b2, setB2] = useState<string>("150");

	const [a3, setA3] = useState<string>("100");
	const [b3, setB3] = useState<string>("130");

	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const r1 = useMemo(() => computeBinary(a1, b1, percentOf), [a1, b1]);
	const r2 = useMemo(() => computeBinary(a2, b2, whatPercent), [a2, b2]);
	const r3 = useMemo(() => computeBinary(a3, b3, changePercent), [a3, b3]);

	const handleSample = () => {
		setA1("20");
		setB1("150");
		setA2("30");
		setB2("150");
		setA3("100");
		setB3("130");
	};

	const handleClear = () => {
		setA1("");
		setB1("");
		setA2("");
		setB2("");
		setA3("");
		setB3("");
	};

	const handleCopy = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	/** 组合所有有效结果用于"复制全部" */
	const allText = useMemo(() => {
		const lines: string[] = [];
		if ("value" in r1 && r1.ok && typeof (r1 as CalcOk).value === "number") {
			lines.push(`${a1}% of ${b1} = ${formatNumber((r1 as CalcOk).value)}`);
		}
		if ("value" in r2 && r2.ok && typeof (r2 as CalcOk).value === "number") {
			lines.push(`${a2} is ${formatNumber((r2 as CalcOk).value)}% of ${b2}`);
		}
		if ("value" in r3 && r3.ok && typeof (r3 as CalcOk).value === "number") {
			lines.push(
				`${a3} → ${b3} change = ${formatNumber((r3 as CalcOk).value)}%`,
			);
		}
		return lines.join("\n");
	}, [r1, r2, r3, a1, b1, a2, b2, a3, b3]);

	return (
		<ToolLayout
			title={t('tools.percentage.name')}
			category={t('groups.math')}
			icon={<Percent size={13} strokeWidth={1.5} />}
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
						onClick={() => handleCopy("all", allText)}
						disabled={allText.length === 0}
					>
						{copiedKey === "all" ? t('common.copied') : t('common.copyAll')}
					</Button>
				</>
			}
			footer={
				<span>
					三种常见百分比问题独立求解 · 支持千位分隔符 · 末尾百分号会被自动剥离
				</span>
			}
		>
			<Panel
				title="percentage"
				lang="3 MODES"
				rightMeta={
					<div className="flex items-center gap-1.5">
						{anyError(r1, r2, r3) ? (
							<StatusBadge state="err">{t('common.error', '含错误')}</StatusBadge>
						) : (
							<Chip variant="default" size="sm">
								{t('common.ok', '就绪')}
							</Chip>
						)}
					</div>
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					<div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
						<ModeCard
							title="X% of Y"
							subtitle={t('percentage.modes.percentOf')}
							leftLabel={t('percentage.labels.x')}
							rightLabel={t('percentage.labels.y')}
							leftValue={a1}
							rightValue={b1}
							onLeftChange={setA1}
							onRightChange={setB1}
							resultLabel={t('percentage.labels.result')}
							resultUnit=""
							resultExpression={
								"value" in r1 && (r1 as CalcOk).value !== undefined
									? `${a1}% × ${b1}`
									: ""
							}
							result={r1}
							copyKey="r1"
							copiedKey={copiedKey}
							onCopy={(text) => handleCopy("r1", text)}
						/>

						<ModeCard
							title="X is what % of Y"
							subtitle={t('percentage.modes.whatPercent')}
							leftLabel={t('percentage.labels.x')}
							rightLabel={t('percentage.labels.y')}
							leftValue={a2}
							rightValue={b2}
							onLeftChange={setA2}
							onRightChange={setB2}
							resultLabel={t('percentage.labels.result')}
							resultUnit="%"
							resultExpression={
								"value" in r2 && (r2 as CalcOk).value !== undefined
									? `${a2} ÷ ${b2} × 100`
									: ""
							}
							result={r2}
							copyKey="r2"
							copiedKey={copiedKey}
							onCopy={(text) => handleCopy("r2", text)}
						/>

						<ModeCard
							title="From X to Y"
							subtitle={t('percentage.modes.percentChange')}
							leftLabel={t('percentage.labels.x')}
							rightLabel={t('percentage.labels.y')}
							leftValue={a3}
							rightValue={b3}
							onLeftChange={setA3}
							onRightChange={setB3}
							resultLabel={t('percentage.labels.result')}
							resultUnit="%"
							resultExpression={
								"value" in r3 && (r3 as CalcOk).value !== undefined
									? `(${b3} − ${a3}) ÷ |${a3}| × 100`
									: ""
							}
							result={r3}
							copyKey="r3"
							copiedKey={copiedKey}
							onCopy={(text) => handleCopy("r3", text)}
						/>
					</div>

					<Section title="使用说明" className="mt-4">
						<ul className="list-disc pl-4 text-[11.5px] text-fg-muted leading-[1.7] space-y-0.5">
							<li>
								<span className="font-medium text-fg">X% of Y</span>: 已知百分比 X 与基数 Y, 求 X% × Y. 例: 20% of 150 = 30
							</li>
							<li>
								<span className="font-medium text-fg">X is what % of Y</span>: 已知部分 X 与整体 Y, 求百分比. 例: 30 is 20% of 150
							</li>
							<li>
								<span className="font-medium text-fg">From X to Y</span>: 已知起止值, 求变化百分比. 例: 100 → 130 = +30%
							</li>
							<li>整体 / 起始值为 0 时分母不可用, 会提示错误</li>
						</ul>
					</Section>
				</div>
			</Panel>
		</ToolLayout>
	);
};

Percentage.displayName = "Percentage";

const anyError = (...rs: CalcResult[]): boolean =>
	rs.some((r) => r.ok === false);

/* ═══════════════════════════════════════════════════════════════
   单个模式卡片
   ═══════════════════════════════════════════════════════════════ */

interface ModeCardProps {
	title: string;
	subtitle: string;
	leftLabel: string;
	rightLabel: string;
	leftValue: string;
	rightValue: string;
	onLeftChange: (v: string) => void;
	onRightChange: (v: string) => void;
	resultLabel: string;
	resultUnit: string;
	resultExpression: string;
	result: CalcResult;
	copyKey: string;
	copiedKey: string | null;
	onCopy: (text: string) => void;
}

const ModeCard = ({
	title,
	subtitle,
	leftLabel,
	rightLabel,
	leftValue,
	rightValue,
	onLeftChange,
	onRightChange,
	resultLabel,
	resultUnit,
	resultExpression,
	result,
	copyKey,
	copiedKey,
	onCopy,
}: ModeCardProps) => {
	const { t } = useTranslation();
	const isOk = result.ok && "value" in result && typeof (result as CalcOk).value === "number";
	const isEmpty = result.ok && "empty" in result && (result as CalcEmpty).empty === true;
	const isErr = !result.ok;

	const valueText = isOk ? formatNumber((result as CalcOk).value) : "";
	const errorText = isErr ? (result as CalcErr).error : "";

	return (
		<Section
			title={title}
			className="flex flex-col gap-2"
			bodyClassName="gap-2"
		>
			<div className="text-[11px] text-fg-muted -mt-1">{subtitle}</div>

			<label className="flex flex-col gap-1">
				<span className="text-[10.5px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
					{leftLabel}
				</span>
				<Input
						mono
						value={leftValue}
						onChange={(e) => onLeftChange(e.target.value)}
						placeholder={t('percentage.inputPlaceholder')}
						aria-label={leftLabel}
					/>
			</label>

			<label className="flex flex-col gap-1">
				<span className="text-[10.5px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
					{rightLabel}
				</span>
				<Input
						mono
						value={rightValue}
						onChange={(e) => onRightChange(e.target.value)}
						placeholder={t('percentage.inputPlaceholder')}
						aria-label={rightLabel}
					/>
			</label>

			<div className="mt-1 rounded-sm border border-border bg-bg-surface px-3 py-2.5">
				<div className="flex items-center gap-2">
					<span className="text-[10.5px] text-fg-subtle uppercase tracking-[0.06em] shrink-0">
						{resultLabel}
					</span>
					{isOk ? (
						<>
							<span className="font-mono text-[20px] font-semibold text-fg tabular-nums">
								{valueText}
							</span>
							{resultUnit && (
								<span className="font-mono text-[13px] text-fg-muted">
									{resultUnit}
								</span>
							)}
							<span className="flex-1" />
							<button
									type="button"
									onClick={() => onCopy(valueText)}
									className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] transition-colors duration-100"
									title={t('common.copy')}
								>
									{copiedKey === copyKey ? (
										<Check size={10} strokeWidth={2} />
									) : (
										<Copy size={10} strokeWidth={1.5} />
									)}
									{copiedKey === copyKey ? t('common.copied') : t('common.copy')}
								</button>
						</>
					) : isEmpty ? (
						<span className="text-fg-faint text-[12px]">{t('common.waitingInput')}</span>
					) : (
						<span className="flex items-start gap-1.5 text-err text-[11.5px]">
							<AlertCircle
								size={11}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							{errorText}
						</span>
					)}
				</div>
				{isOk && resultExpression && (
					<div className="mt-1 font-mono text-[10.5px] text-fg-faint">
						{resultExpression}
					</div>
				)}
			</div>
		</Section>
	);
};
