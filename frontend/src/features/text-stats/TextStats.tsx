import { useMemo, useState } from "react";
import { Sigma, Trash2, RotateCcw } from "lucide-react";
import {
	ToolLayout,
	Panel,
	CodeArea,
	StatusBadge,
	Section,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { analyzeText, type TextStatsResult } from "./lib";

/**
 * TextStats — 文本统计页面
 *
 * 设计要点:
 * - 顶部 toolbar: 重置示例 / 清空
 * - 上半部: 大输入框 (CodeArea, 占主要纵向空间)
 * - 下半部: 8 个指标卡 (Section 包装) — 字符 / 非空字符 / 单词 / 行 /
 *           段落 / 句子 / 字节 / 阅读时间
 * - 任意输入变化都立即重算 (analyzeText 是 O(n) 一次扫描, 1MB 也不卡)
 */

/** 默认示例 — 同时含中英 / 段落 / 句子 / emoji, 让所有指标都"看得出值" */
const SAMPLE_INPUT = `The quick brown fox jumps over the lazy dog.
This is the second line of the sample.

这是第二段。包含中英文混排, 以及标点!

最后一段, 用来测试段落分隔与句子识别. Hello, World! 👋`;

export const TextStats = () => {
	const [input, setInput] = useState<string>(SAMPLE_INPUT);

	/* 实时分析 — 输入变化时重算 */
	const stats = useMemo(() => analyzeText(input), [input]);

	const handleClear = () => setInput("");
	const handleSample = () => setInput(SAMPLE_INPUT);

	return (
		<ToolLayout
			title="文本统计"
			category="文本"
			icon={<Sigma size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RotateCcw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title="加载示例文本"
					>
						示例
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title="清空输入"
					>
						清空
					</Button>
				</>
			}
		>
			<div className="flex flex-1 min-h-0 min-w-0 flex-col">
				{/* ═══ 上: 输入框 ═══ */}
				<div className="flex min-h-0 flex-1">
					<Panel
						title="input.txt"
						lang="text"
						className="flex-1"
						rightMeta={
							input ? (
								<StatusBadge state="ok">已分析</StatusBadge>
							) : (
								<StatusBadge state="idle">等待输入</StatusBadge>
							)
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							placeholder="在此输入需要统计的文本 (支持多行 / 多段落)…"
							aria-label="待统计文本"
						/>
					</Panel>
				</div>

				{/* ═══ 下: 指标网格 ═══ */}
				<div
					className={cn(
						"border-t border-border bg-bg-surface",
						"px-3 py-3",
					)}
				>
					<MetricsGrid stats={stats} />
				</div>
			</div>
		</ToolLayout>
	);
};

TextStats.displayName = "TextStats";

/* ═══════════════════════════════════════════════════════════════
   MetricsGrid — 指标网格
   ═══════════════════════════════════════════════════════════════ */

interface MetricsGridProps {
	stats: TextStatsResult;
}

/**
 * 8 个指标的展示网格
 *
 * 每个指标用一个 Section 包装, 使用大字号数字 + 小字号说明,
 * 在桌面端 4 列 / 在窄屏 2 列自适应
 */
const MetricsGrid = ({ stats }: MetricsGridProps) => {
	const items: Array<{
		label: string;
		value: number | string;
		hint: string;
	}> = [
		{ label: "字符", value: stats.characters, hint: "含空白" },
		{
			label: "非空字符",
			value: stats.charactersNoWhite,
			hint: "排除空白",
		},
		{ label: "单词", value: stats.words, hint: "按空白切分" },
		{ label: "行", value: stats.lines, hint: "\\n + 1" },
		{ label: "段落", value: stats.paragraphs, hint: "双换行分隔" },
		{ label: "句子", value: stats.sentences, hint: ".!? 终结" },
		{ label: "字节", value: stats.bytes, hint: "UTF-8" },
		{
			label: "阅读时间",
			value:
				stats.readingTimeMin > 0
					? `${stats.readingTimeMin} 分`
					: "—",
			hint: "200 词/分",
		},
	];

	return (
		<div className="grid grid-cols-2 gap-2 md:grid-cols-4">
			{items.map((item) => (
				<MetricCard
					key={item.label}
					label={item.label}
					value={item.value}
					hint={item.hint}
				/>
			))}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   MetricCard — 单个指标卡
   ═══════════════════════════════════════════════════════════════ */

interface MetricCardProps {
	label: string;
	value: number | string;
	hint?: string;
}

const MetricCard = ({ label, value, hint }: MetricCardProps) => {
	return (
		<Section className="!gap-1 !px-3 !py-2.5">
			<div className="flex items-baseline justify-between">
				<span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-fg-muted">
					{label}
				</span>
				{hint && (
					<span className="font-mono text-[10px] text-fg-faint">
						{hint}
					</span>
				)}
			</div>
			<div className="font-mono text-[20px] font-medium tracking-crisp text-fg leading-[1.1]">
				{value}
			</div>
		</Section>
	);
};

MetricCard.displayName = "MetricCard";
