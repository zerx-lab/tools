import type { HTMLAttributes, ReactNode } from "react";
import { useMemo } from "react";
import { cn } from "../../lib/cn";

/**
 * 数据可视化共享组件集合
 *
 * 包含:
 * - Label    : 小写大写字母间距强调的章节标签 (例如 "RECENT", "PINNED")
 * - Sparkline: 纯 SVG 折线图, 无外部依赖
 * - Bar      : 进度条 / 占用条 (用于 CPU / Memory 表格列)
 * - Stat     : 指标卡 (label + 大号数值 + 单位 + 可选 sparkline)
 *
 * 设计要点:
 * - 全部使用 currentColor, 颜色由父级 className 控制 (text-accent / text-fg-muted)
 * - Sparkline / Bar 不依赖任何 charting 库, 保持产物极小
 * - Stat 用于 Process / Home 等场景的 KPI 展示
 */

/* ═══════════════════════════════════════════════════════════════
   Label — 小章节标签
   ═══════════════════════════════════════════════════════════════ */

export interface LabelProps extends HTMLAttributes<HTMLDivElement> {
	children: ReactNode;
}

export const Label = ({ className, children, ...props }: LabelProps) => {
	return (
		<div
			className={cn(
				"text-[10px] font-semibold uppercase",
				"text-fg-subtle tracking-[0.08em]",
				"select-none",
				className,
			)}
			{...props}
		>
			{children}
		</div>
	);
};

Label.displayName = "Label";

/* ═══════════════════════════════════════════════════════════════
   Sparkline — 纯 SVG 迷你折线图
   ═══════════════════════════════════════════════════════════════ */

export interface SparklineProps {
	/** 数据点数组 (至少 2 个点) */
	data: number[];
	/** 宽度 (px), 默认 84 */
	width?: number;
	/** 高度 (px), 默认 22 */
	height?: number;
	/** 是否填充曲线下方区域 (使用 currentColor 0.10 alpha) */
	fill?: boolean;
	/** 线宽 */
	strokeWidth?: number;
	className?: string;
}

export const Sparkline = ({
	data,
	width = 84,
	height = 22,
	fill = true,
	strokeWidth = 1.25,
	className,
}: SparklineProps) => {
	const { d, area } = useMemo(() => {
		if (!data || data.length < 2) {
			return { d: "", area: "" };
		}
		const max = Math.max(...data, 1);
		const min = Math.min(...data, 0);
		const span = Math.max(max - min, 1);
		const step = width / (data.length - 1);
		const pts = data.map((v, i) => [
			i * step,
			height - ((v - min) / span) * (height - 2) - 1,
		]);
		const dPath = pts
			.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`))
			.join(" ");
		const areaPath = `${dPath} L${width},${height} L0,${height} Z`;
		return { d: dPath, area: areaPath };
	}, [data, width, height]);

	if (!d) return null;

	return (
		<svg
			width={width}
			height={height}
			className={cn("block overflow-visible", className)}
			aria-hidden="true"
		>
			{fill && <path d={area} fill="currentColor" opacity={0.1} />}
			<path
				d={d}
				fill="none"
				stroke="currentColor"
				strokeWidth={strokeWidth}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
};

Sparkline.displayName = "Sparkline";

/* ═══════════════════════════════════════════════════════════════
   Bar — 横向占比条
   ═══════════════════════════════════════════════════════════════ */

export interface BarProps {
	/** 当前值 */
	value: number;
	/** 最大值 (用于计算百分比), 默认 100 */
	max?: number;
	/** 宽度 (px), 默认 60 */
	width?: number;
	/** 高度 (px), 默认 4 */
	height?: number;
	/** 填充颜色 (CSS color), 默认使用 currentColor */
	color?: string;
	className?: string;
}

export const Bar = ({
	value,
	max = 100,
	width = 60,
	height = 4,
	color = "currentColor",
	className,
}: BarProps) => {
	const pct = Math.max(0, Math.min(100, (value / max) * 100));
	return (
		<div
			className={cn("overflow-hidden rounded-full bg-border-soft", className)}
			style={{ width, height }}
			aria-valuenow={value}
			aria-valuemax={max}
			role="progressbar"
		>
			<div
				className="h-full rounded-full"
				style={{ width: `${pct}%`, background: color }}
			/>
		</div>
	);
};

Bar.displayName = "Bar";

/* ═══════════════════════════════════════════════════════════════
   Stat — KPI 指标卡
   ═══════════════════════════════════════════════════════════════ */

export interface StatProps {
	/** 指标名 (例如 "CPU") */
	label: string;
	/** 主数值 (字符串以保留原始格式, 例如 "9.4") */
	value: ReactNode;
	/** 单位 (例如 "%", "MB/s", "GB / 16") */
	unit?: string;
	/** 可选 sparkline 数据 */
	series?: number[];
	/** sparkline 颜色 className (例如 "text-accent" / "text-fg-muted") */
	seriesClassName?: string;
	/** 状态点 颜色 (例如 "bg-ok") */
	statusClassName?: string;
	className?: string;
}

export const Stat = ({
	label,
	value,
	unit,
	series,
	seriesClassName,
	statusClassName,
	className,
}: StatProps) => {
	return (
		<div
			className={cn(
				"flex flex-col gap-1.5",
				"rounded-md border border-border bg-bg-raised",
				"px-3.5 py-3",
				className,
			)}
		>
			<div className="flex items-center gap-1.5">
				<span className="text-[11px] font-medium tracking-tightish text-fg-muted">
					{label}
				</span>
				{statusClassName && (
					<span
						className={cn("inline-block size-1 rounded-full", statusClassName)}
						aria-hidden="true"
					/>
				)}
			</div>
			<div className="flex items-baseline gap-1">
				<span className="font-mono text-[22px] font-medium tracking-crisp text-fg">
					{value}
				</span>
				{unit && (
					<span className="font-mono text-[11px] text-fg-subtle">{unit}</span>
				)}
			</div>
			{series && series.length > 1 && (
				<div className={cn("text-fg-muted", seriesClassName)}>
					<Sparkline data={series} width={140} height={20} />
				</div>
			)}
		</div>
	);
};

Stat.displayName = "Stat";
