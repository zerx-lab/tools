/**
 * menu.ts — 兼容性转发层
 *
 * 历史背景:
 * - 早期版本中, 侧边栏 / Home / Tab 等组件直接从本文件 import:
 *     - MENU_GROUPS / MENU_ITEMS  (静态数据)
 *     - findMenuItem(id)          (按 id 查菜单)
 *     - getMenuByGroup()          (按分组聚合)
 *
 * - 现在工具元数据已迁移到 src/data/toolRegistry.ts,
 *   由注册表统一管理 (含懒加载组件 + 隐藏标记 + 关键字).
 *
 * 设计取舍:
 * - 不强求一次性把所有 import 改到 toolRegistry, 通过本文件做透明转发,
 *   老组件继续 import "../data/menu" 即可正常工作
 * - 同时再导出 toolRegistry 中的新接口 (getAllTools / getHomeTools 等),
 *   方便已经迁移的组件就近 import
 *
 * 新代码请优先 import 自 "../data/toolRegistry":
 *   - getVisibleTools() : 侧边栏使用
 *   - getHomeTools()    : Home 网格使用
 *   - findToolComponent : AppShell 路由使用
 *   - searchTools()     : 命令面板使用
 */

export {
	MENU_GROUPS,
	MENU_ITEMS,
	findMenuItem,
	getMenuByGroup,
	/* 新接口同样再导出, 方便迁移期间共存 */
	getAllTools,
	getVisibleTools,
	getHomeTools,
	findTool,
	findToolComponent,
	searchTools,
} from "./toolRegistry";

export type {
	MenuItem,
	MenuGroup,
	MenuGroupDef,
	ToolDef,
} from "../types";
