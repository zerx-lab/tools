/**
 * Layout 布局组件统一导出
 *
 * 用法:
 *   import { AppShell, TitleBar, Sidebar, TabBar, StatusBar } from "@/components/layout";
 */

export { AppShell } from "./AppShell";

export { TitleBar } from "./TitleBar";
export type { TitleBarProps } from "./TitleBar";

export { Sidebar } from "./Sidebar";
export type { SidebarProps } from "./Sidebar";

export { TabBar } from "./TabBar";
export type { TabBarProps } from "./TabBar";

export { StatusBar } from "./StatusBar";
export type { StatusBarProps } from "./StatusBar";

export { ResizeHandle } from "./ResizeHandle";
export type { ResizeHandleProps } from "./ResizeHandle";

/* ─── 通用工具页布局 (ToolLayout 系列) ─── */

export {
	ToolLayout,
	Panel,
	PanelHeader,
	CodeArea,
	CodeView,
	IOSplit,
	FormRow,
	Section,
	StatusBadge,
} from "./ToolLayout";
export type {
	ToolLayoutProps,
	PanelProps,
	PanelHeaderProps,
	CodeAreaProps,
	CodeViewProps,
	IOSplitProps,
	FormRowProps,
	SectionProps,
	StatusBadgeProps,
} from "./ToolLayout";

/* CodeLang 类型 (透传自 ui/CodeEditor) */
export type { CodeLang } from "../ui";
