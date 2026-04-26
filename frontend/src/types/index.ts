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
 * 工具 ID — 字符串别名
 *
 * 设计变更说明 (重要):
 * - 历史版本中 ToolId 是硬编码的 union ("home" | "json" | ...)
 * - 为了支持工具注册表 (toolRegistry) 动态注册大量工具,
 *   将 ToolId 放宽为 `string`, 工具集合的真实合法值由
 *   src/data/toolRegistry.ts 中注册表运行时维护
 * - 这个变更允许新增工具时仅需:
 *     1) 在 features/<tool>/ 下新增页面
 *     2) 在 toolRegistry.ts 中 register
 *   而无需修改 AppShell / Tab / Menu 等核心文件
 *
 * 兜底:
 * - findMenuItem(id) 找不到时返回 undefined, AppShell 渲染 UnknownTool 占位
 */
export type ToolId = string;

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
	/** 搜索关键字 (用于命令面板模糊匹配, 可选) */
	keywords?: string[];
}

/**
 * 菜单分组 ID
 *
 * 分组扩展说明:
 * - general    : 概览 / 启动器
 * - data       : 数据 & 格式 (JSON/YAML/XML/CSV/Base64 等)
 * - text       : 文本工具 (大小写/Slug/Diff/Lorem/统计 等)
 * - crypto     : 加密 & 哈希 (Hash/HMAC/Bcrypt/JWT/Token 等)
 * - generator  : 生成器 (UUID/ULID/QR/Lorem/密码 等)
 * - converter  : 转换器 (进制/温度/罗马数字/日期 等)
 * - web        : Web & 网络 (URL/HTML/Mime/UA/HTTP 状态 等)
 * - network    : 网络 IT (IPv4/IPv6/MAC/Subnet/Chmod 等)
 * - math       : 数学 (求值/百分比/ETA 等)
 * - measure    : 测量 / 时间 (秒表/计时器 等)
 * - validator  : 校验 (IBAN/邮箱/电话/密码强度 等)
 * - dev        : 开发者 (Crontab/正则/Git Memo/Docker 等)
 * - system     : 系统 & 进程 (实时数据)
 */
export type MenuGroup =
	| "general"
	| "data"
	| "text"
	| "crypto"
	| "generator"
	| "converter"
	| "web"
	| "network"
	| "math"
	| "measure"
	| "validator"
	| "dev"
	| "system";

/**
 * 菜单分组定义
 */
export interface MenuGroupDef {
	id: MenuGroup;
	label: string;
	/** 排序权重, 越小越靠前 (可选, 默认按声明顺序) */
	order?: number;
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

/* ═══════════════════════════════════════════════════════════════
   工具注册项 (toolRegistry)
   ═══════════════════════════════════════════════════════════════ */

/**
 * 工具注册项 — 完整描述一个工具
 *
 * 与 MenuItem 的关系:
 * - MenuItem 仅包含侧边栏渲染所需字段, 是 ToolDef 的"展示子集"
 * - ToolDef 额外携带:
 *     - component: 工具页面组件 (用于 AppShell 路由)
 *     - meta: 文档/标签等元数据 (供命令面板与 Home 网格使用)
 *
 * 设计要点:
 * - component 使用 LazyExoticComponent 而不是 ComponentType, 强制懒加载,
 *   保证首屏体积可控 (即使注册了 80+ 工具, 未打开的不会进入主 chunk)
 */
export interface ToolDef extends MenuItem {
	/**
	 * 工具页面组件
	 *
	 * 类型放宽为 ComponentType 以兼容 React.lazy 的返回值,
	 * AppShell 内部会包在 Suspense 中渲染
	 */
	component: ComponentType;
	/** 是否在侧边栏菜单显示 (默认 true; home 等隐藏项可设为 false) */
	hidden?: boolean;
	/** 是否在 Home 工具网格显示 (默认 true) */
	showInHome?: boolean;
}
