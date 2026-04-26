import { Monitor, Moon, Sun, RotateCcw, GitBranch, ExternalLink } from "lucide-react";
import { cn } from "../../lib/cn";
import { useSettingsStore, type ThemePreference } from "../../stores/settingsStore";
import { useThemeStore } from "../../stores/themeStore";
import { useSidebarStore, DEFAULT_WIDTH } from "../../stores/sidebarStore";
import { Button } from "../../components/ui";

/**
 * SettingsPage — 应用设置页面
 *
 * 分区:
 * 1. 外观 (Appearance)  — 主题偏好 (light / dark / system)
 * 2. 布局 (Layout)       — 侧边栏宽度管理
 * 3. 关于 (About)        — 版本信息 / 项目链接
 *
 * 设计约定:
 * - 最大宽度 780px, 水平居中, 内容与 HomePage 保持一致的间距风格
 * - 每个区块用分隔线 + 区块标题区分
 * - 设置行: 左侧 label + desc, 右侧 control (与 VS Code / Linear 设置页对齐)
 */
export const SettingsPage = () => {
	return (
		<div
			className={cn(
				"scrollbar-thin flex-1 min-h-0 overflow-y-auto",
				"bg-bg-app",
			)}
		>
			<div
				className={cn(
					"mx-auto flex max-w-[780px] flex-col",
					"px-8 py-8 gap-0",
				)}
			>
				{/* 页标题 */}
				<h1
					className={cn(
						"text-[15px] font-semibold tracking-snug text-fg",
						"mb-6",
					)}
				>
					设置
				</h1>

				{/* ─── 外观 ─── */}
				<AppearanceSection />

				{/* ─── 布局 ─── */}
				<LayoutSection />

				{/* ─── 关于 ─── */}
				<AboutSection />
			</div>
		</div>
	);
};

SettingsPage.displayName = "SettingsPage";

/* ═══════════════════════════════════════════════════════════════
   区块容器
   ═══════════════════════════════════════════════════════════════ */

interface SettingsSectionProps {
	title: string;
	children: React.ReactNode;
}

const SettingsSection = ({ title, children }: SettingsSectionProps) => (
	<section className="mb-8">
		{/* 区块标题 + 分隔线 */}
		<div className="flex items-center gap-3 mb-4">
			<span
				className={cn(
					"text-[10px] font-semibold uppercase tracking-[0.1em]",
					"text-fg-subtle whitespace-nowrap",
				)}
			>
				{title}
			</span>
			<div className="flex-1 h-px bg-border" />
		</div>

		{/* 内容 */}
		<div
			className={cn(
				"rounded-md border border-border bg-bg-surface",
				"divide-y divide-border",
			)}
		>
			{children}
		</div>
	</section>
);

/* ═══════════════════════════════════════════════════════════════
   设置行
   ═══════════════════════════════════════════════════════════════ */

interface SettingRowProps {
	label: string;
	desc?: string;
	children: React.ReactNode;
}

const SettingRow = ({ label, desc, children }: SettingRowProps) => (
	<div
		className={cn(
			"flex items-center justify-between gap-6",
			"px-4 py-3.5",
			"min-h-[52px]",
		)}
	>
		{/* 左侧: 名称 + 描述 */}
		<div className="flex flex-col gap-0.5 min-w-0">
			<span className="text-[12.5px] font-medium text-fg leading-tight">
				{label}
			</span>
			{desc && (
				<span className="text-[11px] text-fg-subtle leading-tight">{desc}</span>
			)}
		</div>

		{/* 右侧: 控件 */}
		<div className="flex items-center shrink-0">{children}</div>
	</div>
);

/* ═══════════════════════════════════════════════════════════════
   外观区块
   ═══════════════════════════════════════════════════════════════ */

const AppearanceSection = () => {
	return (
		<SettingsSection title="外观">
			<SettingRow label="主题" desc="选择界面的颜色主题">
				<ThemePicker />
			</SettingRow>
		</SettingsSection>
	);
};

/* ─── 主题选择器 ─── */

interface ThemeOption {
	value: ThemePreference;
	label: string;
	icon: React.ReactNode;
}

const THEME_OPTIONS: ThemeOption[] = [
	{
		value: "light",
		label: "浅色",
		icon: <Sun size={13} strokeWidth={1.5} />,
	},
	{
		value: "dark",
		label: "深色",
		icon: <Moon size={13} strokeWidth={1.5} />,
	},
	{
		value: "system",
		label: "跟随系统",
		icon: <Monitor size={13} strokeWidth={1.5} />,
	},
];

