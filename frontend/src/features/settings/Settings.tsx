import { Monitor, Moon, Sun, RotateCcw, GitBranch, ExternalLink, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn";
import { useSettingsStore, type ThemePreference, type Language } from "../../stores/settingsStore";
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
	const { t } = useTranslation();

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
					{t("settings.title")}
				</h1>

				{/* ─── 外观 ─── */}
				<AppearanceSection />

				{/* ─── 语言 ─── */}
				<LanguageSection />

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
	const { t } = useTranslation();
	return (
		<SettingsSection title={t("settings.appearance.title")}>
			<SettingRow
				label={t("settings.appearance.theme.label")}
				desc={t("settings.appearance.theme.desc")}
			>
				<ThemePicker />
			</SettingRow>
		</SettingsSection>
	);
};

/* ─── 主题选择器 ─── */

interface ThemeOption {
	value: ThemePreference;
	labelKey: string;
	icon: React.ReactNode;
}

const THEME_OPTIONS: ThemeOption[] = [
	{
		value: "light",
		labelKey: "settings.appearance.theme.light",
		icon: <Sun size={13} strokeWidth={1.5} />,
	},
	{
		value: "dark",
		labelKey: "settings.appearance.theme.dark",
		icon: <Moon size={13} strokeWidth={1.5} />,
	},
	{
		value: "system",
		labelKey: "settings.appearance.theme.system",
		icon: <Monitor size={13} strokeWidth={1.5} />,
	},
];

const ThemePicker = () => {
	const { t } = useTranslation();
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
			aria-label={t("settings.appearance.theme.ariaLabel")}
		>
			{THEME_OPTIONS.map((opt) => {
				const isSelected = themePreference === opt.value;
				const label = t(opt.labelKey);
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
								? t("settings.appearance.theme.systemCurrent", {
										current: currentTheme === "dark"
											? t("settings.appearance.theme.currentDark")
											: t("settings.appearance.theme.currentLight"),
								  })
								: label
						}
					>
						{opt.icon}
						<span>{label}</span>
					</button>
				);
			})}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   语言区块
   ═══════════════════════════════════════════════════════════════ */

const LanguageSection = () => {
	const { t } = useTranslation();
	return (
		<SettingsSection title={t("settings.language.title")}>
			<SettingRow
				label={t("settings.language.label")}
				desc={t("settings.language.desc")}
			>
				<LanguagePicker />
			</SettingRow>
		</SettingsSection>
	);
};

interface LanguageOption {
	value: Language;
	labelKey: string;
	icon: React.ReactNode;
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
	{
		value: "zh",
		labelKey: "settings.language.zh",
		icon: <span className="text-[12px]">中</span>,
	},
	{
		value: "en",
		labelKey: "settings.language.en",
		icon: <Languages size={13} strokeWidth={1.5} />,
	},
];

const LanguagePicker = () => {
	const { t } = useTranslation();
	const language = useSettingsStore((s) => s.language);
	const setLanguage = useSettingsStore((s) => s.setLanguage);

	return (
		<div
			className={cn(
				"flex items-center gap-1",
				"rounded-md border border-border bg-bg-raised p-0.5",
			)}
			role="radiogroup"
			aria-label={t("settings.language.ariaLabel")}
		>
			{LANGUAGE_OPTIONS.map((opt) => {
				const isSelected = language === opt.value;
				const label = t(opt.labelKey);
				return (
					<button
						key={opt.value}
						type="button"
						role="radio"
						aria-checked={isSelected}
						onClick={() => setLanguage(opt.value)}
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
						title={label}
					>
						{opt.icon}
						<span>{label}</span>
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
	const { t } = useTranslation();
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
		<SettingsSection title={t("settings.layout.title")}>
			<SettingRow
				label={t("settings.layout.sidebar.label")}
				desc={t("settings.layout.sidebar.desc")}
			>
				<div className="flex items-center gap-2">
					{/* 当前状态指示 */}
					<span
						className={cn(
							"text-[11px] font-mono text-fg-muted",
							"bg-bg-raised border border-border rounded px-2 py-0.5",
						)}
					>
						{collapsed
							? t("settings.layout.sidebar.collapsed")
							: `${width} ${t("settings.layout.sidebar.unit")}`}
					</span>

					{/* 重置按钮 */}
					<Button
						variant="ghost"
						size="sm"
						leftIcon={<RotateCcw size={11} strokeWidth={1.5} />}
						onClick={handleReset}
						disabled={isDefault}
						title={t("settings.layout.sidebar.resetTitle")}
					>
						{t("settings.layout.sidebar.resetBtn")}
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
	const { t } = useTranslation();
	return (
		<SettingsSection title={t("settings.about.title")}>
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
						{t("settings.about.description")}
					</p>
				</div>
			</div>

			{/* 链接列表 */}
			<AboutLinkRow
				label={t("settings.about.github")}
				href="https://github.com/zerx-lab/ztool"
				desc={t("settings.about.githubDesc")}
			/>
			<AboutLinkRow
				label={t("settings.about.report")}
				href="https://github.com/zerx-lab/ztool/issues"
				desc={t("settings.about.reportDesc")}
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
