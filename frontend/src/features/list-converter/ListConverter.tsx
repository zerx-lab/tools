import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	ListOrdered,
	RefreshCw,
	Trash2,
} from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	CodeView,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip } from "../../components/ui";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { transformList, type ListOpts } from "./lib";

/**
 * ListConverter — 列表转换 (去重 / 排序 / 拼接 / 反转) 页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / 列表转换) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea) / 右输出 (CodeView)
 *   - 中间不再做"中间栏", 而是把开关收纳到 ToolLayout 的工具栏 + 一个"分隔符"行
 *   - 这样左右两栏各占一半, 输入与输出对照清晰
 * - 开关按需求顺序作用: trim → removeEmpty → 大小写 → unique → sort → reverse
 * - 大小写开关互斥 (lowercase / uppercase 不同时 true)
 * - 提供"分隔符"开关: 输出可用换行 / 逗号 / 自定义字符串拼接
 */

const SAMPLE_INPUT = [
	"  Apple",
	"banana",
	"  apple",
	"",
	"Cherry",
	"banana",
	"durian",
	"  ",
	"Banana",
	"apple",
].join("\n");

/** 分隔符预设 */
const JOINER_PRESET_KEYS: ReadonlyArray<{
	key: string;
	value: string;
}> = [
	{ key: "lf", value: "\n" },
	{ key: "comma", value: ", " },
	{ key: "semi", value: "; " },
	{ key: "pipe", value: " | " },
	{ key: "tab", value: "\t" },
	{ key: "space", value: " " },
];

