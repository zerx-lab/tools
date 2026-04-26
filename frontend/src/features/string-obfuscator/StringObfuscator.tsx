import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Replace, Check, Trash2 } from "lucide-react";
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
import { obfuscate } from "./lib";

/**
 * StringObfuscator — 字符串脱敏 / 打码页面
 *
 * 设计要点:
 * - 顶部 toolbar: 清空 / 复制
 * - 左侧 IOSplit: 输入区 (CodeArea) + 选项面板 (keepStart / keepEnd / mask / keepSpaces)
 * - 右侧: 脱敏结果 (CodeView)
 * - 任意参数变化都立即重算输出
 *
 * 注意: 本工具仅做视觉遮挡, 不是密码学意义上的"脱敏" — 用于日志 / 截图 /
 * 文档展示等场景, UI 层底部有相应提示.
 */

/** 默认示例 — 同时演示长串与含空白的格式 (信用卡风格) */
const SAMPLE_INPUT = "4242 4242 4242 4242";

/** keepStart / keepEnd 滑块取值范围 */
const MIN_KEEP = 0;
const MAX_KEEP = 16;

export const StringObfuscator = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [keepStart, setKeepStart] = useState<number>(4);
	const [keepEnd, setKeepEnd] = useState<number>(4);
	const [mask, setMask] = useState<string>("*");
	const [keepSpaces, setKeepSpaces] = useState<boolean>(true);
	const [copied, setCopied] = useState(false);

	/* 当前脱敏输出 — 失败时给空字符串与 error */
	const result = useMemo(() => {
		if (!input) return { ok: true as const, value: "" };
		try {
			return {
				ok: true as const,
				value: obfuscate(input, {
					keepStart,
					keepEnd,
					mask: mask || "*",
					keepSpaces,
				}),
			};
		} catch (err) {
			return {
				ok: false as const,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	}, [input, keepStart, keepEnd, mask, keepSpaces]);

	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(
		() => (result.ok ? measure(result.value) : { bytes: 0, lines: 0 }),
		[result],
	);

	const handleCopy = async () => {
		if (!result.ok || !result.value) return;
		const ok = await copyToClipboard(result.value);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleClear = () => setInput("");
	const handleSample = () => setInput(SAMPLE_INPUT);

	return (
		<ToolLayout
			title={t("tools.string-obfuscator.name")}
			category={t("groups.text")}
			icon={<Replace size={13} strokeWidth={1.5} />}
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
						disabled={!result.ok || !result.value}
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
								{t("stringObfuscator.charsUnit", "字符")}
							</span>
						}
					>
						<div className="flex h-full flex-col">
							<div className="min-h-0 flex-1">
								<CodeArea
									value={input}
									onChange={setInput}
									placeholder={t("stringObfuscator.inputPlaceholder")}
									aria-label={t(
										"stringObfuscator.inputAriaLabel",
										"待脱敏文本",
									)}
								/>
							</div>
							{/* 选项面板 */}
							<div
								className={cn(
									"border-t border-border bg-bg-surface",
									"flex flex-col gap-3 px-3 py-3",
								)}
							>
								{/* keepStart */}
								<div className="flex flex-col gap-1">
									<div className="flex items-baseline justify-between">
										<span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-fg-muted">
											{t("stringObfuscator.options.keepStart")}
										</span>
										<span className="font-mono text-[11px] text-fg">
											{keepStart}{" "}
											<span className="text-fg-faint">
												({MIN_KEEP}..{MAX_KEEP})
											</span>
										</span>
									</div>
									<input
										type="range"
										min={MIN_KEEP}
										max={MAX_KEEP}
										step={1}
										value={keepStart}
										onChange={(e) => setKeepStart(Number(e.target.value))}
										className="w-full accent-accent"
										aria-label={t(
											"stringObfuscator.keepStartAria",
											"保留开头字符数",
										)}
									/>
								</div>

								{/* keepEnd */}
								<div className="flex flex-col gap-1">
									<div className="flex items-baseline justify-between">
										<span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-fg-muted">
											{t("stringObfuscator.options.keepEnd")}
										</span>
										<span className="font-mono text-[11px] text-fg">
											{keepEnd}{" "}
											<span className="text-fg-faint">
												({MIN_KEEP}..{MAX_KEEP})
											</span>
										</span>
									</div>
									<input
										type="range"
										min={MIN_KEEP}
										max={MAX_KEEP}
										step={1}
										value={keepEnd}
										onChange={(e) => setKeepEnd(Number(e.target.value))}
										className="w-full accent-accent"
										aria-label={t(
											"stringObfuscator.keepEndAria",
											"保留末尾字符数",
										)}
									/>
								</div>

								{/* mask + keepSpaces */}
								<div className="grid grid-cols-2 gap-2">
									<FormRow label={t("stringObfuscator.options.mask")}>
										<Input
											value={mask}
											onChange={(e) => setMask(e.target.value)}
											placeholder="*"
											mono
											inputSize="sm"
											maxLength={4}
											aria-label={t("stringObfuscator.options.mask")}
										/>
									</FormRow>
									<FormRow
										label={t("stringObfuscator.keepSpacesLabel", "空白")}
									>
										<label
											className={cn(
												"flex items-center gap-2 cursor-pointer select-none",
												"rounded-sm border border-border bg-bg-raised",
												"px-2.5 py-1",
												"hover:bg-bg-hover transition-colors",
											)}
										>
											<input
												type="checkbox"
												checked={keepSpaces}
												onChange={(e) => setKeepSpaces(e.target.checked)}
												className="accent-accent"
											/>
											<span className="flex-1 text-[11.5px] text-fg">
												{t("stringObfuscator.keepSpaces", "保留空白")}
											</span>
										</label>
									</FormRow>
								</div>

								<div className="text-[10.5px] text-fg-faint leading-[1.6]">
									{t(
										"stringObfuscator.hint",
										"仅做视觉遮挡, 不是密码学脱敏. 输入长度 ≤ keepStart+keepEnd 时全部显示.",
									)}
								</div>
							</div>
						</div>
					</Panel>
				}
				right={
					<Panel
						title="output.txt"
						lang="masked"
						rightMeta={
							result.ok ? (
								result.value ? (
									<div className="flex items-center gap-1.5">
										<StatusBadge state="ok">
											{t("stringObfuscator.obfuscated", "已脱敏")}
										</StatusBadge>
										<span className="font-mono text-[10.5px] text-fg-muted">
											{outputStats.bytes} B
										</span>
									</div>
								) : (
									<StatusBadge state="idle">
										{t("common.waitingInput")}
									</StatusBadge>
								)
							) : (
								<StatusBadge state="err">
									{t("stringObfuscator.paramError", "参数错误")}
								</StatusBadge>
							)
						}
					>
						{result.ok ? (
							<CodeView
								value={result.value}
								whitespace="pre-wrap"
								emptyText={t("common.waitingInput")}
							/>
						) : (
							<div
								className={cn(
									"flex h-full flex-col gap-2 overflow-auto bg-bg-code",
									"px-4 py-4 font-mono text-[12px] leading-[1.6] text-err",
								)}
							>
								<span className="font-medium">
									{t("stringObfuscator.obfuscateFailed", "脱敏失败")}
								</span>
								<span className="text-fg-muted">{result.error}</span>
							</div>
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

StringObfuscator.displayName = "StringObfuscator";
