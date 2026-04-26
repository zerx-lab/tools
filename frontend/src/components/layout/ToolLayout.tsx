import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Chip } from "../ui";

/**
 * ToolLayout — 通用工具页面布局
 *
 * 设计要点:
 * - 顶部 38px 工具栏区: 左侧面包屑/标题, 右侧操作按钮 (toolbar slot)
 * - 主体: 由调用者填充, flex 1 占满剩余高度
 * - 底部 (可选): footer slot, 用于显示提示/统计信息
 *
 * 与 JsonFormatter 中的内联布局保持视觉一致, 但抽离出来供其他工具复用,
 * 避免每个 feature 页面都重复实现工具栏/面包屑/分栏样板.
 *
 * 使用示例:
 *   <ToolLayout
 *     title="Base64 字符串"
 *     icon={<Code2 size={13} />}
 *     toolbar={<Button>清空</Button>}
 *   >
 *     <div className="grid grid-cols-2">…</div>
 *   </ToolLayout>
 */

/* ═══════════════════════════════════════════════════════════════
   ToolLayout
   ═══════════════════════════════════════════════════════════════ */

export interface ToolLayoutProps {
	/** 标题 (面包屑最右一项) */
	title: string;
	/** 标题左侧图标 */
	icon?: ReactNode;
	/** 副标题 / 分类前缀 (默认无) */
	category?: string;
	/** 工具栏右侧操作区 */
	toolbar?: ReactNode;
	/** 主体内容 */
	children: ReactNode;
	/** 底部 (可选) — 例如统计行 */
	footer?: ReactNode;
	/** 主体是否填满剩余高度 (默认 true). 设为 false 时主体可滚动 */
	flush?: boolean;
	/** 自定义 className */
	className?: string;
}

export const ToolLayout = ({
	title,
	icon,
	category,
	toolbar,
	children,
	footer,
	flush = true,
	className,
}: ToolLayoutProps) => {
	return (
		<div
			className={cn(
				"flex flex-1 flex-col min-h-0 bg-bg-app",
				className,
			)}
		>
			{/* ─── 顶部工具栏 ─── */}
			<div
				className={cn(
					"flex h-[38px] min-h-[38px] items-center gap-2 px-3",
					"border-b border-border bg-bg-surface",
				)}
			>
				<ToolBreadcrumb title={title} category={category} icon={icon} />
				<div className="flex-1" />
				{toolbar}
			</div>

			{/* ─── 主体 ─── */}
			{flush ? (
				<div className="flex flex-1 min-h-0 min-w-0">{children}</div>
			) : (
				<div className="scrollbar-thin flex-1 min-h-0 overflow-auto">
					{children}
				</div>
			)}

			{/* ─── 底部 (可选) ─── */}
			{footer && (
				<div
					className={cn(
						"flex h-7 min-h-7 items-center gap-2 px-3",
						"border-t border-border bg-bg-surface",
						"text-[11px] text-fg-muted",
					)}
				>
					{footer}
				</div>
			)}
		</div>
	);
};

ToolLayout.displayName = "ToolLayout";

/* ═══════════════════════════════════════════════════════════════
   面包屑 (复用自 JsonFormatter 的同名组件)
   ═══════════════════════════════════════════════════════════════ */

interface ToolBreadcrumbProps {
	title: string;
	category?: string;
	icon?: ReactNode;
}

