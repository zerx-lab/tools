import { useEffect, useState } from "react";
import { cn } from "../../lib/cn";
import type { ToolId } from "../../types";

/**
 * StatusBar — 底部状态栏 (精简版)
 *
 * 设计要点:
 * - 高度 22px, 等宽字体, 11px 字号 — 极致紧凑, 类似 VSCode / Zed
 * - 仅保留右侧的实时性能 (cpu / mem / net) + 版本号
 * - 左侧的工具元信息 (就绪 / 工具名 / UTF-8 / CRLF / 项数)
 *   按用户偏好移除, 让状态栏视觉更轻
 *
 * 实现说明:
 * - 仍接收 activeId 作为参数, 便于后续按工具上下文展示状态 (例如未来按需显示 "实时 1.5s")
 *   当前实现中暂不使用, 但保留接口以避免 AppShell 频繁改动
 * - 性能数据使用 mock + 1.5s 抖动模拟实时变化, 后续接入真实采集
 */
export interface StatusBarProps {
	/** 当前激活工具 id, 预留用于按工具上下文展示状态 */
	activeId?: ToolId;
	className?: string;
}

/**
 * 周期性 mock 性能数据 (1.5s 刷新)
 *
 * 设计取舍:
 * - 不调用真实接口, 避免无意义的 IPC 流量
 * - 在 ±2% / ±0.1MB 范围抖动, 模拟真实采样视觉效果
 */
const useMockPerf = () => {
	const [perf, setPerf] = useState({ cpu: 32, mem: 58, netDown: 1.2 });

	useEffect(() => {
		const tick = () => {
			setPerf((prev) => ({
				cpu: Math.max(4, Math.min(96, prev.cpu + (Math.random() * 6 - 3))),
				mem: Math.max(20, Math.min(92, prev.mem + (Math.random() * 2 - 1))),
				netDown: Math.max(0, prev.netDown + (Math.random() * 0.4 - 0.2)),
			}));
		};
		const timer = window.setInterval(tick, 1500);
		return () => window.clearInterval(timer);
	}, []);

	return {
		cpu: Math.round(perf.cpu),
		mem: Math.round(perf.mem),
		netDown: perf.netDown.toFixed(1),
	};
};

export const StatusBar = ({ className }: StatusBarProps) => {
	const perf = useMockPerf();

	return (
		<footer
			className={cn(
				"flex h-[22px] min-h-[22px] w-full items-center",
				"gap-3 px-3",
				"bg-bg-surface border-t border-border",
				"font-mono text-[11px] text-fg-muted tabular-nums",
				"select-none",
				className,
			)}
		>
			{/* ─── 弹性占位 (左侧已留空) ─── */}
			<span className="flex-1" />

			{/* ─── 右侧: 性能监控 ─── */}
			<span className="inline-flex items-center gap-1">
				<span className="text-fg-subtle">cpu</span>
				<span className={cn(perf.cpu > 70 ? "text-warn" : "text-fg")}>
					{perf.cpu}%
				</span>
			</span>

			<span className="inline-flex items-center gap-1">
				<span className="text-fg-subtle">mem</span>
				<span className={cn(perf.mem > 80 ? "text-warn" : "text-fg")}>
					{perf.mem}%
				</span>
			</span>

			<span className="inline-flex items-center gap-1">
				<span className="text-fg-subtle">net</span>
				<span className="text-fg">↓ {perf.netDown} MB/s</span>
			</span>

			<Sep />

			{/* 版本号 */}
			<span className="text-fg-subtle">v0.1.0</span>
		</footer>
	);
};

StatusBar.displayName = "StatusBar";

/* ═══════════════════════════════════════════════════════════════
   分隔符
   ═══════════════════════════════════════════════════════════════ */

const Sep = () => (
	<span className="text-fg-faint" aria-hidden="true">
		│
	</span>
);
