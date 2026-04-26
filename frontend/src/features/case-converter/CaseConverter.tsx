import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, CaseSensitive, Check } from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	CodeView,
	StatusBadge,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { convertCase, splitWords, type CaseStyle } from "./lib";

/**
 * CaseConverter — 命名风格转换页面
 *
 * 设计要点:
 * - 顶部 toolbar: 复制 / 清空
 * - 左侧 IOSplit: 输入区 (CodeArea)
 * - 右侧: 风格切换 segmented + 当前风格输出 (CodeView)
 * - 风格切换实时重算输出, 不会修改输入
 *
 * 此页面比简单的双栏多了一组 segmented (12 种风格), 因此把
 * style 切换器放在右侧 Panel 头部, 与 Base64String 的方向切换器风格一致.
 */

/** 默认示例 — 同时含驼峰 / 全大写缩写 / 数字, 让所有风格都"看得出差异" */
const SAMPLE_INPUT = "XMLHttpRequest_v2 helloWorld";

/** 风格选项 — 顺序参考常用度 */
const STYLE_OPTIONS: Array<{ label: string; value: CaseStyle; hint: string }> = [
	{ label: "camelCase", value: "camel", hint: "helloWorld" },
	{ label: "PascalCase", value: "pascal", hint: "HelloWorld" },
	{ label: "snake_case", value: "snake", hint: "hello_world" },
	{ label: "CONSTANT", value: "constant", hint: "HELLO_WORLD" },
	{ label: "kebab-case", value: "kebab", hint: "hello-world" },
	{ label: "Train-Case", value: "train", hint: "Hello-World" },
	{ label: "dot.case", value: "dot", hint: "hello.world" },
	{ label: "path/case", value: "path", hint: "hello/world" },
	{ label: "Title Case", value: "title", hint: "Hello World" },
	{ label: "Sentence", value: "sentence", hint: "Hello world" },
	{ label: "lower", value: "lower", hint: "保留空白" },
	{ label: "UPPER", value: "upper", hint: "保留空白" },
];

export const CaseConverter = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [style, setStyle] = useState<CaseStyle>("camel");
	const [copied, setCopied] = useState(false);

	/* 当前风格的输出 — 输入或风格变化时重算 */
	const output = useMemo(() => convertCase(input, style), [input, style]);

	/* 输入的拆词预览 — 帮助理解 splitWords 行为 */
	const tokens = useMemo(() => splitWords(input), [input]);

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
			title={t("tools.case-converter.name")}
			category={t("groups.text")}
			icon={<CaseSensitive size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button variant="default" size="sm" onClick={handleSample}>
						{t("common.sample")}
					</Button>
					<Button variant="default" size="sm" onClick={handleClear}>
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
						disabled={!output}
					>
						{copied ? t("common.copied") : t("common.copy")}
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
								{inputStats.bytes} B · {tokens.length}{" "}
								{t("caseConverter.wordsUnit", "词")}
							</span>
						}
					>
						<div className="flex h-full flex-col">
							<div className="min-h-0 flex-1">
								<CodeArea
									value={input}
									onChange={setInput}
									placeholder={t("caseConverter.inputPlaceholder")}
									aria-label={t("caseConverter.inputAriaLabel", "输入文本")}
								/>
							</div>
							{/* 拆词预览 */}
							{tokens.length > 0 && (
								<div
									className={cn(
										"border-t border-border bg-bg-surface",
										"px-3 py-2",
									)}
								>
									<div className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-fg-muted mb-1.5">
										{t("caseConverter.tokenPreview", "拆词预览")} ({tokens.length})
									</div>
									<div className="flex flex-wrap gap-1">
										{tokens.map((tok, i) => (
											<span
												key={`${i}-${tok}`}
												className={cn(
													"inline-flex items-center rounded-sm",
													"border border-border bg-bg-raised",
													"px-1.5 h-[18px]",
													"font-mono text-[10.5px] text-fg-muted",
												)}
											>
												{tok}
											</span>
										))}
									</div>
								</div>
							)}
						</div>
					</Panel>
				}
				right={
					<Panel
						title="output.txt"
						lang={style}
						rightMeta={
							output ? (
								<div className="flex items-center gap-1.5">
									<StatusBadge state="ok">
										{t("caseConverter.converted", "已转换")}
									</StatusBadge>
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B
									</span>
								</div>
							) : (
								<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
							)
						}
					>
						<div className="flex h-full flex-col">
							{/* 风格切换 */}
							<div
								className={cn(
									"border-b border-border bg-bg-surface",
									"px-2 py-2",
								)}
							>
								<div className="grid grid-cols-3 gap-1">
									{STYLE_OPTIONS.map((opt) => {
										const active = opt.value === style;
										return (
											<button
												key={opt.value}
												type="button"
												onClick={() => setStyle(opt.value)}
												className={cn(
													"flex flex-col items-start gap-0 rounded-sm border",
													"px-2 py-1 transition-colors text-left",
													active
														? "border-accent bg-accent-soft text-accent"
														: "border-border bg-bg-raised text-fg-muted hover:bg-bg-hover",
												)}
												title={
													opt.hint === "保留空白"
														? t("caseConverter.keepWhitespace", "保留空白")
														: opt.hint
												}
											>
												<span className="font-mono text-[10.5px] font-medium">
													{opt.label}
												</span>
												<span className="text-[9.5px] text-fg-faint truncate w-full">
													{opt.hint === "保留空白"
														? t("caseConverter.keepWhitespace", "保留空白")
														: opt.hint}
												</span>
											</button>
										);
									})}
								</div>
							</div>

							{/* 输出 */}
							<div className="min-h-0 flex-1">
								<CodeView
									value={output}
									whitespace="pre-wrap"
									emptyText={t("common.waitingInput")}
								/>
							</div>
						</div>
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

CaseConverter.displayName = "CaseConverter";
