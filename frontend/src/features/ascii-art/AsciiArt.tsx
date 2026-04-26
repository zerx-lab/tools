import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Type, Check, Trash2 } from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	StatusBadge,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { toAsciiArt } from "./lib";

/**
 * AsciiArt — ASCII 艺术字页面
 *
 * 设计要点:
 * - 顶部 toolbar: 示例 / 清空 / 复制
 * - 左侧 IOSplit: 输入区 (CodeArea, 单行短文本即可)
 * - 右侧: 5 行 block ASCII 输出 (pre 等宽展示)
 * - 任意输入变化都立即重算
 *
 * 注意: 字形为自实现 5×5 block 字体, 覆盖 A-Z 0-9 与常见标点;
 * 中文 / emoji 等未识别字符会渲染为空白块, 不抛错.
 */

/** 默认示例 — 同时含字母 + 数字 + 标点, 让所有字形规则都演示到 */
const SAMPLE_INPUT = "ZTOOL!";

export const AsciiArt = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [copied, setCopied] = useState(false);

	/* 当前 ASCII 艺术字输出 */
	const output = useMemo(() => toAsciiArt(input, "block"), [input]);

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

	/* 输入是否含有未识别字符 — 用于在右侧顶部给一个轻提示 */
	const hasUnknown = useMemo(() => {
		if (!input) return false;
		const supported = /^[A-Za-z0-9!?.,:\- \n\r\t]*$/;
		return !supported.test(input);
	}, [input]);

	return (
		<ToolLayout
			title={t("tools.ascii-art.name")}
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
						disabled={!output.trim()}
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
								{t("asciiArt.charsUnit", "字符")}
							</span>
						}
					>
						<div className="flex h-full flex-col">
							<div className="min-h-0 flex-1">
								<CodeArea
									value={input}
									onChange={setInput}
									placeholder={t("asciiArt.inputPlaceholder")}
									aria-label={t("asciiArt.inputAriaLabel", "待转换文本")}
								/>
							</div>
							{/* 提示 */}
							<div
								className={cn(
									"border-t border-border bg-bg-surface",
									"px-3 py-2.5",
								)}
							>
								<div className="text-[10.5px] text-fg-faint leading-[1.6]">
									<p>
										{t(
											"asciiArt.hint1",
											"5 行 block 字体, 自实现. 覆盖 A-Z / 0-9 与",
										)}{" "}
										<code className="font-mono">! ? . , : -</code>.
									</p>
									<p className="mt-1">
										{t(
											"asciiArt.hint2",
											"大小写不敏感; 中文 / emoji 等未识别字符会渲染为空白块, 不抛错.",
										)}
									</p>
								</div>
							</div>
						</div>
					</Panel>
				}
				right={
					<Panel
						title="output.txt"
						lang="ASCII"
						rightMeta={
							output.trim() ? (
								<div className="flex items-center gap-1.5">
									{hasUnknown ? (
										<StatusBadge state="warn">
											{t("asciiArt.hasUnknown", "含未识别字符")}
										</StatusBadge>
									) : (
										<StatusBadge state="ok">
											{t("asciiArt.generated", "已生成")}
										</StatusBadge>
									)}
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B · 5 {t("common.lines")}
									</span>
								</div>
							) : (
								<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
							)
						}
					>
						<div className="scrollbar-thin h-full overflow-auto bg-bg-code">
							<pre
								className={cn(
									"m-0 px-3 py-3",
									"font-mono text-[12px] leading-[1.15] text-fg",
									"whitespace-pre select-all",
								)}
								aria-label={t("asciiArt.outputAriaLabel", "ASCII 艺术字输出")}
							>
								{output.trim() ? (
									output
								) : (
									<span className="text-fg-faint">
										({t("common.waitingInput")})
									</span>
								)}
							</pre>
						</div>
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

AsciiArt.displayName = "AsciiArt";