export const ListConverter = () => {
	const { t } = useTranslation();

	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [opts, setOpts] = useState<Required<Omit<ListOpts, "sort">> & { sort: NonNullable<ListOpts["sort"]> }>({
		trim: true,
		removeEmpty: true,
		unique: true,
		sort: "asc",
		reverse: false,
		lowercase: false,
		uppercase: false,
	});
	const [joinerKey, setJoinerKey] = useState<string>("lf");
	const [customJoiner, setCustomJoiner] = useState<string>("");
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	/** 分隔符预设含本地化标签 */
	const JOINER_PRESETS = useMemo(() => [
		{ key: "lf",    label: t("listConverter.joinerLf",    "换行 \\n"),    value: "\n" },
		{ key: "comma", label: t("listConverter.joinerComma", "逗号 ,"),       value: ", " },
		{ key: "semi",  label: t("listConverter.joinerSemi",  "分号 ;"),       value: "; " },
		{ key: "pipe",  label: t("listConverter.joinerPipe",  "竖线 |"),       value: " | " },
		{ key: "tab",   label: t("listConverter.joinerTab",   "制表符 \\t"),   value: "\t" },
		{ key: "space", label: t("listConverter.joinerSpace", "空格"),          value: " " },
	], [t]);

	/** 实际生效的分隔符: custom 非空时优先, 否则取预设 */
	const effectiveJoiner = useMemo(() => {
		if (customJoiner.length > 0) return customJoiner;
		const p = JOINER_PRESET_KEYS.find((x) => x.key === joinerKey);
		return p ? p.value : "\n";
	}, [joinerKey, customJoiner]);

	/** transformList 不抛错; 这里仅做包装 */
	const items = useMemo(() => transformList(input, opts), [input, opts]);

	/** 输出字符串 */
	const output = useMemo(
		() => items.join(effectiveJoiner),
		[items, effectiveJoiner],
	);

	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(output), [output]);

	/* ─── 工具栏动作 ─── */

	const handleSample = () => {
		setInput(SAMPLE_INPUT);
		setOpts({
			trim: true,
			removeEmpty: true,
			unique: true,
			sort: "asc",
			reverse: false,
			lowercase: false,
			uppercase: false,
		});
		setJoinerKey("lf");
		setCustomJoiner("");
	};

	const handleClear = () => setInput("");

	const handleCopy = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	/** 切换布尔选项 */
	const toggle = (key: "trim" | "removeEmpty" | "unique" | "reverse") => {
		setOpts((prev) => ({ ...prev, [key]: !prev[key] }));
	};

	/** 切换大小写 (互斥三态: none / lowercase / uppercase) */
	const setCase = (mode: "none" | "lower" | "upper") => {
		setOpts((prev) => ({
			...prev,
			lowercase: mode === "lower",
			uppercase: mode === "upper",
		}));
	};

	/** 切换排序模式 */
	const setSortMode = (mode: NonNullable<ListOpts["sort"]>) => {
		setOpts((prev) => ({ ...prev, sort: mode }));
	};

	/** 当前大小写模式 */
	const caseMode: "none" | "lower" | "upper" = opts.lowercase
		? "lower"
		: opts.uppercase
			? "upper"
			: "none";

	return (
		<ToolLayout
			title={t("tools.list-converter.name")}
			category={t("groups.converter")}
			icon={<ListOrdered size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("listConverter.sampleTitle", "加载示例输入与默认开关")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("listConverter.clearTitle", "清空输入")}
					>
						{t("common.clear")}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copiedKey === "out" ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={() => handleCopy("out", output)}
						disabled={items.length === 0}
					>
						{copiedKey === "out"
							? t("common.copied")
							: t("listConverter.copyResult", "复制结果")}
					</Button>
				</>
			}
			footer={
				<span>
					{t(
						"listConverter.footer",
						"处理顺序: trim → removeEmpty → 大小写 → unique → sort → reverse · 分隔符可自定义",
					)}
				</span>
			}
		>
			<div className="flex flex-1 min-h-0 min-w-0 flex-col">
				{/* 开关栏 (横贯整宽) */}
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border bg-bg-surface px-3 py-2 text-[11px]">
					<SwitchChip
						label={t("listConverter.options.trim")}
						active={opts.trim}
						onClick={() => toggle("trim")}
					/>
					<SwitchChip
						label={t("listConverter.options.filter")}
						active={opts.removeEmpty}
						onClick={() => toggle("removeEmpty")}
					/>
					<SwitchChip
						label={t("listConverter.options.unique")}
						active={opts.unique}
						onClick={() => toggle("unique")}
					/>
					<SwitchChip
						label={t("listConverter.options.reverse")}
						active={opts.reverse}
						onClick={() => toggle("reverse")}
					/>

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					{/* 大小写 */}
					<span className="text-fg-muted">
						{t("listConverter.caseLabel", "大小写")}:
					</span>
					<SegmentedControl
						value={caseMode}
						items={[
							{ key: "none",  label: t("listConverter.caseNone",  "原样") },
							{ key: "lower", label: t("listConverter.caseLower", "小写") },
							{ key: "upper", label: t("listConverter.caseUpper", "大写") },
						]}
						onChange={(k) => setCase(k as "none" | "lower" | "upper")}
					/>

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					{/* 排序 */}
					<span className="text-fg-muted">{t("listConverter.options.sort")}:</span>
					<SegmentedControl
						value={opts.sort}
						items={[
							{ key: "none",    label: t("listConverter.sortNone",    "无") },
							{ key: "asc",     label: t("listConverter.sortAsc",     "升序") },
							{ key: "desc",    label: t("listConverter.sortDesc",    "降序") },
							{ key: "natural", label: t("listConverter.sortNatural", "自然") },
						]}
						onChange={(k) =>
							setSortMode(k as NonNullable<ListOpts["sort"]>)
						}
					/>

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					{/* 分隔符 */}
					<span className="text-fg-muted">{t("listConverter.options.joinWith")}:</span>
					<select
						value={joinerKey}
						onChange={(e) => {
							setJoinerKey(e.target.value);
							setCustomJoiner("");
						}}
						className="h-[22px] px-1.5 rounded-sm border border-border-strong bg-bg-raised text-fg text-[11px] font-mono outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-line focus-visible:outline-offset-1"
						aria-label={t("listConverter.joinerAriaLabel", "分隔符预设")}
					>
						{JOINER_PRESETS.map((p) => (
							<option key={p.key} value={p.key}>
								{p.label}
							</option>
						))}
					</select>
					<input
						type="text"
						value={customJoiner}
						onChange={(e) => setCustomJoiner(e.target.value)}
						placeholder={t("listConverter.customJoinerPlaceholder", "或自定义…")}
						aria-label={t("listConverter.customJoinerAriaLabel", "自定义分隔符")}
						className="h-[22px] w-28 px-1.5 rounded-sm border border-border-strong bg-bg-raised text-fg text-[11px] font-mono outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-line focus-visible:outline-offset-1 placeholder:text-fg-faint"
					/>
				</div>

				{/* 左右双栏 */}
				<IOSplit
					left={
						<Panel
							title="input.list"
							lang="LINES"
							className="border-r border-border"
							rightMeta={
								<span className="font-mono text-[10.5px] text-fg-muted">
									{inputStats.lines} {t("common.lines")} · {inputStats.bytes} B
								</span>
							}
						>
							<CodeArea
								value={input}
								onChange={setInput}
								placeholder={t("listConverter.inputPlaceholder")}
								aria-label={t("listConverter.inputAriaLabel", "列表输入")}
							/>
						</Panel>
					}
					right={
						<Panel
							title="output.list"
							lang={`${items.length} ITEMS`}
							rightMeta={
								<div className="flex items-center gap-1.5">
									{items.length > 0 ? (
										<StatusBadge state="ok">
											{t("listConverter.itemsCount", {
												count: items.length,
												defaultValue: `${items.length} 项`,
											})}
										</StatusBadge>
									) : (
										<Chip variant="default" size="sm">
											{t("common.empty")}
										</Chip>
									)}
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B
									</span>
								</div>
							}
						>
							{items.length > 0 ? (
								<CodeView value={output} whitespace="pre-wrap" />
							) : (
								<CodeView
									value=""
									emptyText={t(
										"listConverter.emptyOutput",
										"（无输出 — 请检查输入与开关）",
									)}
								/>
							)}
						</Panel>
					}
				/>
			</div>
		</ToolLayout>
	);
};

