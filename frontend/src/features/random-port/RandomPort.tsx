import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Network, RefreshCw, Check } from "lucide-react";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { generatePorts, COMMON_PORTS } from "./lib";

/**
 * RandomPort — 随机端口生成器页面
 *
 * 设计要点:
 * - 左侧: 数量滑块 + min/max 区间 + 是否避开常用端口
 * - 右侧: 多行结果列表, 每个端口标注是否在常用端口黑名单 (仅展示用)
 * - 任意参数变化都重新生成
 */

/** 数量滑块取值范围 */
const MIN_COUNT = 1;
const MAX_COUNT = 50;

/** 端口区间硬约束 */
const PORT_MIN = 1;
const PORT_MAX = 65535;

export const RandomPort = () => {
	const { t } = useTranslation();
	const [count, setCount] = useState<number>(5);
	const [min, setMin] = useState<number>(1024);
	const [max, setMax] = useState<number>(65535);
	const [avoidCommon, setAvoidCommon] = useState<boolean>(true);
	const [results, setResults] = useState<number[]>([]);
	const [error, setError] = useState<string>("");
	const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
	const [copiedAll, setCopiedAll] = useState(false);

	/** 重新生成 */
	const regenerate = useCallback(() => {
		setError("");
		try {
			const arr = generatePorts({ count, min, max, avoidCommon });
			setResults(arr);
		} catch (err) {
			setResults([]);
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [count, min, max, avoidCommon]);

	useEffect(() => {
		regenerate();
	}, [regenerate]);

	const handleCopyOne = async (index: number) => {
		const value = results[index];
		if (value === undefined) return;
		const ok = await copyToClipboard(String(value));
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

	/** 当前区间内可用容量 (展示用) */
	const capacity = (() => {
		if (min > max) return 0;
		let c = max - min + 1;
		if (avoidCommon) {
			for (const p of COMMON_PORTS) {
				if (p >= min && p <= max) c--;
			}
		}
		return Math.max(0, c);
	})();

	return (
		<ToolLayout
			title={t('tools.random-port.name')}
			category={t('groups.generator')}
			icon={<Network size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
							onClick={regenerate}
							title={t('randomPort.generateBtn')}
						>
							{t('randomPort.generateBtn')}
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
							{t('randomPort.portRange', '容量')} {capacity}
						</span>
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-5 px-4 py-4">
							{/* 数量 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="port-count"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t('randomPort.options.count')}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{count}{" "}
										<span className="text-fg-faint">
											({MIN_COUNT}..{MAX_COUNT})
										</span>
									</span>
								</div>
								<input
									id="port-count"
									type="range"
									min={MIN_COUNT}
									max={MAX_COUNT}
									step={1}
									value={count}
									onChange={(e) => setCount(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label="生成数量"
								/>
							</div>

							{/* 区间 min */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="port-min"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t('randomPort.minLabel', '下界 (min)')}
									</label>
									<span className="font-mono text-[11px] text-fg">{min}</span>
								</div>
								<input
									id="port-min"
									type="number"
									min={PORT_MIN}
									max={PORT_MAX}
									value={min}
									onChange={(e) => setMin(Number(e.target.value))}
									className={cn(
										"h-[26px] w-full rounded-sm",
										"border border-border-strong bg-bg-input",
										"px-2.5 font-mono text-[12px] text-fg",
										"focus:outline-2 focus:outline focus:outline-accent-line focus:-outline-offset-1",
										"focus:border-accent",
									)}
									aria-label="下界"
								/>
							</div>

							{/* 区间 max */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="port-max"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t('randomPort.maxLabel', '上界 (max)')}
									</label>
									<span className="font-mono text-[11px] text-fg">{max}</span>
								</div>
								<input
									id="port-max"
									type="number"
									min={PORT_MIN}
									max={PORT_MAX}
									value={max}
									onChange={(e) => setMax(Number(e.target.value))}
									className={cn(
										"h-[26px] w-full rounded-sm",
										"border border-border-strong bg-bg-input",
										"px-2.5 font-mono text-[12px] text-fg",
										"focus:outline-2 focus:outline focus:outline-accent-line focus:-outline-offset-1",
										"focus:border-accent",
									)}
									aria-label="上界"
								/>
							</div>

							{/* 避开常用端口 */}
							<FormRow label={t('randomPort.filterLabel', '过滤')}>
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
										checked={avoidCommon}
										onChange={(e) => setAvoidCommon(e.target.checked)}
										className="accent-accent"
									/>
									<span className="flex-1 text-[12px] text-fg">
										{t('randomPort.avoidCommon', '避开常用端口')}
									</span>
									<span className="font-mono text-[10.5px] text-fg-faint">
										{COMMON_PORTS.size} 个
									</span>
								</label>
							</FormRow>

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
									仅在区间内挑选, 不会探测端口是否真正空闲.
								</p>
								<p className="mt-1">
									默认避开 80 / 443 / 22 / 3306 / 6379 等常见服务端口.
								</p>
							</div>
						</div>
					</div>
				</Panel>

				{/* ═══ 右: 结果列表 ═══ */}
				<Panel
					title="results"
					lang={`${results.length} 项`}
					rightMeta={
						results.length > 0 ? (
							<StatusBadge state="ok">{t('common.valid', '已生成')}</StatusBadge>
						) : error ? (
							<StatusBadge state="err">{t('common.error', '参数错误')}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t('common.waitingInput', '等待')}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<table className="w-full font-mono text-[13px]">
							<tbody>
								{results.map((port, i) => {
									const copied = copiedIndex === i;
									const isCommon = COMMON_PORTS.has(port);
									return (
										<tr
											key={`${i}-${port}`}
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
											<td className="px-3 py-2 align-top text-fg select-all">
												{port}
											</td>
											<td className="px-2 py-2 align-top">
												{isCommon && (
													<span
														className={cn(
															"inline-flex items-center rounded-full",
															"border border-warn-soft bg-warn-soft text-warn",
															"px-1.5 h-4 text-[10px] font-medium",
														)}
														title="该端口在常用端口集合中"
													>
														常用
													</span>
												)}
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

RandomPort.displayName = "RandomPort";
