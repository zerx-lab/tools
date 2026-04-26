import { useMemo, useState } from "react";
import { Copy, Tag, Check, Trash2 } from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	CodeView,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { batchNumeronym, toNumeronym } from "./lib";

/**
 * Numeronym — 缩略词生成页面
 *
 * 设计要点:
 * - 顶部 toolbar: 示例 / 清空 / 复制
 * - 左侧 IOSplit: 输入区 (CodeArea, 多行文本)
 * - 右侧: 缩写结果 (CodeView) + 模式切换 (整段批量 vs 单词)
 *   - 批量: 按空白拆词, 每个词分别缩写, 保留原空白结构
 *   - 单词: 把整段当作单一词处理 (适合长复合词)
 * - 任意输入 / 模式变化都立即重算
 */

/** 默认示例 — 同时含 i18n / k8s / a11y 经典案例 */
const SAMPLE_INPUT =
	"internationalization and localization make accessibility easier";

/** 缩写模式 */
type Mode = "batch" | "single";

/** 模式选项 */
const MODE_OPTIONS: Array<{ label: string; value: Mode; hint: string }> = [
	{ label: "整段批量", value: "batch", hint: "按空白拆词" },
	{ label: "单词模式", value: "single", hint: "整段视为一词" },
];

export const Numeronym = () => {
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [mode, setMode] = useState<Mode>("batch");
	const [copied, setCopied] = useState(false);

	/* 输出 — 根据模式选择不同函数 */
	const output = useMemo(() => {
		if (!input) return "";
		return mode === "batch" ? batchNumeronym(input) : toNumeronym(input);
	}, [input, mode]);

	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(output), [output]);

	/* 拆词预览 — 仅 batch 模式下展示, 帮助理解输入如何被切分 */
	const tokens = useMemo(() => {
		if (mode !== "batch" || !input) return [];
		return input.split(/\s+/).filter(Boolean);
	}, [input, mode]);

	const handleCopy = async () => {
		if (!output) return;
		const ok = await copyToClipboard(output);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleClear = () => setInput("");
	const handleSample = () => setInput(SAMPLE_INPUT);

	return (
		<ToolLayout
			title="缩略词生成"
			category="文本"
			icon={<Tag size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button variant="default" size="sm" onClick={handleSample}>
						示例
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
					>
						清空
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
						disabled={!output}
					>
						{copied ? "已复制" : "复制"}
					</Button>
				</>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.txt"
						lang="text"
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{inputStats.bytes} B · {tokens.length || (input ? 1 : 0)} 词
							</span>
						}
					>
						<div className="flex h-full flex-col">
							<div className="min-h-0 flex-1">
								<CodeArea
									value={input}
									onChange={setInput}
									placeholder="在此输入需要缩写的文本 (例如: internationalization)…"
									aria-label="待缩写文本"
								/>
							</div>
							{/* 模式切换 + 提示 */}
							<div
								className={cn(
									"border-t border-border bg-bg-surface",
									"flex flex-col gap-3 px-3 py-3",
								)}
							>
								<FormRow label="模式">
									<div className="grid grid-cols-2 gap-1.5">
										{MODE_OPTIONS.map((opt) => {
											const active = opt.value === mode;
											return (
												<button
													key={opt.value}
													type="button"
													onClick={() => setMode(opt.value)}
													className={cn(
														"flex flex-col items-start gap-0 rounded-sm border",
														"px-2.5 py-1.5 transition-colors text-left",
														active
															? "border-accent bg-accent-soft text-accent"
															: "border-border-strong bg-bg-raised text-fg-muted hover:bg-bg-hover",
													)}
												>
													<span className="text-[12px] font-medium">
														{opt.label}
													</span>
													<span className="text-[10px] text-fg-faint">
														{opt.hint}
													</span>
												</button>
											);
										})}
									</div>
								</FormRow>

								<div className="text-[10.5px] text-fg-faint leading-[1.6]">
									缩写规则: 首字母 + 中间字符数 + 尾字母. 长度 &lt; 4 的词原样返回.
									例如: internationalization → i18n, kubernetes → k8s, accessibility → a11y.
								</div>
							</div>
						</div>
					</Panel>
				}
				right={
					<Panel
						title="output.txt"
						lang={mode === "batch" ? "batch" : "single"}
						rightMeta={
							output ? (
								<div className="flex items-center gap-1.5">
									<StatusBadge state="ok">已缩写</StatusBadge>
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B
									</span>
								</div>
							) : (
								<StatusBadge state="idle">等待输入</StatusBadge>
							)
						}
					>
						<CodeView
							value={output}
							whitespace="pre-wrap"
							emptyText="(等待输入)"
						/>
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

Numeronym.displayName = "Numeronym";
