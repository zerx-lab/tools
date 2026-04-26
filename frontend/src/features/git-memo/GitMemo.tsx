import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Terminal,
	Search,
	X,
} from "lucide-react";
import { ToolLayout, Section, StatusBadge } from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { cn } from "../../lib/cn";
import {
	GIT_COMMANDS,
	searchGitCommands,
	type GitCommand,
} from "./lib";

/**
 * GitMemo — Git 命令速查页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 操作按钮 (清空筛选 + 计数 chip)
 * - flush={false} 让主体可滚动
 * - 主体单栏:
 *   - 顶部搜索框: 在 cmd / desc / category / example 上做大小写不敏感子串匹配
 *   - 大类筛选: 9 个中文分类按钮
 *   - 结果列表: 按分类分组的卡片, 每条点击复制 cmd
 * - 显示 example 时使用稍弱的视觉权重, 不抢主命令的视线
 */

/** 全部分类名 (与 lib.ts 中 GIT_COMMANDS 的 category 一一对应) */
const ALL_CATEGORIES = [
	"基础",
	"分支",
	"远程",
	"撤销",
	"标签",
	"暂存",
	"日志",
	"高级",
	"配置",
] as const;

type CategoryFilter = "all" | (typeof ALL_CATEGORIES)[number];

/**
 * 分类对应的 Chip 颜色 (轻量视觉区分, 不强求语义对应)
 */
const categoryChipVariant = (
	cat: string,
): "default" | "ok" | "warn" | "err" | "accent" => {
	switch (cat) {
		case "基础":
			return "default";
		case "分支":
			return "accent";
		case "远程":
			return "ok";
		case "撤销":
			return "err";
		case "标签":
			return "default";
		case "暂存":
			return "warn";
		case "日志":
			return "default";
		case "高级":
			return "accent";
		case "配置":
			return "default";
		default:
			return "default";
	}
};