const ThemePicker = () => {
	const themePreference = useSettingsStore((s) => s.themePreference);
	const setThemePreference = useSettingsStore((s) => s.setThemePreference);
	// 读取当前实际主题，用于在 system 模式下展示选中态
	const currentTheme = useThemeStore((s) => s.theme);

	return (
		<div
			className={cn(
				"flex items-center gap-1",
				"rounded-md border border-border bg-bg-raised p-0.5",
			)}
			role="radiogroup"
			aria-label="主题选择"
		>
			{THEME_OPTIONS.map((opt) => {
				const isSelected = themePreference === opt.value;
				return (
					<button
						key={opt.value}
						type="button"
						role="radio"
						aria-checked={isSelected}
						onClick={() => setThemePreference(opt.value)}
						className={cn(
							"inline-flex items-center gap-1.5",
							"px-2.5 py-1 rounded-[4px]",
							"text-[11.5px] font-medium",
							"transition-colors duration-100",
							"select-none",
							isSelected
								? "bg-bg-surface text-fg shadow-sm border border-border"
								: "text-fg-muted hover:text-fg hover:bg-bg-hover",
						)}
						title={
							opt.value === "system"
								? `跟随系统 (当前: ${currentTheme === "dark" ? "深色" : "浅色"})`
								: opt.label
						}
					>
						{opt.icon}
						<span>{opt.label}</span>
					</button>
				);
			})}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   布局区块
   ═══════════════════════════════════════════════════════════════ */

const LayoutSection = () => {
	const width = useSidebarStore((s) => s.width);
	const collapsed = useSidebarStore((s) => s.collapsed);
	const resetWidth = useSidebarStore((s) => s.resetWidth);
	const setCollapsed = useSidebarStore((s) => s.setCollapsed);

	const isDefault = width === DEFAULT_WIDTH && !collapsed;

	const handleReset = () => {
		resetWidth();
		setCollapsed(false);
	};

	return (
		<SettingsSection title="布局">
			<SettingRow
				label="侧边栏"
				desc="当前宽度可通过拖拽右边缘调整，双击重置"
			>
				<div className="flex items-center gap-2">
					{/* 当前状态指示 */}
					<span
						className={cn(
							"text-[11px] font-mono text-fg-muted",
							"bg-bg-raised border border-border rounded px-2 py-0.5",
						)}
					>
						{collapsed ? "已折叠" : `${width} px`}
					</span>

					{/* 重置按钮 */}
					<Button
						variant="ghost"
						size="sm"
						leftIcon={<RotateCcw size={11} strokeWidth={1.5} />}
						onClick={handleReset}
						disabled={isDefault}
						title="重置为默认宽度"
					>
						重置
					</Button>
				</div>
			</SettingRow>
		</SettingsSection>
	);
};

/* ═══════════════════════════════════════════════════════════════
   关于区块
   ═══════════════════════════════════════════════════════════════ */

const AboutSection = () => {
	return (
		<SettingsSection title="关于">
			{/* 应用信息 */}
			<div className="px-4 py-4 flex items-start gap-4">
				{/* 应用图标区 */}
				<div
					className={cn(
						"inline-flex size-10 shrink-0 items-center justify-center",
						"rounded-lg bg-fg text-bg-app",
						"font-mono text-[13px] font-bold tracking-tighter",
					)}
					aria-hidden="true"
				>
					Z
				</div>

				{/* 应用名 + 版本 + 描述 */}
				<div className="flex flex-col gap-1 min-w-0">
					<div className="flex items-baseline gap-2">
						<span className="text-[13px] font-semibold text-fg">ZTools</span>
						<span
							className={cn(
								"text-[10px] font-medium text-fg-subtle",
								"bg-bg-raised border border-border rounded px-1.5 py-0.5",
								"font-mono",
							)}
						>
							v0.1.0
						</span>
					</div>
					<p className="text-[11.5px] text-fg-muted leading-relaxed">
						一个为开发者打造的工具集，集成 70+ 常用工具，开箱即用。
					</p>
				</div>
			</div>

			{/* 链接列表 */}
			<AboutLinkRow
				label="GitHub 仓库"
				href="https://github.com/zerx-lab/ztool"
				desc="查看源代码、提交 Issue 或 PR"
			/>
			<AboutLinkRow
				label="报告问题"
				href="https://github.com/zerx-lab/ztool/issues"
				desc="发现 Bug 或有功能建议？欢迎反馈"
			/>
		</SettingsSection>
	);
};

interface AboutLinkRowProps {
	label: string;
	href: string;
	desc?: string;
}

const AboutLinkRow = ({ label, href, desc }: AboutLinkRowProps) => (
	<div
		className={cn(
			"flex items-center justify-between gap-4",
			"px-4 py-3",
		)}
	>
		<div className="flex flex-col gap-0.5 min-w-0">
			<span className="text-[12.5px] font-medium text-fg">{label}</span>
			{desc && (
				<span className="text-[11px] text-fg-subtle">{desc}</span>
			)}
		</div>

		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className={cn(
				"inline-flex items-center gap-1.5 shrink-0",
				"text-[11.5px] font-medium text-fg-muted",
				"hover:text-accent transition-colors duration-100",
			)}
			title={href}
		>
			<GitBranch size={12} strokeWidth={1.5} />
			<span className="font-mono text-[10.5px] truncate max-w-[200px]">
				{href.replace("https://", "")}
			</span>
			<ExternalLink size={11} strokeWidth={1.5} />
		</a>
	</div>
);