const ToolBreadcrumb = ({ title, category, icon }: ToolBreadcrumbProps) => {
	return (
		<div className="flex items-center gap-1.5 text-[12px] min-w-0">
			{icon && (
				<span className="text-fg-subtle shrink-0 inline-flex items-center">
					{icon}
				</span>
			)}
			{category && (
				<>
					<span className="text-fg-muted truncate">{category}</span>
					<span className="text-fg-faint shrink-0">/</span>
				</>
			)}
			<span className="font-medium text-fg truncate">{title}</span>
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   PanelHeader — 编辑器/输出面板的头部 (供 IOEditor 等使用)
   ═══════════════════════════════════════════════════════════════ */

export interface PanelHeaderProps {
	title: string;
	lang?: string;
	rightMeta?: ReactNode;
	className?: string;
}

export const PanelHeader = ({
	title,
	lang,
	rightMeta,
	className,
}: PanelHeaderProps) => {
	return (
		<div
			className={cn(
				"flex h-7 min-h-7 items-center gap-2 px-2.5",
				"border-b border-border bg-bg-surface",
				"text-[11px] text-fg-muted",
				className,
			)}
		>
			<span className="font-mono text-fg-muted truncate">{title}</span>
			{lang && (
				<Chip variant="default" size="sm">
					{lang}
				</Chip>
			)}
			<span className="flex-1" />
			{rightMeta}
		</div>
	);
};

PanelHeader.displayName = "PanelHeader";

/* ═══════════════════════════════════════════════════════════════
   Panel — 通用代码块容器
   ═══════════════════════════════════════════════════════════════ */

export interface PanelProps {
	title: string;
	lang?: string;
	rightMeta?: ReactNode;
	children: ReactNode;
	className?: string;
	bodyClassName?: string;
}

/**
 * Panel — 复刻 JsonFormatter 中 EditorPanel 的通用版本
 *
 * 特点:
 * - 头部 28px (PanelHeader)
 * - 主体 flex-1, 由调用方控制具体渲染
 * - 适用于 textarea / pre / 自定义结构化输出
 */
export const Panel = ({
	title,
	lang,
	rightMeta,
	children,
	className,
	bodyClassName,
}: PanelProps) => {
	return (
		<div className={cn("flex min-h-0 min-w-0 flex-col bg-bg-code", className)}>
			<PanelHeader title={title} lang={lang} rightMeta={rightMeta} />
			<div className={cn("min-h-0 flex-1 overflow-hidden", bodyClassName)}>
				{children}
			</div>
		</div>
	);
};

Panel.displayName = "Panel";

/* ═══════════════════════════════════════════════════════════════
   CodeArea — 等宽 textarea (输入)
   ═══════════════════════════════════════════════════════════════ */

export interface CodeAreaProps {
	value: string;
	onChange?: (value: string) => void;
	placeholder?: string;
	readOnly?: boolean;
	spellCheck?: boolean;
	className?: string;
	"aria-label"?: string;
}

export const CodeArea = ({
	value,
	onChange,
	placeholder,
	readOnly,
	spellCheck = false,
	className,
	"aria-label": ariaLabel,
}: CodeAreaProps) => {
	return (
		<textarea
			value={value}
			onChange={(e) => onChange?.(e.target.value)}
			readOnly={readOnly}
			spellCheck={spellCheck}
			aria-label={ariaLabel}
			className={cn(
				"scrollbar-thin h-full w-full resize-none",
				"bg-bg-code text-fg",
				"font-mono text-[12.5px] leading-[1.6]",
				"px-3 py-2",
				"border-0 outline-none",
				"placeholder:text-fg-faint",
				readOnly && "cursor-default",
				className,
			)}
			placeholder={placeholder}
		/>
	);
};

CodeArea.displayName = "CodeArea";

/* ═══════════════════════════════════════════════════════════════
   CodeView — 等宽 pre (只读输出)
   ═══════════════════════════════════════════════════════════════ */

export interface CodeViewProps {
	value: string;
	emptyText?: string;
	className?: string;
	whitespace?: "pre" | "pre-wrap";
}

export const CodeView = ({
	value,
	emptyText = "(空)",
	className,
	whitespace = "pre",
}: CodeViewProps) => {
	return (
		<pre
			className={cn(
				"scrollbar-thin h-full w-full overflow-auto",
				"bg-bg-code text-fg",
				"font-mono text-[12.5px] leading-[1.6]",
				"m-0 px-3 py-2",
				whitespace === "pre" ? "whitespace-pre" : "whitespace-pre-wrap break-words",
				className,
			)}
		>
			{value || <span className="text-fg-faint">{emptyText}</span>}
		</pre>
	);
};

CodeView.displayName = "CodeView";

/* ═══════════════════════════════════════════════════════════════
   IOSplit — 左右双栏 (输入 / 输出) 的标准布局
   ═══════════════════════════════════════════════════════════════ */

export interface IOSplitProps {
	left: ReactNode;
	right: ReactNode;
	className?: string;
}

/**
 * IOSplit — 网格双栏 (左输入 / 右输出)
 *
 * 网格策略:
 * - grid-cols-2 等宽分栏
 * - 左栏 border-r 已交由调用方 (Panel className) 控制, 这里不强加边线
 * - 父容器需要是 flex-1 min-h-0 (例如 ToolLayout 的主体)
 */
export const IOSplit = ({ left, right, className }: IOSplitProps) => {
	return (
		<div
			className={cn(
				"grid flex-1 min-h-0 grid-cols-2",
				className,
			)}
		>
			{left}
			{right}
		</div>
	);
};

IOSplit.displayName = "IOSplit";

/* ═══════════════════════════════════════════════════════════════
   FormRow — 表单行 (label + control), 用于 chmod / temperature 等
   ═══════════════════════════════════════════════════════════════ */

export interface FormRowProps {
	label: string;
	hint?: string;
	children: ReactNode;
	className?: string;
}

export const FormRow = ({ label, hint, children, className }: FormRowProps) => {
	return (
		<div className={cn("flex flex-col gap-1.5", className)}>
			<div className="flex items-baseline gap-2">
				<span className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em]">
					{label}
				</span>
				{hint && (
					<span className="text-[11px] text-fg-faint">{hint}</span>
				)}
			</div>
			{children}
		</div>
	);
};

FormRow.displayName = "FormRow";

/* ═══════════════════════════════════════════════════════════════
   Section — 简单的容器卡片 (设置/输出分组)
   ═══════════════════════════════════════════════════════════════ */

export interface SectionProps {
	title?: string;
	children: ReactNode;
	className?: string;
	bodyClassName?: string;
}

export const Section = ({
	title,
	children,
	className,
	bodyClassName,
}: SectionProps) => {
	return (
		<section
			className={cn(
				"flex flex-col gap-2",
				"rounded-md border border-border bg-bg-raised",
				"px-4 py-3",
				className,
			)}
		>
			{title && (
				<h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">
					{title}
				</h3>
			)}
			<div className={cn("flex flex-col gap-2", bodyClassName)}>{children}</div>
		</section>
	);
};

Section.displayName = "Section";

/* ═══════════════════════════════════════════════════════════════
   StatusBadge — 在工具页面顶部展示 ok/err/warn 的小条
   ═══════════════════════════════════════════════════════════════ */

export interface StatusBadgeProps {
	state: "ok" | "err" | "warn" | "idle";
	children: ReactNode;
}

export const StatusBadge = ({ state, children }: StatusBadgeProps) => {
	const variantMap = {
		ok: "ok",
		err: "err",
		warn: "warn",
		idle: "default",
	} as const;
	return (
		<Chip variant={variantMap[state]} size="sm" dot={state !== "idle"}>
			{children}
		</Chip>
	);
};

StatusBadge.displayName = "StatusBadge";
