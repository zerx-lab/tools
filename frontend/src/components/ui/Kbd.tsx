import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * Kbd 组件 — 快捷键标记
 *
 * 设计要点:
 * - 等宽字体, 18px 高, 模拟键帽视觉 (底部加粗边框)
 * - 用于工具栏 / 命令面板的快捷键提示
 *
 * @example
 * <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>
 */
export interface KbdProps extends HTMLAttributes<HTMLSpanElement> {
	children: ReactNode;
}

export const Kbd = ({ className, children, ...props }: KbdProps) => {
	return (
		<span
			className={cn(
				"inline-flex items-center justify-center",
				"min-w-[18px] h-[18px] px-1.5",
				"font-mono text-[10px] font-medium",
				"text-fg-muted bg-bg-raised",
				"border border-border-strong border-b-2",
				"rounded-xs select-none",
				className,
			)}
			{...props}
		>
			{children}
		</span>
	);
};

Kbd.displayName = "Kbd";