export const GitMemo = () => {
	const { t } = useTranslation();

	/** 分类名 → i18n key 映射 (仅用于显示, 不改变过滤逻辑) */
	const getCatLabel = (cat: string): string => {
		const map: Record<string, string> = {
			基础: t('gitMemo.categories.init'),
			分支: t('gitMemo.categories.branch'),
			远程: t('gitMemo.categories.remote'),
			撤销: t('gitMemo.categories.undo'),
			标签: t('gitMemo.categories.commit', '标签'),
			暂存: t('gitMemo.categories.stash'),
			日志: t('gitMemo.categories.log'),
			高级: t('gitMemo.categories.staging', '高级'),
			配置: t('gitMemo.categories.staging', '配置'),
		};
		return map[cat] ?? cat;
	};

	const [query, setQuery] = useState("");
	const [filter, setFilter] = useState<CategoryFilter>("all");
	const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

	/* 先按搜索过滤, 再按分类过滤 */
	const list = useMemo(() => {
		const matched = query.trim().length > 0
			? searchGitCommands(query)
			: GIT_COMMANDS.slice();
		if (filter === "all") return matched;
		return matched.filter((g) => g.category === filter);
	}, [query, filter]);

	/* 按分类分组, 保持各组内原顺序 */
	const grouped = useMemo(() => {
		const groups: Record<string, GitCommand[]> = {};
		for (const cat of ALL_CATEGORIES) groups[cat] = [];
		for (const g of list) {
			if (groups[g.category]) {
				groups[g.category].push(g);
			} else {
				// 兜底: 数据中出现未预期的 category 时, 临时建组
				groups[g.category] = [g];
			}
		}
		return groups;
	}, [list]);

	const handleCopy = async (g: GitCommand) => {
		const ok = await copyToClipboard(g.cmd);
		if (ok) {
			setCopiedCmd(g.cmd);
			window.setTimeout(() => setCopiedCmd(null), 1200);
		}
	};

	const handleClearSearch = () => {
		setQuery("");
		setFilter("all");
	};

	return (
		<ToolLayout
			title={t('tools.git-memo.name')}
			category={t('groups.dev')}
			icon={<Terminal size={13} strokeWidth={1.5} />}
			flush={false}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<X size={11} strokeWidth={1.5} />}
						onClick={handleClearSearch}
						disabled={query.length === 0 && filter === "all"}
					>
						{t('common.clear', '清空筛选')}
					</Button>
					<Chip variant="default" size="sm">
						{list.length} / {GIT_COMMANDS.length}
					</Chip>
				</>
			}
		>
			<div className="flex flex-col gap-3 px-4 py-4">
				{/* ─── 搜索 + 分类筛选 ─── */}
				<Section>
					<div className="flex flex-col gap-2">
						<div className="relative">
							<Search
								size={13}
								strokeWidth={1.5}
								className="absolute left-2 top-1/2 -translate-y-1/2 text-fg-muted pointer-events-none"
							/>
							<Input
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								placeholder={t('gitMemo.searchPlaceholder')}
									className="pl-7"
									aria-label={t('gitMemo.searchPlaceholder')}
							/>
						</div>

						{/* 分类筛选 */}
						<div
							className="inline-flex flex-wrap items-center gap-0 rounded-sm border border-border bg-bg-hover p-0.5 self-start"
							role="tablist"
						>
							{(["all", ...ALL_CATEGORIES] as const).map((cat) => {
								const active = cat === filter;
								const label = cat === "all" ? t('gitMemo.categories.all') : getCatLabel(cat);
								return (
									<button
										key={cat}
										type="button"
										role="tab"
										aria-selected={active}
										onClick={() => setFilter(cat)}
										className={cn(
											"px-2.5 py-0.5 text-[11px] font-medium rounded-xs transition-colors duration-100",
											active
												? "bg-bg-raised text-fg shadow-sm"
												: "text-fg-muted hover:text-fg",
										)}
									>
										{label}
									</button>
								);
							})}
						</div>
					</div>
				</Section>

				{/* ─── 结果列表 ─── */}
				{list.length === 0 ? (
					<Section>
						<div className="text-fg-faint text-[12px] py-6 text-center">
							{t('common.noData', '无匹配命令')}
						</div>
					</Section>
				) : (
					ALL_CATEGORIES.map((cat) => {
						const items = grouped[cat] ?? [];
						if (items.length === 0) return null;
						return (
							<Section key={cat} title={`${getCatLabel(cat)} (${items.length})`}>
								<div className="flex flex-col gap-px bg-border rounded-sm overflow-hidden border border-border">
									{items.map((g) => {
										const copied = copiedCmd === g.cmd;
										return (
											<button
												key={g.cmd}
												type="button"
												onClick={() => handleCopy(g)}
												className={cn(
													"flex items-start gap-3 px-3 py-2 text-left bg-bg-raised hover:bg-bg-hover transition-colors",
													"min-w-0",
												)}
												title={t('gitMemo.copyCommand')}
											>
												<Chip
													variant={categoryChipVariant(g.category)}
													size="sm"
													className="shrink-0"
												>
													{getCatLabel(g.category)}
												</Chip>
												<div className="flex-1 min-w-0 flex flex-col gap-0.5">
													<span className="font-mono text-[12.5px] font-medium text-fg break-all">
														{g.cmd}
													</span>
													<span className="text-[11.5px] text-fg-muted">
														{g.desc}
													</span>
													{g.example && (
														<span className="font-mono text-[11px] text-fg-faint break-all">
															{g.example}
														</span>
													)}
												</div>
												{copied ? (
													<Check
														size={12}
														strokeWidth={2}
														className="text-ok shrink-0 mt-0.5"
													/>
												) : (
													<Copy
														size={11}
														strokeWidth={1.5}
														className="text-fg-faint shrink-0 mt-0.5"
													/>
												)}
											</button>
										);
									})}
								</div>
							</Section>
						);
					})
				)}

				{/* 底部状态条 */}
				<div className="flex items-center justify-between text-[11px] text-fg-faint pt-1">
					<span>
						共 {GIT_COMMANDS.length} 条命令 · 当前显示 {list.length} 条
						</span>
						<StatusBadge state="ok">{t('gitMemo.copyCommand')}</StatusBadge>
				</div>
			</div>
		</ToolLayout>
	);
};

GitMemo.displayName = "GitMemo";
