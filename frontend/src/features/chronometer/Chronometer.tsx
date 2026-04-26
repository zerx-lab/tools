import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Clock,
	Play,
	Pause,
	RotateCcw,
	Flag,
	Trash2,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { computeLaps, formatTime } from "./lib";

/**
 * Chronometer — 高精度秒表页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (计量 / 秒表) + 工具栏 (复制圈速)
 * - 主体单列:
 *     - 大字号当前时间显示 (HH:MM:SS.mmm)
 *     - 控制按钮: Start / Pause / Lap / Reset
 *     - 圈速列表: 序号 / 本圈耗时 / 累计耗时, 最新圈在顶部
 * - 计时模型:
 *     - 用 performance.now() 取时间戳, 抗系统时钟抖动
 *     - 维护两个状态: accumulatedMs (历史累计) + lastStartTs (本次启动 ts)
 *     - running=true 时 elapsed = accumulated + (now - lastStartTs)
 *     - running=false 时 elapsed = accumulated
 *     - pause 时把 (now - lastStartTs) 累加进 accumulated, 清空 lastStartTs
 *     - reset 全部清零, 圈速列表也清空
 * - 渲染刷新: requestAnimationFrame 循环, running 时更新 displayMs 触发重渲染
 *   (不直接每帧 setState 整个 elapsed, 但 React 18 批处理已足够流畅)
 */

/** 当前高精度时间戳 (ms, 单调递增) */
const nowMs = (): number =>
	typeof performance !== "undefined" && typeof performance.now === "function"
		? performance.now()
		: Date.now();

