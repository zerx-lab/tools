import { useCallback, useEffect, useState } from "react";
import { Copy, Wand2, RefreshCw, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { generateBatch, decodeUlidTime } from "./lib";

/**
 * Ulid — ULID 生成器页面
 *
 * 设计要点:
 * - 左侧: 数量滑块 + 大小写开关 + "解码首项时间" 展示
 * - 右侧: 多行结果列表, 行级复制 + 全部复制
 * - 利用 generateBatch (monotonicFactory) 保证批量结果字典序严格递增
 */

/** 数量滑块取值范围 */
const MIN_COUNT = 1;
const MAX_COUNT = 100;

export const Ulid = () => {
	const { t } = useTranslation();
	const [count, setCount] = useState<number>(5);
	const [lowercase, setLowercase] = useState(false);
	const [results, setResults] = useState<string[]>([]);
	const [error, setError] = useState<string>("");
	const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
	const [copiedAll, setCopiedAll] = useState(false);

	/** 重新生成 */
	const regenerate = useCallback(() => {
		setError("");
		try {
			let arr = generateBatch(count);
			if (lowercase) arr = arr.map((s) => s.toLowerCase());
			setResults(arr);
		} catch (err) {
			setResults([]);
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [count, lowercase]);

	useEffect(() => {
		regenerate();
	}, [regenerate]);

	const handleCopyOne = async (index: number) => {
		const value = results[index];
		if (!value) return;
		const ok = await copyToClipboard(value);
		if (ok) {
			setCopiedIndex(index);
			window.setTimeout(() => setCopiedIndex(null), 1200);
		}
	};

	const handleCopyAll = async () => {
		if (results.length === 0) return;
		const ok = await copyToClipboard(results.join("\n"));
		if (ok) {
			setCopiedAll(true);
			window.setTimeout(() => setCopiedAll(false), 1200);
		}
	};

	/** 首项的时间戳解码 — 用于直观展示 ULID 的时间属性 */
	const firstDecoded = (() => {
		const sample = results[0];
		if (!sample) return null;
		try {
			return decodeUlidTime(sample);
		} catch {
			return null;
		}
	})();

	return (
		<ToolLayout
			title={t('tools.ulid.name')}
			category={t('groups.generator')}
			icon={<Wand2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={regenerate}
						title={t('ulid.generateBtn')}
					>
						{t('ulid.generateBtn')}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copiedAll ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopyAll}
						disabled={results.length === 0}
					>
						{copiedAll ? t('common.copied') : t('common.copyAll')}
					</Button>
				</>
			}
		>
			<div className="grid flex-1 min-h-0 grid-cols-2">
				{/* ═══ 左: 表单 ═══ */}
				<Panel
					title="options"
					lang="config"
					className="border-r border-border"
					rightMeta={
						<span className="font-mono text-[10.5px] text-fg-muted">
							26 chars
						</span>
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-5 px-4 py-4">
							{/* 数量滑块 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="ulid-count"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t('ulid.options.count')}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{count}{" "}
										<span className="text-fg-faint">
											({MIN_COUNT}..{MAX_COUNT})
										</span>
									</span>
								</div>
								<input
									id="ulid-count"
									type="range"
									min={MIN_COUNT}
									max={MAX_COUNT}
									step={1}
									value={count}
									onChange={(e) => setCount(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label={t('ulid.options.count')}
								/>
							</div>

							{/* 格式选项 */}
							<FormRow label={t('ulid.options.monotonic', '格式')}>
								<label
									className={cn(
										"flex items-center gap-2 cursor-pointer select-none",
										"rounded-sm border border-border bg-bg-raised",
										"px-2.5 py-1.5",
										"hover:bg-bg-hover transition-colors",
									)}
								>
									<input
										type="checkbox"
										checked={lowercase}
										onChange={(e) => setLowercase(e.target.checked)}
										className="accent-accent"
									/>
									<span className="flex-1 text-[12px] text-fg">
										{t('ulid.lowercase', '小写')}
									</span>
									<span className="font-mono text-[10.5px] text-fg-faint">
										a-z
									</span>
								</label>
							</FormRow>

							{/* 时间戳信息 */}
							{firstDecoded && (
								<FormRow label={t('ulid.firstTimestamp', '首项时间')}>
									<div
										className={cn(
											"rounded-sm border border-border bg-bg-raised",
											"px-3 py-2 font-mono text-[11.5px] text-fg-muted",
										)}
									>
										<div className="text-fg">{firstDecoded.toISOString()}</div>
										<div className="text-fg-faint mt-1">
											{t('ulid.localTime', '本地时间')}: {firstDecoded.toLocaleString()}
										</div>
									</div>
								</FormRow>
							)}

							{/* 错误提示 */}
							{error && (
								<div
									className={cn(
										"rounded-sm border border-err-soft bg-err-soft/30",
										"px-3 py-2 text-[12px] text-err",
									)}
								>
									{error}
								</div>
							)}

							{/* 提示 */}
							<div className="text-[11px] text-fg-faint leading-[1.6]">
								<p>
									{t('ulid.hint1', 'ULID = 时间戳 (10 字符) + 随机熵 (16 字符), Crockford Base32 编码.')}
								</p>
								<p className="mt-1">
									{t('ulid.hint2', '批量生成使用 monotonicFactory, 保证同毫秒内字典序严格递增.')}
								</p>
							</div>
						</div>
					</div>
				</Panel>

				{/* ═══ 右: 结果列表 ═══ */}
				<Panel
					title="results"
					lang={`${results.length} items`}
					rightMeta={
						results.length > 0 ? (
							<StatusBadge state="ok">{t('common.ok', '已生成')}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t('common.waitingInput')}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<table className="w-full font-mono text-[12.5px]">
							<tbody>
								{results.map((id, i) => {
									const copied = copiedIndex === i;
									return (
										<tr
											key={`${i}-${id}`}
											className={cn(
												"border-b border-border last:border-0",
												"hover:bg-bg-hover transition-colors",
											)}
										>
											<td
												className={cn(
													"w-[40px] min-w-[40px] px-3 py-2 align-top",
													"border-r border-border",
													"text-[11px] text-fg-faint text-right",
												)}
											>
												{i + 1}
											</td>
											<td className="px-3 py-2 align-top text-fg break-all select-all">
												{id}
											</td>
											<td className="w-[40px] px-2 py-1.5 align-top">
												<Button
													variant="ghost"
													size="icon-sm"
													onClick={() => handleCopyOne(i)}
													title={t('common.copy')}
													aria-label={t('common.copy')}
												>
													{copied ? (
														<Check
															size={11}
															strokeWidth={2}
															className="text-ok"
														/>
													) : (
														<Copy size={11} strokeWidth={1.5} />
													)}
												</Button>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

Ulid.displayName = "Ulid";
