import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

/**
 * Input 组件
 *
 * 设计要点:
 * - 高度统一为 26px, 与 Button (md) 对齐, 方便工具栏并排
 * - 默认描边 + 聚焦时使用 accent 色轮廓 (outline-2, offset -1)
 * - 支持 mono 模式 (用于 PID, 端口, JSON 路径等等宽场景)
 * - 通过 forwardRef 支持外部 ref (例如自动聚焦, 命令面板等)
 */
export type InputSize = "sm" | "md";

export interface InputProps
	extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
	/** 尺寸: sm (22px) / md (26px, 默认) */
	inputSize?: InputSize;
	/** 是否使用等宽字体 */
	mono?: boolean;
}

/* ─── 样式映射 ─── */
const sizeClasses: Record<InputSize, string> = {
	sm: "h-[22px] px-2 text-[11px]",
	md: "h-[26px] px-2.5 text-[12px]",
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
	(
		{ inputSize = "md", mono = false, className, type = "text", ...props },
		ref,
	) => {
		return (
			<input
				ref={ref}
				type={type}
				className={cn(
					/* 基础样式 */
					"min-w-0 rounded-sm",
					"bg-bg-input text-fg",
					"border border-border-strong",
					"placeholder:text-fg-faint",
					"transition-colors duration-100",
					/* 聚焦态 — 使用 outline 而非 ring, 避免抖动 */
					"focus:outline-2 focus:outline focus:outline-accent-line focus:-outline-offset-1",
					"focus:border-accent",
					/* 禁用态 */
					"disabled:opacity-60 disabled:pointer-events-none",
					/* 字体 */
					mono ? "font-mono" : "font-sans",
					/* 尺寸 */
					sizeClasses[inputSize],
					className,
				)}
				{...props}
			/>
		);
	},
);

Input.displayName = "Input";
