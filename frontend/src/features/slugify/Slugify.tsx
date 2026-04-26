import { useMemo, useState } from "react";
import { Copy, Tag, Check } from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	CodeView,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { slugify } from "./lib";

/**
 * Slugify — 字符串转 URL slug 页面
 *
 * 设计要点:
 * - 顶部 toolbar: 复制 / 清空 / 示例
 * - 左侧 IOSplit: 输入区 (CodeArea) + 选项面板 (分隔符 / 小写 / 严格)
 * - 右侧: 转换结果 (CodeView)
 * - 任意参数变化都立即重算输出
 */

/** 默认示例 — 同时演示重音字符 / 标点 / 中英混合 */
const SAMPLE_INPUT = "Hello, World! Café au lait — résumé 你好 世界";

export const Slugify = () => {
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [separator, setSeparator] = useState<string>("-");
	const [lowercase, setLowercase] = useState<boolean>(true);
	const [strict, setStrict] = useState<boolean>(false);
	const [copied, setCopied] = useState(false);

	/* 当前 slug 输出 */
	const output = useMemo(
		() => slugify(input, { separator, lowercase, strict }),
		[input, separator, lowercase, strict],
	);

	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(output), [output]);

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
			title="Slugify"
			category="文本"
			icon={<Tag size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button variant="default" size="sm" onClick={handleSample}>
						示例
					</Button>
					<Button variant="default" size="sm" onClick={handleClear}>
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
								{inputStats.bytes} B · {inputStats.lines} 行
							</span>
						}
					>
						<div className="flex h-full flex-col">
							<div className="min-h-0 flex-1">
								<CodeArea
									value={input}
									onChange={setInput}
									placeholder="在此输入待转换的字符串…"
									aria-label="待转换文本"
								/>
							</div>
							{/* 选项面板 */}
							<div
								className={cn(
									"border-t border-border bg-bg-surface",
									"flex flex-col gap-3 px-3 py-3",
								)}
							>
								<FormRow label="分隔符">
									<div className="flex items-center gap-1.5">
										{["-", "_", "."].map((sep) => {
											const active = sep === separator;
											return (
												<button
													key={sep}
													type="button"
													onClick={() => setSeparator(sep)}
													className={cn(
														"h-[22px] w-[34px] rounded-sm border",
														"font-mono text-[12px] font-medium",
														"transition-colors",
														active
															? "border-accent bg-accent-soft text-accent"
															: "border-border-strong bg-bg-raised text-fg-muted hover:bg-bg-hover",
													)}
												>
													{sep}
												</button>
											);
										})}
										<Input
											value={separator}
											onChange={(e) => setSeparator(e.target.value)}
											placeholder="自定义"
											mono
											inputSize="sm"
											className="flex-1"
											aria-label="自定义分隔符"
										/>
									</div>
								</FormRow>

								<div className="grid grid-cols-2 gap-1.5">
									<OptionToggle
										label="小写"
										hint="lowercase"
										checked={lowercase}
										onChange={setLowercase}
									/>
									<OptionToggle
										label="严格 ASCII"
										hint="strict"
										checked={strict}
										onChange={setStrict}
									/>
								</div>

								<div className="text-[10.5px] text-fg-faint leading-[1.6]">
									严格模式仅保留 a-z 0-9 - _ ; 关闭时保留 unicode 字母 (中日韩等).
								</div>
							</div>
						</div>
					</Panel>
				}
				right={
					<Panel
						title="output.slug"
						lang="slug"
						rightMeta={
							output ? (
								<div className="flex items-center gap-1.5">
									<StatusBadge state="ok">已生成</StatusBadge>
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

Slugify.displayName = "Slugify";

/* ═══════════════════════════════════════════════════════════════
   OptionToggle — 选项切换 (label + hint + checkbox)
   ═══════════════════════════════════════════════════════════════ */

interface OptionToggleProps {
	label: string;
	hint?: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}

const OptionToggle = ({
	label,
	hint,
	checked,
	onChange,
}: OptionToggleProps) => {
	return (
		<label
			className={cn(
				"flex items-center gap-2 cursor-pointer select-none",
				"rounded-sm border border-border bg-bg-raised",
				"px-2.5 py-1.5",
				"hover:bg-bg-hover transition-colors",
			)}
		>
			<input
				type="checkbox"
				checked={checked}
				onChange={(e) => onChange(e.target.checked)}
				className="accent-accent"
			/>
			<span className="flex-1 text-[12px] text-fg">{label}</span>
			{hint && (
				<span className="font-mono text-[10.5px] text-fg-faint">{hint}</span>
			)}
		</label>
	);
};

OptionToggle.displayName = "OptionToggle";