ListConverter.displayName = "ListConverter";

/* ═══════════════════════════════════════════════════════════════
   开关 chip — 切换布尔选项
   ═══════════════════════════════════════════════════════════════ */

interface SwitchChipProps {
	label: string;
	active: boolean;
	onClick: () => void;
}

const SwitchChip = ({ label, active, onClick }: SwitchChipProps) => {
	return (
		<button
			type="button"
			onClick={onClick}
			className={
				active
					? "inline-flex items-center gap-1 h-[22px] px-2 rounded-sm border border-accent bg-accent-soft text-accent text-[11px] font-medium select-none transition-colors duration-100"
					: "inline-flex items-center gap-1 h-[22px] px-2 rounded-sm border border-border-strong bg-bg-raised text-fg-muted hover:text-fg hover:bg-bg-hover text-[11px] select-none transition-colors duration-100"
			}
			aria-pressed={active}
		>
			{active && <Check size={10} strokeWidth={2} />}
			<span>{label}</span>
		</button>
	);
};

/* ═══════════════════════════════════════════════════════════════
   分段控件 — 互斥单选
   ═══════════════════════════════════════════════════════════════ */

interface SegmentedItem {
	key: string;
	label: string;
}

interface SegmentedControlProps {
	value: string;
	items: ReadonlyArray<SegmentedItem>;
	onChange: (key: string) => void;
}

const SegmentedControl = ({
	value,
	items,
	onChange,
}: SegmentedControlProps) => {
	return (
		<div
			role="radiogroup"
			className="inline-flex items-center rounded-sm border border-border-strong bg-bg-raised overflow-hidden"
		>
			{items.map((it, idx) => {
				const active = it.key === value;
				return (
					<button
						key={it.key}
						type="button"
						role="radio"
						aria-checked={active}
						onClick={() => onChange(it.key)}
						className={
							(active
								? "bg-accent-soft text-accent "
								: "text-fg-muted hover:text-fg hover:bg-bg-hover ") +
							"h-[22px] px-2 text-[11px] font-medium transition-colors duration-100 " +
							(idx > 0 ? "border-l border-border-strong " : "")
						}
					>
						{it.label}
					</button>
				);
			})}
		</div>
	);
};
