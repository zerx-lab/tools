/**
 * 全局类型定义
 *
 * 集中管理跨模块共享的类型, 保持业务与 UI 类型分离
 */

import type { ComponentType, SVGProps } from "react";

/* ═══════════════════════════════════════════════════════════════
   主题
   ═══════════════════════════════════════════════════════════════ */

/**
 * 主题模式
 */
export type ThemeMode = "light" | "dark";

/* ═══════════════════════════════════════════════════════════════
   菜单 / 工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 工具 ID — 用于路由与 tab 标识
 * 与 src/data/menu.ts 中的 id 保持一致
 */
export type ToolId = "home" | "json" | "process" | "ports";

/**
 * Lucide / 自定义图标组件类型
 */
export type IconComponent = ComponentType<
	SVGProps<SVGSVGElement> & { size?: number | string }
>;

/**
 * 侧边栏菜单项
 */
export interface MenuItem {
	/** 唯一标识, 同时作为路由 key */
	id: ToolId;
	/** 展示名称 */
	name: string;
	/** 简短描述 (用于 home 页 / tooltip) */
	desc: string;
	/** 图标组件 */
	icon: IconComponent;
	/** 所属分组 */
	group: MenuGroup;
	/** 是否实时更新 (用于显示绿点指示) */
	live?: boolean;
}

/**
 * 菜单分组 ID
 */
export type MenuGroup = "general" | "data" | "system";

/**
 * 菜单分组定义
 */
export interface MenuGroupDef {
	id: MenuGroup;
	label: string;
}

/* ═══════════════════════════════════════════════════════════════
   Tab (顶部多 tab 标签栏)
   ═══════════════════════════════════════════════════════════════ */

/**
 * 一个打开的 tab
 *
 * 设计取舍:
 * - tab 与 ToolId 一一对应 (单实例): 同一工具不会被打开多次
 * - 如果未来需要多实例 (例如多个 JSON 文档), 再扩展 instanceId
 */
export interface Tab {
	/** 关联的工具 id */
	id: ToolId;
	/** tab 标题 */
	title: string;
	/** 是否可关闭 (例如 home 不可关闭) */
	closable: boolean;
}
