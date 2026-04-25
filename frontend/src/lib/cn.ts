import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * 合并 className 工具函数
 * - 使用 clsx 处理条件类名
 * - 使用 tailwind-merge 智能合并 Tailwind 冲突类 (例如 px-2 + px-4 → px-4)
 *
 * @example
 * cn("px-2 py-1", isActive && "bg-accent", className)
 */
export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}
