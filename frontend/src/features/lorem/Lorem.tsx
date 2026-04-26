import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Type, RefreshCw, Check } from "lucide-react";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { generateLorem } from "./lib";

/**
 * Lorem — Lorem Ipsum 占位文本生成器页面
 *
 * 设计要点:
 * - 左侧: 段落数 / 每段句数 / 每句词数 / 是否经典开头
 * - 右侧: 多段输出, 顶部显示统计 (段 / 句 / 词)
 * - 任何参数变化都会重新生成; 也可点 "重新生成" 手动刷新一组
 */

/** 段落滑块取值范围 */
const MIN_PARAGRAPHS = 1;
const MAX_PARAGRAPHS = 10;

/** 每段句数 / 每句词数 — 区间端点合法范围 */
const MIN_BOUND = 1;
const MAX_SENTENCES = 12;
const MAX_WORDS = 24;

export const Lorem = () => {
	const { t } = useTranslation();
	const [paragraphs, setParagraphs] = useState<number>(3);
	const [sentMin, setSentMin] = useState<number>(3);
	const [sentMax, setSentMax] = useState<number>(6);
	const [wordMin, setWordMin] = useState<number>(5);
	const [wordMax, setWordMax] = useState<number>(12);
	const [startWithLorem, setStartWithLorem] = useState<boolean>(true);
	const [output, setOutput] = useState<string>("");
	const [error, setError] = useState<string>("");
	const [copied, setCopied] = useState(false);

	/** 重新生成 */
	const regenerate = useCallback(() => {
		setError("");
		try {
			// 自动校正区间: 若 min > max 直接交换, 避免 lib 抛错卡 UI
			const sLo = Math.min(sentMin, sentMax);
			const sHi = Math.max(sentMin, sentMax);
			const wLo = Math.min(wordMin, wordMax);
			const wHi = Math.max(wordMin, wordMax);
			const text = generateLorem({
				paragraphs,
				sentencesPerParagraph: [sLo, sHi],
				wordsPerSentence: [wLo, wHi],
				startWithLorem,
			});
			setOutput(text);
		} catch (err) {
			setOutput("");
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [paragraphs, sentMin, sentMax, wordMin, wordMax, startWithLorem]);

	useEffect(() => {
		regenerate();
	}, [regenerate]);

	const handleCopy = async () => {
		if (!output) return;
		const ok = await copyToClipboard(output);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	/* 统计 — 用于右侧 panel 头部展示 */
	const stats = (() => {
		if (!output) return { paras: 0, sents: 0, words: 0 };
		const paras = output.split(/\n\s*\n/).filter(Boolean).length;
		const sents = (output.match(/[.!?]+/g) ?? []).length;
		const words = output.split(/\s+/).filter(Boolean).length;
		return { paras, sents, words };
	})();

	const outputBytes = measure(output).bytes;

	return (
		<ToolLayout
			title={t("tools.lorem.name")}
			category={t("groups.text")}
			icon={<Type size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={regenerate}
						title={t("lorem.generateBtn")}
					>
						{t("lorem.generateBtn")}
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
			<div className="grid flex-1 min-h-0 grid-cols-2">
				{/* ═══ 左: 表单 ═══ */}
				<Panel
					title="options"
					lang="config"
					className="border-r border-border"
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-5 px-4 py-4">
							{/* 段落数 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="lorem-paragraphs"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t("lorem.options.paragraphs")}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{paragraphs}{" "}
										<span className="text-fg-faint">
											({MIN_PARAGRAPHS}..{MAX_PARAGRAPHS})
										</span>
									</span>
								</div>
								<input
									id="lorem-paragraphs"
									type="range"
									min={MIN_PARAGRAPHS}
									max={MAX_PARAGRAPHS}
									step={1}
									value={paragraphs}
									onChange={(e) => setParagraphs(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label={t("lorem.options.paragraphs")}
								/>
							</div>

							{/* 每段句数区间 */}
							<FormRow
								label={t("lorem.sentencesPerParagraph", "每段句数")}
								hint={`${Math.min(sentMin, sentMax)}..${Math.max(sentMin, sentMax)}`}
							>
								<div className="grid grid-cols-2 gap-2">
									<RangeInput
										id="lorem-sent-min"
										label="min"
										value={sentMin}
										min={MIN_BOUND}
										max={MAX_SENTENCES}
										onChange={setSentMin}
									/>
									<RangeInput
										id="lorem-sent-max"
										label="max"
										value={sentMax}
										min={MIN_BOUND}
										max={MAX_SENTENCES}
										onChange={setSentMax}
									/>
								</div>
							</FormRow>

							{/* 每句词数区间 */}
							<FormRow
								label={t("lorem.wordsPerSentence", "每句词数")}
								hint={`${Math.min(wordMin, wordMax)}..${Math.max(wordMin, wordMax)}`}
							>
								<div className="grid grid-cols-2 gap-2">
									<RangeInput
										id="lorem-word-min"
										label="min"
										value={wordMin}
										min={MIN_BOUND}
										max={MAX_WORDS}
										onChange={setWordMin}
									/>
									<RangeInput
										id="lorem-word-max"
										label="max"
										value={wordMax}
										min={MIN_BOUND}
										max={MAX_WORDS}
										onChange={setWordMax}
									/>
								</div>
							</FormRow>

							{/* 经典开头 */}
							<FormRow label={t("lorem.classicStartLabel", "开头")}>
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
										checked={startWithLorem}
										onChange={(e) => setStartWithLorem(e.target.checked)}
										className="accent-accent"
									/>
									<span className="flex-1 text-[12px] text-fg">
										{t("lorem.startWithLorem", "经典开头")}
									</span>
									<span className="font-mono text-[10.5px] text-fg-faint">
										Lorem ipsum…
									</span>
								</label>
							</FormRow>

							{/* 错误提示 */}
							{error && (
								<div
									className={cn(
										"rounded-sm border border-err-soft bg-err-soft/30",
										"px-3 py-2 text-[12px] text-err",
									)}
								>
									{error}
								</div>
							)}

							{/* 提示 */}
							<div className="text-[11px] text-fg-faint leading-[1.6]">
								<p>
									{t(
										"lorem.hint",
										"纯 100 词拉丁词库内嵌, 段落用",
									)}{" "}
									<code className="font-mono">\n\n</code>{" "}
									{t(
										"lorem.hintSuffix",
										"分隔, 适合直接粘到 Markdown / 富文本.",
									)}
								</p>
							</div>
						</div>
					</div>
				</Panel>

				{/* ═══ 右: 输出 ═══ */}
				<Panel
					title="output.txt"
					lang="text"
					rightMeta={
						output ? (
							<div className="flex items-center gap-1.5">
								<StatusBadge state="ok">
									{t("lorem.generated", "已生成")}
								</StatusBadge>
								<span className="font-mono text-[10.5px] text-fg-muted">
									{stats.paras} {t("lorem.unitPara", "段")} ·{" "}
									{stats.sents} {t("lorem.unitSent", "句")} ·{" "}
									{stats.words} {t("lorem.unitWord", "词")} ·{" "}
									{outputBytes} B
								</span>
							</div>
						) : (
							<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div
							className={cn(
								"px-4 py-4 font-sans text-[13px] text-fg leading-[1.7]",
								"whitespace-pre-wrap break-words select-all",
							)}
						>
							{output || (
								<span className="text-fg-faint">
									({t("lorem.waitingGenerate", "等待生成")})
								</span>
							)}
						</div>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

Lorem.displayName = "Lorem";

/* ═══════════════════════════════════════════════════════════════
   RangeInput — 区间端点 (label + 数值 + 滑块)
   ═══════════════════════════════════════════════════════════════ */

interface RangeInputProps {
	id: string;
	label: string;
	value: number;
	min: number;
	max: number;
	onChange: (v: number) => void;
}

const RangeInput = ({
	id,
	label,
	value,
	min,
	max,
	onChange,
}: RangeInputProps) => {
	const { t } = useTranslation();

	return (
		<div className="flex flex-col gap-1">
			<div className="flex items-baseline justify-between">
				<span className="text-[10.5px] text-fg-faint">{label}</span>
				<span className="font-mono text-[11px] text-fg">{value}</span>
			</div>
			<input
				id={id}
				type="range"
				min={min}
				max={max}
				step={1}
				value={value}
				onChange={(e) => onChange(Number(e.target.value))}
				className="w-full accent-accent"
				aria-label={`${label} ${t("lorem.endpoint", "端点")}`}
			/>
		</div>
	);
};

RangeInput.displayName = "RangeInput";
