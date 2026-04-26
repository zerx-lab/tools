import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Minus, Square, X, Copy as CopyIcon, Moon, Sun } from "lucide-react";
import { cn } from "../../lib/cn";
import {
	closeWindow,
	isMaximised,
	minimiseWindow,
	toggleMaximiseWindow,
} from "../../lib/window";
import { useThemeStore } from "../../stores/themeStore";

/**
 * 自定义 TitleBar (无原生窗口边框时使用)
 *
 * 设计要点:
 * - 整体高度 36px, 对齐 Windows 11 风格
 * - 拖拽区域: 通过 `wails-drag` (CSS --wails-draggable: drag) 让中间区域可以拖动窗口
 *   交互元素 (logo 容器除外的按钮) 通过 `wails-no-drag` 禁用拖拽
 * - 双击拖拽区域 → 切换最大化 (常见的桌面端约定)
 * - 三个窗口控制按钮: 最小化 / 最大化-还原 / 关闭, 关闭按钮 hover 时变红
 * - 主题切换按钮放置在右侧控制区, 紧邻窗口控制按钮
 *
 * 关于状态同步:
 * - 启动时与每次 ToggleMaximise 后, 我们查询一次窗口最大化状态以切换图标
 * - wails3 alpha 暂未提供 window state change 事件订阅, 所以补一层 250ms 轮询作为兜底
 *   (轮询很轻量, 仅在窗口存在期间运行)
 */
export interface TitleBarProps {
	/** 应用名 */
	title?: string;
	/** 子标题 / 面包屑 (例如当前 tab 的标题) */
	subtitle?: string;
	className?: string;
}

export const TitleBar = ({
	title = "ZTools",
	subtitle,
	className,
}: TitleBarProps) => {
	const { t } = useTranslation();
	const theme = useThemeStore((s) => s.theme);
	const toggleTheme = useThemeStore((s) => s.toggleTheme);
	const [maximised, setMaximised] = useState(false);

	// 同步 maximised 状态: 启动 + 轮询兜底
	useEffect(() => {
		let cancelled = false;
		const sync = async () => {
			const v = await isMaximised();
			if (!cancelled) setMaximised(v);
		};
		sync();
		const timer = window.setInterval(sync, 250);
		return () => {
			cancelled = true;
			window.clearInterval(timer);
		};
	}, []);

	// 双击拖拽区切换最大化
	const handleDragDoubleClick = async () => {
		await toggleMaximiseWindow();
	};

	const handleToggleMaximise = async () => {
		await toggleMaximiseWindow();
	};

	return (
		<div
			className={cn(
				"flex h-9 min-h-9 w-full items-center",
				"bg-bg-surface border-b border-border",
				"text-xs text-fg-muted",
				"select-none",
				className,
			)}
		>
			{/* ─── 拖拽区 + 标题 ─── */}
			{/*
			 * 此区域是 wails 自定义 titlebar 的拖拽热区, 双击切换最大化, 不是常规的可交互按钮.
			 * 这里仅监听 onDoubleClick 是因为窗口拖拽本身由 wails 通过
			 * `--wails-draggable: drag` CSS 属性接管 (见 .wails-drag 工具类),
			 * 不需要在 React 层处理 mousedown / mousemove. 因此忽略对应的 a11y lint.
			 */}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: wails titlebar 拖拽区, 非常规交互元素 */}
			<div
				className="wails-drag flex h-full flex-1 items-center gap-2 px-3"
				onDoubleClick={handleDragDoubleClick}
			>
				{/* 标题 */}
					<span className="text-xs font-medium tracking-snug text-fg">
						{title}
					</span>

				{/* 子标题 (面包屑) */}
				{subtitle && (
					<>
						<span className="text-fg-faint">/</span>
						<span className="truncate text-xs text-fg-muted">{subtitle}</span>
					</>
				)}
			</div>

			{/* ─── 主题切换按钮 ─── */}
			<button
				type="button"
				onClick={toggleTheme}
				className={cn(
						"wails-no-drag",
						"flex h-9 w-9 items-center justify-center",
						"text-fg-muted hover:bg-bg-hover hover:text-fg",
						"transition-colors duration-100",
					)}
					aria-label={theme === "dark" ? t("titlebar.switchToLight") : t("titlebar.switchToDark")}
					title={theme === "dark" ? t("titlebar.lightMode") : t("titlebar.darkMode")}
			>
				{theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
			</button>

			{/* ─── 窗口控制按钮组 (Windows 11 风格) ─── */}
			<div className="wails-no-drag flex h-full">
				{/* 最小化 */}
				<button
					type="button"
					onClick={minimiseWindow}
					className={cn(
						"flex h-9 w-[46px] items-center justify-center",
						"text-fg-muted hover:bg-bg-hover hover:text-fg",
						"transition-colors duration-100",
					)}
						aria-label={t("titlebar.minimize")}
						title={t("titlebar.minimize")}
				>
					<Minus size={14} strokeWidth={1.5} />
				</button>

				{/* 最大化 / 还原 */}
				<button
					type="button"
					onClick={handleToggleMaximise}
					className={cn(
						"flex h-9 w-[46px] items-center justify-center",
						"text-fg-muted hover:bg-bg-hover hover:text-fg",
						"transition-colors duration-100",
					)}
						aria-label={maximised ? t("titlebar.restore") : t("titlebar.maximize")}
						title={maximised ? t("titlebar.restore") : t("titlebar.maximize")}
				>
					{maximised ? (
						<CopyIcon size={12} strokeWidth={1.5} />
					) : (
						<Square size={12} strokeWidth={1.5} />
					)}
				</button>

				{/* 关闭 */}
				<button
					type="button"
					onClick={closeWindow}
					className={cn(
						"flex h-9 w-[46px] items-center justify-center",
						"text-fg-muted",
						"transition-colors duration-100",
						"hover:bg-[#e81123] hover:text-white",
					)}
						aria-label={t("titlebar.close")}
						title={t("titlebar.close")}
				>
					<X size={14} strokeWidth={1.5} />
				</button>
			</div>
		</div>
	);
};

TitleBar.displayName = "TitleBar";
