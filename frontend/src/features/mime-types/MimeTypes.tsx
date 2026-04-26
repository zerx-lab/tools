import { useMemo, useState } from "react";
import {
	Check,
	Copy,
	FileText,
	Search,
	X,
} from "lucide-react";
import { ToolLayout, Section, StatusBadge } from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { cn } from "../../lib/cn";
import {
	MIME_DB,
	searchMime,
	type MimeEntry,
} from "./lib";

/**
 * MimeTypes — MIME 类型 ↔ 扩展名互查页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 操作按钮 (清空筛选 + 计数 chip)
 * - flush={false} 让主体可滚动
 * - 主体单栏:
 *   - 顶部搜索框: 在 ext / mime / description 上做大小写不敏感子串匹配
 *   - 大类筛选: image / video / audio / application / text / font / 其他
 *   - 结果列表: 按 mime 主类型分组的卡片, 每条点击复制 "ext → mime"
 */
type CategoryFilter =
	| "all"
	| "image"
	| "video"
	| "audio"
	| "text"
	| "application"
	| "font"
	| "other";

const CATEGORY_LABEL: Record<Exclude<CategoryFilter, "all">, string> = {
	image: "图像",
	video: "视频",
	audio: "音频",
	text: "文本",
	application: "应用 / 文档",
	font: "字体",
	other: "其他",
};

/** 把一个 MIME 主类型映射到大类 (供筛选 / 分组使用) */
const mimeCategory = (mime: string): Exclude<CategoryFilter, "all"> => {
	const lower = mime.toLowerCase();
	if (lower.startsWith("image/")) return "image";
	if (lower.startsWith("video/")) return "video";
	if (lower.startsWith("audio/")) return "audio";
	if (lower.startsWith("text/")) return "text";
	if (lower.startsWith("application/")) return "application";
	if (lower.startsWith("font/")) return "font";
	return "other";
};

/**
 * 大类对应的 Chip 颜色 (轻量视觉区分)
 */
const categoryChipVariant = (
	cat: Exclude<CategoryFilter, "all">,
): "default" | "ok" | "warn" | "accent" => {
	switch (cat) {
		case "image":
			return "ok";
		case "video":
			return "accent";
		case "audio":
			return "warn";
		default:
			return "default";
	}
};

export const MimeTypes = () => {
	const [query, setQuery] = useState("");
	const [filter, setFilter] = useState<CategoryFilter>("all");
	const [copiedExt, setCopiedExt] = useState<string | null>(null);

	/* 先按搜索过滤, 再按大类过滤 */
	const list = useMemo(() => {
		const matched = query.trim().length > 0
			? searchMime(query)
			: MIME_DB.slice();
		if (filter === "all") return matched;
		return matched.filter((e) => mimeCategory(e.mime) === filter);
	}, [query, filter]);

	/* 按大类分组, 保持各组内原顺序 */
	const grouped = useMemo(() => {
		const groups: Record<Exclude<CategoryFilter, "all">, MimeEntry[]> = {
			image: [],
			video: [],
			audio: [],
			text: [],
			application: [],
			font: [],
			other: [],
		};
		for (const e of list) {
			groups[mimeCategory(e.mime)].push(e);
		}
		return groups;
	}, [list]);

	const handleCopy = async (e: MimeEntry) => {
		const text = `${e.ext} → ${e.mime}`;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedExt(e.ext);
			window.setTimeout(() => setCopiedExt(null), 1200);
		}
	};

	const handleClearSearch = () => {
		setQuery("");
		setFilter("all");
	};

	return (
		<ToolLayout
			title="MIME 类型"
			category="Web 工具"
			icon={<FileText size={13} strokeWidth={1.5} />}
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
						清空筛选
					</Button>
					<Chip variant="default" size="sm">
						{list.length} / {MIME_DB.length}
					</Chip>
				</>
			}
		>
			<div className="flex flex-col gap-3 px-4 py-4">
				{/* ─── 搜索 + 大类筛选 ─── */}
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
								placeholder="搜索扩展名 / MIME / 描述 (例如 png / image / 视频)…"
								className="pl-7"
								aria-label="搜索 MIME 类型"
							/>
						</div>

						<div
							className="inline-flex flex-wrap items-center gap-0 rounded-sm border border-border bg-bg-hover p-0.5 self-start"
							role="tablist"
						>
							{(
								[
									"all",
									"image",
									"video",
									"audio",
									"text",
									"application",
									"font",
									"other",
								] as const
							).map((cat) => {
								const active = cat === filter;
								const label =
									cat === "all" ? "全部" : CATEGORY_LABEL[cat];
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
							无匹配结果
						</div>
					</Section>
				) : (
					(
						[
							"image",
							"video",
							"audio",
							"text",
							"application",
							"font",
							"other",
						] as const
					).map((cat) => {
						const items = grouped[cat];
						if (items.length === 0) return null;
						return (
							<Section
								key={cat}
								title={`${CATEGORY_LABEL[cat]} (${items.length})`}
							>
								<div className="flex flex-col gap-px bg-border rounded-sm overflow-hidden border border-border">
									{items.map((entry) => {
										const copied = copiedExt === entry.ext;
										return (
											<button
												key={`${entry.ext}-${entry.mime}`}
												type="button"
												onClick={() => handleCopy(entry)}
												className={cn(
													"flex items-start gap-3 px-3 py-2 text-left bg-bg-raised hover:bg-bg-hover transition-colors",
													"min-w-0",
												)}
												title={`复制 .${entry.ext} → ${entry.mime}`}
											>
												<Chip
													variant={categoryChipVariant(cat)}
													size="sm"
													className="font-mono shrink-0"
												>
													.{entry.ext}
												</Chip>
												<div className="flex-1 min-w-0 flex flex-col gap-0.5">
													<span className="font-mono text-[12px] text-fg break-all">
														{entry.mime}
													</span>
													{entry.description && (
														<span className="text-[11.5px] text-fg-muted">
															{entry.description}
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
						共 {MIME_DB.length} 条 · 当前显示 {list.length} 条
					</span>
					<StatusBadge state="ok">点击任意条目复制</StatusBadge>
				</div>
			</div>
		</ToolLayout>
	);
};

MimeTypes.displayName = "MimeTypes";
