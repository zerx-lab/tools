import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * Chip 组件 — 用于状态标签 / 类别标记
 *
 * 设计要点:
 * - variant: default (中性) / accent (主色) / ok (成功) / warn (警告) / err (错误)
 * - size: sm (16px) / md (20px, 默认)
 * - 可附加 dot 前缀 (用于状态指示, 例如 "● running")
 * - 圆角胶囊形, 文字使用 11px (默认) / 10px (sm)
 */
export type ChipVariant = "default" | "accent" | "ok" | "warn" | "err";
export type ChipSize = "sm" | "md";

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
	variant?: ChipVariant;
	size?: ChipSize;
	/** 是否显示前置状态点 (颜色与 variant 关联) */
	dot?: boolean;
	/** 自定义前缀 (优先于 dot) */
	leading?: ReactNode;
}

/* ─── 样式映射 ─── */
const variantClasses: Record<ChipVariant, string> = {
	default: cn("bg-bg-hover text-fg-muted border border-border-soft"),
	accent: cn("bg-accent-soft text-accent border border-accent-line"),
	ok: cn("text-ok bg-ok-soft border border-ok-soft"),
	warn: cn("text-warn bg-warn-soft border border-warn-soft"),
	err: cn("text-err bg-err-soft border border-err-line"),
};

const sizeClasses: Record<ChipSize, string> = {
	sm: "h-4 px-1.5 text-[10px] gap-1",
	md: "h-5 px-2 text-[11px] gap-1",
};

/* dot 颜色根据 variant 自动选取 */
const dotColors: Record<ChipVariant, string> = {
	default: "bg-fg-faint",
	accent: "bg-accent",
	ok: "bg-ok",
	warn: "bg-warn",
	err: "bg-err",
};

export const Chip = forwardRef<HTMLSpanElement, ChipProps>(
	(
		{
			variant = "default",
			size = "md",
			dot = false,
			leading,
			className,
			children,
			...props
		},
		ref,
	) => {
		return (
			<span
				ref={ref}
				className={cn(
					/* 基础样式 */
					"inline-flex items-center rounded-full font-medium",
					"whitespace-nowrap select-none",
					/* variant + size */
					variantClasses[variant],
					sizeClasses[size],
					className,
				)}
				{...props}
			>
				{leading ? (
					<span className="inline-flex shrink-0 items-center">{leading}</span>
				) : dot ? (
					<span
						className={cn(
							"inline-block size-1.5 shrink-0 rounded-full",
							dotColors[variant],
						)}
					/>
				) : null}
				{children}
			</span>
		);
	},
);

Chip.displayName = "Chip";
