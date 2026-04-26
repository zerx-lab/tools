import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Calculator,
	RefreshCw,
	Trash2,
	AlertCircle,
	Play,
	History,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { tryEvaluate } from "./lib";

/**
 * MathEval — 数学表达式求值页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (数学 / 数学求值) + 工具栏按钮
 * - 主体单列:
 *     - 输入条: 表达式 + "求值"按钮 (Enter 也能触发)
 *     - 实时预览: 输入即试算, 显示当前结果或错误
 *     - 历史列表: 每次提交追加到顶部, 支持点击重新载入 / 复制结果
 *     - 函数 / 常量 速查表: 简短一屏可见, 提示用户支持的能力
 * - 错误处理: 解析失败时给出友好错误信息, 不让组件崩溃
 */

const SAMPLE_EXPR = "sin(pi/2) + sqrt(16) * 2";

interface HistoryEntry {
	/** 用于 React key, 自增 id */
	id: number;
	/** 求值时的表达式 (trim 后) */
	expr: string;
	/** 是否成功 */
	ok: boolean;
	/** 结果 (ok=true 时填充) */
	value?: number;
	/** 错误信息 (ok=false 时填充) */
	error?: string;
}

/**
 * 数字格式化: 整数原样输出, 浮点最多 12 位有效数字 + 去尾零
 *
 * 选 12 位是因为 IEEE 754 双精度最多保留 ~15-17 位有效数字, 12 位
 * 足以避免大多数浮点伪误差 (例如 0.1+0.2 显示为 0.3)
 */
const formatNumber = (n: number): string => {
	if (!Number.isFinite(n)) return String(n);
	if (Number.isInteger(n)) return n.toString();
	const fixed = n.toPrecision(12);
	if (fixed.includes("e") || fixed.includes("E")) return fixed;
	if (fixed.includes(".")) return fixed.replace(/\.?0+$/, "");
	return fixed;
};

export const MathEval = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_EXPR);
	const [history, setHistory] = useState<HistoryEntry[]>([]);
	const [nextId, setNextId] = useState<number>(1);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	/** 输入变化时的实时试算 (不入历史) */
	const preview = useMemo(() => tryEvaluate(input), [input]);

	const handleEvaluate = () => {
		const trimmed = input.trim();
		if (trimmed.length === 0) return;
		const r = tryEvaluate(trimmed);
		const entry: HistoryEntry = {
			id: nextId,
			expr: trimmed,
			ok: r.ok,
			value: r.value,
			error: r.error,
		};
		setHistory((prev) => [entry, ...prev].slice(0, 50));
		setNextId(nextId + 1);
	};

	const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter") {
			e.preventDefault();
			handleEvaluate();
		}
	};

	const handleClear = () => setInput("");
	const handleSample = () => setInput(SAMPLE_EXPR);
	const handleClearHistory = () => setHistory([]);

	const handleLoad = (expr: string) => setInput(expr);

	const handleCopy = async (key: string, text: string) => {
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const previewText = preview.ok
		? preview.value === undefined
			? ""
			: formatNumber(preview.value)
		: preview.error ?? "";

	return (
		<ToolLayout
			title={t('tools.math-eval.name')}
			category={t('groups.math')}
			icon={<Calculator size={13} strokeWidth={1.5} />}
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
						leftIcon={<Play size={11} strokeWidth={1.5} />}
						onClick={handleEvaluate}
						disabled={input.trim().length === 0}
					>
						{t('mathEval.run', '求值')}
					</Button>
				</>
			}
			footer={
				<span>
					支持 + - * / ^ % 与括号 · 函数 sin/cos/tan/asin/acos/atan/sqrt/log/ln/exp/abs/floor/ceil/round/min/max · 常量 pi · e
				</span>
			}
		>
			<Panel
				title="math.eval"
				lang="EXPR"
				rightMeta={
					preview.ok ? (
						preview.value !== undefined ? (
							<StatusBadge state="ok">{t('common.valid')}</StatusBadge>
						) : (
							<Chip variant="default" size="sm">
								{t('common.waitingInput')}
							</Chip>
						)
					) : (
						<StatusBadge state="err">{t('mathEval.error.invalid')}</StatusBadge>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* 输入条 + 求值按钮 */}
					<div className="mb-3 flex items-center gap-2">
						<label
							htmlFor="math-input"
							className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
						>
							{t('mathEval.exprLabel', '表达式')}
						</label>
						<Input
							id="math-input"
							mono
							value={input}
							onChange={(e) => setInput(e.target.value)}
							onKeyDown={handleKey}
							placeholder={t('mathEval.inputPlaceholder')}
							className="flex-1"
							aria-label={t('mathEval.inputPlaceholder')}
						/>
					</div>

					{/* 实时结果预览 */}
					<div className="mb-4 flex items-center gap-2 rounded-sm border border-border bg-bg-surface px-3 py-2.5">
						<span className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0">
							预览
						</span>
						{preview.ok ? (
							preview.value !== undefined ? (
								<>
									<span className="font-mono text-[18px] font-semibold text-fg tabular-nums">
										{previewText}
									</span>
									<span className="flex-1" />
									<button
										type="button"
										onClick={() => handleCopy("preview", previewText)}
										className="inline-flex items-center gap-1 h-[22px] px-2 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[11px] transition-colors duration-100"
										title="复制预览结果"
									>
										{copiedKey === "preview" ? (
											<Check size={11} strokeWidth={2} />
										) : (
											<Copy size={11} strokeWidth={1.5} />
										)}
										{copiedKey === "preview" ? t('common.copied') : t('common.copy')}
									</button>
								</>
							) : (
								<span className="text-fg-faint text-[12px]">
									(请输入表达式)
								</span>
							)
						) : (
							<span className="flex items-start gap-1.5 text-err text-[12px]">
								<AlertCircle
									size={12}
									strokeWidth={1.5}
									className="mt-0.5 shrink-0"
								/>
								{preview.error}
							</span>
						)}
					</div>

					<div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
						<Section
							title={`历史 (${history.length})`}
							className="lg:col-span-2"
							bodyClassName="gap-1"
						>
							{history.length === 0 ? (
								<div className="flex items-center gap-2 px-2 py-3 text-fg-faint text-[11.5px]">
									<History size={12} strokeWidth={1.5} />
									<span>暂无记录, 输入表达式后点击"求值"或按 Enter</span>
								</div>
							) : (
								<>
									<div className="max-h-[360px] overflow-auto scrollbar-thin">
										{history.map((h) => (
											<HistoryRow
												key={h.id}
												entry={h}
												copiedKey={copiedKey}
												onLoad={() => handleLoad(h.expr)}
												onCopyExpr={() => handleCopy(`expr-${h.id}`, h.expr)}
												onCopyValue={() =>
													h.ok && h.value !== undefined
														? handleCopy(
																`value-${h.id}`,
																formatNumber(h.value),
															)
														: undefined
												}
											/>
										))}
									</div>
									<button
										type="button"
										onClick={handleClearHistory}
										className="self-start inline-flex items-center gap-1 h-[22px] px-2 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[11px] transition-colors duration-100"
										title="清空历史"
									>
										<Trash2 size={11} strokeWidth={1.5} />
										清空历史
									</button>
								</>
							)}
						</Section>

						<Section title="速查表">
							<div className="text-[11.5px] text-fg-muted leading-[1.7]">
								<div className="mb-1 font-medium text-fg">运算符</div>
								<div className="font-mono text-fg-subtle mb-2">
									+ - * / ^ % ( )
								</div>
								<div className="mb-1 font-medium text-fg">函数</div>
								<div className="font-mono text-fg-subtle mb-2">
									sin cos tan asin acos atan
									<br />
									sqrt log ln exp abs
									<br />
									floor ceil round min max
								</div>
								<div className="mb-1 font-medium text-fg">常量</div>
								<div className="font-mono text-fg-subtle">pi e</div>
							</div>
						</Section>
					</div>
				</div>
			</Panel>
		</ToolLayout>
	);
};