export const Chronometer = () => {
	const { t } = useTranslation();
	/** 是否正在计时 */
	const [running, setRunning] = useState<boolean>(false);
	/** 已累计的毫秒数 (不含当前 running 段) */
	const [accumulated, setAccumulated] = useState<number>(0);
	/** 本次启动的高精度时间戳; running=false 时为 null */
	const startTsRef = useRef<number | null>(null);
	/** 仅用于触发重渲染的"刷新版本号" — 数值本身无意义 */
	const [, setTick] = useState<number>(0);
	/** 圈速 checkpoints — 第一项是 0 (start 锚点), 之后每次 lap 追加当时的 elapsed */
	const [checkpoints, setCheckpoints] = useState<number[]>([0]);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	/** 当前 elapsed (ms) — 渲染时实时计算, 避免存陈旧值 */
	const computeElapsed = (): number => {
		if (running && startTsRef.current !== null) {
			return accumulated + (nowMs() - startTsRef.current);
		}
		return accumulated;
	};

	/* ─── requestAnimationFrame 循环 (running 时刷新显示) ─── */
	useEffect(() => {
		if (!running) return;
		let frame = 0;
		const loop = () => {
			setTick((t) => (t + 1) % 1_000_000);
			frame = window.requestAnimationFrame(loop);
		};
		frame = window.requestAnimationFrame(loop);
		return () => {
			window.cancelAnimationFrame(frame);
		};
	}, [running]);

	/* ─── 控制 ─── */

	const handleStart = () => {
		if (running) return;
		startTsRef.current = nowMs();
		setRunning(true);
	};

	const handlePause = () => {
		if (!running) return;
		// 把当前 running 段并入 accumulated, 清空起始 ts
		const ts = startTsRef.current;
		if (ts !== null) {
			setAccumulated((acc) => acc + (nowMs() - ts));
		}
		startTsRef.current = null;
		setRunning(false);
	};

	const handleReset = () => {
		startTsRef.current = null;
		setRunning(false);
		setAccumulated(0);
		setCheckpoints([0]);
	};

	const handleLap = () => {
		const elapsed = computeElapsed();
		// 必须在已经有起始锚点 (checkpoints[0]=0) 后追加
		setCheckpoints((cps) => [...cps, elapsed]);
	};

	const handleCopy = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	/* ─── 派生展示数据 ─── */

	const elapsedMs = computeElapsed();
	const lapEntries = computeLaps(checkpoints);
	// 列表反转: 最新圈在顶部
	const lapEntriesDesc = [...lapEntries].reverse();

	const lapTextAll = lapEntries
		.map(
			(l) =>
				`#${String(l.lap).padStart(2, "0")}  本圈 ${formatTime(l.lapMs)}  累计 ${formatTime(l.cumMs)}`,
		)
		.join("\n");

	const hasLaps = lapEntries.length > 0;
	const isStartedOrPaused = running || accumulated > 0;

	return (
		<ToolLayout
			title={t('tools.chronometer.name')}
			category={t('groups.measure')}
			icon={<Clock size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleReset}
						title={t('common.reset')}
						disabled={!isStartedOrPaused && !hasLaps}
					>
						{t('common.reset')}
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
						onClick={() => handleCopy("all", lapTextAll)}
						disabled={!hasLaps}
					>
						{copiedKey === "all" ? t('common.copied') : t('chronometer.copyLaps', '复制圈速')}
					</Button>
				</>
			}
			footer={
				<span>
					使用 performance.now() 高精度时间源 · 暂停后再启动会续算 · Lap 记录"圈速 + 累计"
				</span>
			}
		>
			<Panel
				title="chronometer"
				lang={running ? "RUNNING" : isStartedOrPaused ? "PAUSED" : "IDLE"}
				rightMeta={
			running ? (
				<StatusBadge state="ok">{t('common.ok', '运行中')}</StatusBadge>
			) : isStartedOrPaused ? (
				<StatusBadge state="warn">{t('chronometer.stopBtn', '已暂停')}</StatusBadge>
			) : (
				<Chip variant="default" size="sm">
					{t('common.waitingInput', '空闲')}
				</Chip>
			)
		}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* ─── 主时间显示 ─── */}
					<div className="mb-4 rounded-md border border-border bg-bg-surface px-6 py-8 flex flex-col items-center gap-2">
						<div className="text-[10px] font-medium text-fg-subtle uppercase tracking-[0.12em]">
							elapsed
						</div>
						<div className="font-mono text-fg text-[56px] leading-none font-semibold tabular-nums select-all">
							{formatTime(elapsedMs)}
						</div>
						<div className="font-mono text-fg-muted text-[12px] tabular-nums">
							{formatTime(elapsedMs, false)} ·{" "}
							{(elapsedMs / 1000).toFixed(3)} s
						</div>
					</div>

					{/* ─── 控制按钮 ─── */}
					<div className="mb-4 flex flex-wrap items-center justify-center gap-2">
						{!running ? (
							<Button
								variant="primary"
								size="md"
								leftIcon={<Play size={12} strokeWidth={1.5} />}
								onClick={handleStart}
							>
								{accumulated > 0 ? t('chronometer.resumeBtn', '继续') : t('chronometer.startBtn')}
							</Button>
						) : (
							<Button
								variant="default"
								size="md"
								leftIcon={<Pause size={12} strokeWidth={1.5} />}
								onClick={handlePause}
							>
								{t('chronometer.stopBtn')}
							</Button>
						)}
						<Button
							variant="default"
							size="md"
							leftIcon={<Flag size={12} strokeWidth={1.5} />}
							onClick={handleLap}
							disabled={!isStartedOrPaused}
							title={t('chronometer.lapBtn')}
						>
							{t('chronometer.lapBtn')}
						</Button>
						<Button
							variant="default"
							size="md"
							leftIcon={<RotateCcw size={12} strokeWidth={1.5} />}
							onClick={handleReset}
							disabled={!isStartedOrPaused && !hasLaps}
						>
							{t('chronometer.resetBtn')}
						</Button>
					</div>

					{/* ─── 圈速列表 ─── */}
					<Section
						title={`${t('chronometer.lapsTitle')} (${lapEntries.length})`}
						bodyClassName="gap-0"
					>
						{hasLaps ? (
							<div className="max-h-[360px] overflow-auto scrollbar-thin">
								{/* 表头 */}
								<div className="flex items-center gap-2 border-b border-border-soft px-2 py-1.5 text-[10px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
									<span className="w-10 shrink-0">#</span>
									<span className="flex-1">{t('chronometer.lapTime')}</span>
									<span className="flex-1">{t('chronometer.totalTime')}</span>
									<span className="w-12 shrink-0 text-right">{t('common.copy', '操作')}</span>
								</div>
								{lapEntriesDesc.map((l) => {
									const lapText = formatTime(l.lapMs);
									const cumText = formatTime(l.cumMs);
									const copyText = `#${l.lap}  ${lapText}  ${cumText}`;
									return (
										<div
											key={l.lap}
											className="flex items-center gap-2 border-b border-border-soft px-2 py-1.5 last:border-b-0 hover:bg-bg-hover/40"
										>
											<span className="w-10 shrink-0 font-mono text-[11px] text-fg-faint">
												#{l.lap}
											</span>
											<span className="flex-1 font-mono text-[12.5px] text-fg tabular-nums">
												{lapText}
											</span>
											<span className="flex-1 font-mono text-[12.5px] text-fg-muted tabular-nums">
												{cumText}
											</span>
											<button
												type="button"
												onClick={() =>
													handleCopy(`lap-${l.lap}`, copyText)
												}
												className="w-12 shrink-0 inline-flex items-center justify-end gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] transition-colors duration-100"
												title={t('common.copy')}
											>
												{copiedKey === `lap-${l.lap}` ? (
													<Check size={10} strokeWidth={2} />
												) : (
													<Copy size={10} strokeWidth={1.5} />
												)}
											</button>
										</div>
									);
								})}
							</div>
						) : (
							<div className="px-2 py-3 text-fg-faint text-[11.5px]">
								{t('chronometer.noLaps', '暂无圈速 — 计时启动后点击"记圈"添加')}
							</div>
						)}
					</Section>
				</div>
			</Panel>
		</ToolLayout>
	);
};

Chronometer.displayName = "Chronometer";
