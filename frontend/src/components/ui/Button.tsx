import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * Button 组件
 *
 * 设计要点:
 * - variant: default (默认描边) / primary (主色填充) / ghost (无边框)
 * - size: sm (22px) / md (26px, 默认)
 * - 支持 leftIcon / rightIcon, 图标与文字间距统一为 6px
 * - 通过 forwardRef 支持外部 ref (例如 focus 控制)
 * - 默认 cursor 为 default (符合桌面端 IDE 风格, 而非 web 风格的 pointer)
 */
export type ButtonVariant = "default" | "primary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "icon" | "icon-sm";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	leftIcon?: ReactNode;
	rightIcon?: ReactNode;
}

/* ─── 样式映射 ─── */
const variantClasses: Record<ButtonVariant, string> = {
	default: cn(
		"bg-bg-raised text-fg border border-border-strong",
		"hover:bg-bg-hover",
	),
	primary: cn(
		"bg-accent text-accent-fg border border-accent",
		"hover:brightness-110",
	),
	ghost: cn(
		"bg-transparent text-fg-muted border border-transparent",
		"hover:bg-bg-hover hover:text-fg",
	),
	danger: cn(
		"bg-bg-raised text-err border border-err-soft",
		"hover:bg-err-soft",
	),
};

const sizeClasses: Record<ButtonSize, string> = {
	sm: "h-[22px] px-2 text-[11px] gap-1.5",
	md: "h-[26px] px-2.5 text-[12px] gap-1.5",
	icon: "h-[26px] w-[26px] justify-center",
	"icon-sm": "h-[22px] w-[22px] justify-center",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
	(
		{
			variant = "default",
			size = "md",
			leftIcon,
			rightIcon,
			className,
			children,
			type = "button",
			...props
		},
		ref,
	) => {
		return (
			<button
				ref={ref}
				type={type}
				className={cn(
					/* 基础样式 */
					"inline-flex items-center rounded-sm font-medium",
					"font-sans tracking-tightish",
					"transition-colors duration-100",
					"select-none",
					"disabled:opacity-50 disabled:pointer-events-none",
					"focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-line focus-visible:outline-offset-1",
					/* variant + size */
					variantClasses[variant],
					sizeClasses[size],
					className,
				)}
				{...props}
			>
				{leftIcon && (
					<span className="inline-flex shrink-0 items-center">{leftIcon}</span>
				)}
				{children}
				{rightIcon && (
					<span className="inline-flex shrink-0 items-center">{rightIcon}</span>
				)}
			</button>
		);
	},
);

Button.displayName = "Button";