MathEval.displayName = "MathEval";

/* ═══════════════════════════════════════════════════════════════
   单条历史记录
   ═══════════════════════════════════════════════════════════════ */

interface HistoryRowProps {
	entry: HistoryEntry;
	copiedKey: string | null;
	onLoad: () => void;
	onCopyExpr: () => void;
	onCopyValue: () => void;
}

const HistoryRow = ({
	entry,
	copiedKey,
	onLoad,
	onCopyExpr,
	onCopyValue,
}: HistoryRowProps) => {
	const valueText =
		entry.ok && entry.value !== undefined ? formatNumber(entry.value) : "";
	return (
		<div className="flex items-start gap-2 border-b border-border-soft px-2 py-2 last:border-b-0">
			<button
				type="button"
				onClick={onLoad}
				className="flex-1 flex flex-col items-start gap-0.5 text-left rounded-xs hover:bg-bg-hover px-1 py-0.5 transition-colors duration-100"
				title="点击重新载入此表达式"
			>
				<span className="font-mono text-[12px] text-fg break-all">
					{entry.expr}
				</span>
				{entry.ok ? (
					<span className="font-mono text-[13px] font-semibold text-accent tabular-nums">
						= {valueText}
					</span>
				) : (
					<span className="flex items-center gap-1 text-err text-[11px]">
						<AlertCircle size={10} strokeWidth={1.5} />
						{entry.error}
					</span>
				)}
			</button>
			<div className="flex flex-col gap-0.5 shrink-0">
				<button
					type="button"
					onClick={onCopyExpr}
					className="inline-flex items-center gap-1 h-[18px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10px] transition-colors duration-100"
					title="复制表达式"
				>
					{copiedKey === `expr-${entry.id}` ? (
						<Check size={9} strokeWidth={2} />
					) : (
						<Copy size={9} strokeWidth={1.5} />
					)}
					expr
				</button>
				<button
					type="button"
					onClick={onCopyValue}
					disabled={!entry.ok}
					className="inline-flex items-center gap-1 h-[18px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10px] disabled:opacity-50 disabled:pointer-events-none transition-colors duration-100"
					title="复制结果"
				>
					{copiedKey === `value-${entry.id}` ? (
						<Check size={9} strokeWidth={2} />
					) : (
						<Copy size={9} strokeWidth={1.5} />
					)}
					value
				</button>
			</div>
		</div>
	);
};
