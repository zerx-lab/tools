import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Tag,
	RefreshCw,
	Trash2,
} from "lucide-react";
import {
	ToolLayout,
	Section,
	FormRow,
	Panel,
	CodeView,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { cn } from "../../lib/cn";
import { buildMetaTags, type MetaInput } from "./lib";

/**
 * MetaTags — Open Graph / Twitter Card meta 标签生成器页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 操作按钮 (示例 / 清空 / 复制)
 * - 主体左右双栏:
 *   - 左侧表单 (多个 Input + Section 分组), 包含基础信息 / Open Graph / Twitter Card
 *   - 右侧只读 <pre>, 通过 CodeView 展示生成的多行 HTML
 * - 任意字段变更都会实时重新生成 HTML
 * - 空字段不参与输出 (由 buildMetaTags 内部处理)
 */

const SAMPLE_INPUT: MetaInput = {
	title: "ztool — 开发者效率工具集",
	description:
		"一站式 JSON / YAML / TOML / 哈希 / 编码 / 网络 等 60+ 工具的桌面集合",
	url: "https://ztool.example.com",
	image: "https://ztool.example.com/og-card.png",
	siteName: "ztool",
	type: "website",
	twitterCard: "summary_large_image",
	twitterSite: "@ztool",
	locale: "zh_CN",
	keywords: "ztool,json,yaml,toml,hash,base64",
};

/** 空表单初始值 — 全部字段空字符串, 让 isNonEmpty 自动忽略 */
const EMPTY_INPUT: MetaInput = {
	title: "",
	description: "",
	url: "",
	image: "",
	siteName: "",
	type: "",
	twitterCard: "summary",
	twitterSite: "",
	locale: "",
	keywords: "",
};

export const MetaTags = () => {
	const { t } = useTranslation();
	const [data, setData] = useState<MetaInput>(SAMPLE_INPUT);
	const [copied, setCopied] = useState(false);

	/* 表单字段更新 — 单字段 patch 风格 */
	const update = <K extends keyof MetaInput>(key: K, value: MetaInput[K]) => {
		setData((prev) => ({ ...prev, [key]: value }));
	};

	const html = useMemo(() => buildMetaTags(data), [data]);
	const stats = useMemo(() => measure(html), [html]);
	const lineCount = useMemo(
		() => (html.length === 0 ? 0 : html.split("\n").length),
		[html],
	);

	const handleCopy = async () => {
		if (!html) return;
		const ok = await copyToClipboard(html);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleSample = () => setData(SAMPLE_INPUT);
	const handleClear = () => setData(EMPTY_INPUT);

	return (
		<ToolLayout
			title={t("tools.meta-tags.name")}
			category={t("groups.web")}
			icon={<Tag size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
					>
						{t("common.clear")}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copied ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopy}
						disabled={!html}
					>
						{copied ? t("common.copied", "已复制") : t("metaTags.copyHtml", "复制 HTML")}
					</Button>
				</>
			}
		>
			<div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-2">
				{/* ─── 左侧表单 ─── */}
				<div className="scrollbar-thin flex flex-col gap-3 overflow-auto border-r border-border bg-bg-app px-4 py-4 min-h-0">
					<Section title={t("metaTags.basicInfo", "基础信息")}>
						<FormRow label={t("metaTags.labels.title")}>
							<Input
								value={data.title ?? ""}
								onChange={(e) => update("title", e.target.value)}
								placeholder={t("metaTags.placeholders.title")}
								aria-label="title"
							/>
						</FormRow>
						<FormRow label={t("metaTags.labels.description")}>
							<Input
								value={data.description ?? ""}
								onChange={(e) => update("description", e.target.value)}
								placeholder={t("metaTags.placeholders.description")}
								aria-label="description"
							/>
						</FormRow>
						<FormRow
							label={t("metaTags.keywordsLabel", "关键字 (keywords)")}
							hint={t("metaTags.keywordsHint", "逗号分隔")}
						>
							<Input
								value={data.keywords ?? ""}
								onChange={(e) => update("keywords", e.target.value)}
								placeholder="json,csv,yaml"
								aria-label="keywords"
							/>
						</FormRow>
					</Section>

					<Section title="Open Graph">
						<FormRow label={t("metaTags.labels.url")}>
							<Input
								value={data.url ?? ""}
								onChange={(e) => update("url", e.target.value)}
								placeholder={t("metaTags.placeholders.url")}
								mono
								aria-label="og:url"
							/>
						</FormRow>
						<FormRow
							label={t("metaTags.labels.image")}
							hint={t("metaTags.imageHint", "绝对地址")}
						>
							<Input
								value={data.image ?? ""}
								onChange={(e) => update("image", e.target.value)}
								placeholder={t("metaTags.placeholders.image")}
								mono
								aria-label="og:image"
							/>
						</FormRow>
						<FormRow label={t("metaTags.labels.siteName")}>
							<Input
								value={data.siteName ?? ""}
								onChange={(e) => update("siteName", e.target.value)}
								placeholder={t("metaTags.placeholders.siteName")}
								aria-label="og:site_name"
							/>
						</FormRow>
						<FormRow
							label={t("metaTags.ogTypeLabel", "类型 (og:type)")}
							hint={t("metaTags.ogTypeHint", "留空默认 website")}
						>
							<Input
								value={data.type ?? ""}
								onChange={(e) => update("type", e.target.value)}
								placeholder="website / article / video / book …"
								mono
								aria-label="og:type"
							/>
						</FormRow>
						<FormRow label={t("metaTags.ogLocaleLabel", "语言 (og:locale)")}>
							<Input
								value={data.locale ?? ""}
								onChange={(e) => update("locale", e.target.value)}
								placeholder="zh_CN / en_US"
								mono
								aria-label="og:locale"
							/>
						</FormRow>
					</Section>

					<Section title="Twitter Card">
						<FormRow label={t("metaTags.labels.twitterCard")}>
							<div
								className="inline-flex items-center gap-0 rounded-sm border border-border bg-bg-hover p-0.5 self-start"
								role="tablist"
								aria-label={t("metaTags.labels.twitterCard")}
							>
								{(
									[
										{ label: "summary", value: "summary" },
										{
											label: "summary_large_image",
											value: "summary_large_image",
										},
									] as const
								).map((opt) => {
									const active = (data.twitterCard ?? "summary") === opt.value;
									return (
										<button
											key={opt.value}
											type="button"
											role="tab"
											aria-selected={active}
											onClick={() =>
												update(
													"twitterCard",
													opt.value as MetaInput["twitterCard"],
												)
											}
											className={cn(
												"px-2.5 py-0.5 text-[11px] font-medium rounded-xs transition-colors duration-100",
												active
													? "bg-bg-raised text-fg shadow-sm"
													: "text-fg-muted hover:text-fg",
											)}
										>
											{opt.label}
										</button>
									);
								})}
							</div>
						</FormRow>
						<FormRow label={t("metaTags.twitterSiteLabel", "站点 @handle (twitter:site)")}>
							<Input
								value={data.twitterSite ?? ""}
								onChange={(e) => update("twitterSite", e.target.value)}
								placeholder="@ztool"
								mono
								aria-label="twitter:site"
							/>
						</FormRow>
					</Section>
				</div>

				{/* ─── 右侧 HTML 预览 ─── */}
				<Panel
					title="output.html"
					lang="HTML"
					rightMeta={
						<div className="flex items-center gap-1.5">
							{html ? (
								<StatusBadge state="ok">{t("metaTags.generated", "已生成")}</StatusBadge>
							) : (
								<Chip variant="default" size="sm">
									{t("common.waitingInput")}
								</Chip>
							)}
							{html && (
								<span className="font-mono text-[10.5px] text-fg-muted">
									{stats.bytes} B · {lineCount} {t("common.lines", "行")}
								</span>
							)}
						</div>
					}
				>
					<CodeView
						value={html}
						language="html"
						whitespace="pre-wrap"
						emptyText={t("metaTags.emptyText", "(填写左侧表单后实时生成)")}
					/>
				</Panel>
			</div>
		</ToolLayout>
	);
};

MetaTags.displayName = "MetaTags";
