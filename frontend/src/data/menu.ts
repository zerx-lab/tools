import { FileJson, Cpu, Network, Home } from "lucide-react";
import type { MenuGroupDef, MenuItem } from "../types";

/**
 * 菜单分组定义
 *
 * 设计原则:
 * - 分组数量保持精简, 当前仅 general / data / system 三组
 * - general 组用于放置 Home 等无需归类的入口
 */
export const MENU_GROUPS: MenuGroupDef[] = [
	{ id: "general", label: "概览" },
	{ id: "data", label: "数据 & 格式" },
	{ id: "system", label: "系统 & 进程" },
];

/**
 * 侧边栏菜单 mock 数据
 *
 * 当前仅 mock 3 个工具 (按需求要求保持精简):
 * - JSON Formatter: 数据格式化
 * - Process Explorer: 进程查看
 * - Port Viewer: 端口查看
 *
 * Home 是一个特殊入口, 不计入 "工具" 数量, 用于落地页 / 启动器
 */
export const MENU_ITEMS: MenuItem[] = [
	{
		id: "home",
		name: "首页",
		desc: "工具启动器与最近使用",
		icon: Home,
		group: "general",
	},
	{
		id: "json",
		name: "JSON 格式化",
		desc: "格式化 · 校验 · 压缩 · 树状视图",
		icon: FileJson,
		group: "data",
	},
	{
		id: "process",
		name: "进程查看器",
		desc: "CPU · 内存 · 进程树",
		icon: Cpu,
		group: "system",
		live: true,
	},
	{
		id: "ports",
		name: "端口查看器",
		desc: "监听端口 · 已建立连接 · PID",
		icon: Network,
		group: "system",
		live: true,
	},
];

/**
 * 通过 id 查找菜单项
 */
export const findMenuItem = (id: string): MenuItem | undefined => {
	return MENU_ITEMS.find((item) => item.id === id);
};

/**
 * 按分组聚合的菜单
 *
 * @returns Map<分组 id, MenuItem[]>
 */
export const getMenuByGroup = (): Array<{
	group: MenuGroupDef;
	items: MenuItem[];
}> => {
	return MENU_GROUPS.map((group) => ({
		group,
		items: MENU_ITEMS.filter((item) => item.group === group.id),
	})).filter((g) => g.items.length > 0);
};
