import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Type, Check, Trash2 } from "lucide-react";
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
import { toNato, NATO_MAP } from "./lib";

/**
 * Nato — NATO 字母表拼读页面
 *
 * 设计要点:
 * - 顶部 toolbar: 示例 / 清空 / 复制
 * - 左侧 IOSplit: 输入区 (CodeArea) + 选项面板 (joiner)
 * - 右侧: 拼读结果 (CodeView) + 字母表速查
 * - 任意输入 / joiner 变化都立即重算
 */

/** 默认示例 — 含字母 + 数字 + 标点, 让所有规则都演示到 */
const SAMPLE_INPUT = "Hello 911!";

/** joiner 预设 */
const JOINER_OPTIONS: Array<{ key: string; value: string; hint: string }> = [
	{ key: "space", value: " ", hint: "Alpha Bravo" },
	{ key: "dash", value: " - ", hint: "Alpha - Bravo" },
	{ key: "newline", value: "\n", hint: "perLine" },
];

export const Nato = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [joiner, setJoiner] = useState<string>(" ");
	const [copied, setCopied] = useState(false);

	/* 当前拼读输出 */
	const output = useMemo(() => toNato(input, { joiner }), [input, joiner]);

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

	/* NATO 字母表条目 (用于速查表) */
	const mapEntries = useMemo(() => Object.entries(NATO_MAP), []);

	/** 根据 key 获取 joiner 选项的本地化标签 */
	const getJoinerLabel = (key: string) => {
		if (key === "space") return t("nato.joinerSpace", "空格");
		if (key === "dash") return t("nato.joinerDash", "短横");
		return t("nato.joinerNewline", "换行");
	};

	/** 根据 key 获取 joiner 选项的本地化 hint */
	const getJoinerHint = (key: string, fallback: string) => {
		if (key === "newline") return t("nato.joinerNewlineHint", "每行一个");
		return fallback;
	};

	return (
		<ToolLayout
			title={t("tools.nato.name")}
			category={t("groups.text")}
			icon={<Type size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button variant="default" size="sm" onClick={handleSample}>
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
								{inputStats.bytes} B · {input.length}{" "}
								{t("nato.charsUnit", "字符")}
							</span>
						}
					>
						<div className="flex h-full flex-col">
							<div className="min-h-0 flex-1">
								<CodeArea
									value={input}
									onChange={setInput}
									placeholder={t("nato.inputPlaceholder")}
									aria-label={t("nato.inputAriaLabel", "待拼读文本")}
								/>
							</div>
							{/* 选项面板 */}
							<div
								className={cn(
									"border-t border-border bg-bg-surface",
									"flex flex-col gap-3 px-3 py-3",
								)}
							>
								<FormRow label={t("nato.joinerLabel", "连接符")}>
									<div className="flex flex-col gap-1.5">
										<div className="grid grid-cols-3 gap-1.5">
											{JOINER_OPTIONS.map((opt) => {
												const active = opt.value === joiner;
												return (
													<button
														key={opt.key}
														type="button"
														onClick={() => setJoiner(opt.value)}
														className={cn(
															"flex flex-col items-start gap-0 rounded-sm border",
															"px-2 py-1.5 transition-colors text-left",
															active
																? "border-accent bg-accent-soft text-accent"
																: "border-border-strong bg-bg-raised text-fg-muted hover:bg-bg-hover",
														)}
													>
														<span className="text-[11.5px] font-medium">
															{getJoinerLabel(opt.key)}
														</span>
														<span className="font-mono text-[10px] text-fg-faint truncate w-full">
															{getJoinerHint(opt.key, opt.hint)}
														</span>
													</button>
												);
											})}
										</div>
										<Input
											value={joiner}
											onChange={(e) => setJoiner(e.target.value)}
											placeholder={t("nato.customJoiner", "自定义连接符")}
											mono
											inputSize="sm"
											aria-label={t("nato.customJoinerAria", "自定义连接符")}
										/>
									</div>
								</FormRow>

								<div className="text-[10.5px] text-fg-faint leading-[1.6]">
									{t(
										"nato.hint",
										"不区分大小写; 空白被跳过; 未知字符 (中文 / emoji / 标点) 用 [unknown] 占位.",
									)}
								</div>
							</div>
						</div>
					</Panel>
				}
				right={
					<Panel
						title="output.txt"
						lang="NATO"
						rightMeta={
							output ? (
								<div className="flex items-center gap-1.5">
									<StatusBadge state="ok">
										{t("nato.spelled", "已拼读")}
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
							{/* 拼读输出 */}
							<div className="min-h-0 flex-1">
								<CodeView
									value={output}
									whitespace="pre-wrap"
									emptyText={t("common.waitingInput")}
								/>
							</div>
							{/* 速查表 */}
							<div
								className={cn(
									"border-t border-border bg-bg-surface",
									"max-h-[180px] overflow-auto scrollbar-thin",
									"px-3 py-2",
								)}
							>
								<div className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-fg-muted mb-1.5">
									{t("nato.referenceTable", "速查表")} ({mapEntries.length})
								</div>
								<div className="grid grid-cols-4 gap-1">
									{mapEntries.map(([key, value]) => (
										<div
											key={key}
											className={cn(
												"flex items-center gap-1.5",
												"rounded-sm border border-border bg-bg-raised",
												"px-1.5 py-0.5 font-mono text-[10.5px]",
											)}
										>
											<span className="font-semibold text-fg w-[12px]">
												{key}
											</span>
											<span className="text-fg-muted truncate">{value}</span>
										</div>
									))}
								</div>
							</div>
						</div>
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

Nato.displayName = "Nato";
