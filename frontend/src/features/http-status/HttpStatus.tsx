import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Globe,
	Search,
	X,
} from "lucide-react";
import { ToolLayout, Section, StatusBadge } from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { cn } from "../../lib/cn";
import {
	HTTP_STATUSES,
	searchStatuses,
	type StatusInfo,
} from "./lib";

/**
 * HttpStatus — HTTP 状态码速查页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 操作按钮 (清空搜索)
 * - flush={false} 让主体可滚动
 * - 主体单栏:
 *   - 顶部搜索框 (大小写不敏感, 支持数字 / 英文 phrase / 中文 description / category)
 *   - 下方按 category 分组的卡片列表, 每条状态码可点击复制
 *   - 不分组时显示总计 chip
 */
type CategoryFilter = "all" | "1xx" | "2xx" | "3xx" | "4xx" | "5xx";

/**
 * 根据状态码大类映射到 Chip 颜色
 */
const categoryChipVariant = (
	cat: StatusInfo["category"],
): "default" | "ok" | "warn" | "err" => {
	switch (cat) {
		case "2xx":
			return "ok";
		case "3xx":
			return "default";
		case "4xx":
			return "warn";
		case "5xx":
			return "err";
		default:
			return "default";
	}
};

export const HttpStatus = () => {
	const { t } = useTranslation();
	const [query, setQuery] = useState("");
	const [filter, setFilter] = useState<CategoryFilter>("all");
	const [copiedCode, setCopiedCode] = useState<number | null>(null);

	/* 本地化分类标签 */
	const CATEGORY_LABEL: Record<Exclude<CategoryFilter, "all">, string> = {
		"1xx": t("httpStatus.categories.1xx"),
		"2xx": t("httpStatus.categories.2xx"),
		"3xx": t("httpStatus.categories.3xx"),
		"4xx": t("httpStatus.categories.4xx"),
		"5xx": t("httpStatus.categories.5xx"),
	};

	/* 先按搜索过滤, 再按大类过滤 */
	const list = useMemo(() => {
		const matched = query.trim().length > 0
			? searchStatuses(query)
			: HTTP_STATUSES.slice();
		if (filter === "all") return matched;
		return matched.filter((s) => s.category === filter);
	}, [query, filter]);

	/* 按大类分组 (保持各组内原顺序) */
	const grouped = useMemo(() => {
		const groups: Record<string, StatusInfo[]> = {
			"1xx": [],
			"2xx": [],
			"3xx": [],
			"4xx": [],
			"5xx": [],
		};
		for (const s of list) {
			groups[s.category].push(s);
		}
		return groups;
	}, [list]);

	const handleCopy = async (s: StatusInfo) => {
		const text = `${s.code} ${s.phrase} — ${s.description}`;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedCode(s.code);
			window.setTimeout(() => setCopiedCode(null), 1200);
		}
	};

	const handleClearSearch = () => {
		setQuery("");
		setFilter("all");
	};

	return (
		<ToolLayout
			title={t("tools.http-status.name")}
			category={t("groups.web")}
			icon={<Globe size={13} strokeWidth={1.5} />}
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
						{t("httpStatus.clearFilter", "清空筛选")}
					</Button>
					<Chip variant="default" size="sm">
						{list.length} / {HTTP_STATUSES.length}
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
								placeholder={t("httpStatus.searchPlaceholder")}
								className="pl-7"
								aria-label={t("httpStatus.searchPlaceholder")}
							/>
						</div>

						{/* 大类筛选 */}
						<div
							className="inline-flex flex-wrap items-center gap-0 rounded-sm border border-border bg-bg-hover p-0.5 self-start"
							role="tablist"
						>
							{(["all", "1xx", "2xx", "3xx", "4xx", "5xx"] as const).map(
								(cat) => {
									const active = cat === filter;
									const label =
										cat === "all"
											? t("httpStatus.filterAll", "全部")
											: `${cat} ${CATEGORY_LABEL[cat]}`;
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
								},
							)}
						</div>
					</div>
				</Section>

				{/* ─── 结果列表 ─── */}
				{list.length === 0 ? (
					<Section>
						<div className="text-fg-faint text-[12px] py-6 text-center">
							{t("common.noMatch", "无匹配结果")}
						</div>
					</Section>
				) : (
					(["1xx", "2xx", "3xx", "4xx", "5xx"] as const).map((cat) => {
						const items = grouped[cat];
						if (items.length === 0) return null;
						return (
							<Section
								key={cat}
								title={`${cat} · ${CATEGORY_LABEL[cat]} (${items.length})`}
							>
								<div className="flex flex-col gap-px bg-border rounded-sm overflow-hidden border border-border">
									{items.map((s) => {
										const copied = copiedCode === s.code;
										return (
											<button
												key={s.code}
												type="button"
												onClick={() => handleCopy(s)}
												className={cn(
													"flex items-start gap-3 px-3 py-2 text-left bg-bg-raised hover:bg-bg-hover transition-colors",
													"min-w-0",
												)}
												title={`${t("common.copy")} ${s.code} ${s.phrase}`}
											>
												<Chip
													variant={categoryChipVariant(s.category)}
													size="sm"
													className="font-mono shrink-0"
												>
													{s.code}
												</Chip>
												<div className="flex-1 min-w-0 flex flex-col gap-0.5">
													<span className="font-mono text-[12px] font-medium text-fg">
														{s.phrase}
													</span>
													<span className="text-[11.5px] text-fg-muted">
														{s.description}
													</span>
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
						{t("httpStatus.totalCount", { total: HTTP_STATUSES.length, shown: list.length, defaultValue: `共 ${HTTP_STATUSES.length} 条状态码 · 当前显示 ${list.length} 条` })}
					</span>
					<StatusBadge state="ok">{t("httpStatus.clickToCopy", "点击任意条目复制")}</StatusBadge>
				</div>
			</div>
		</ToolLayout>
	);
};

HttpStatus.displayName = "HttpStatus";
