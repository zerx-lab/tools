import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Palette,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import {
	parseColor,
	type ColorRgb,
	type ColorHsl,
	type ColorHsv,
} from "./lib";

/**
 * ColorConverter — 颜色多格式互转页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / 颜色转换) + 工具栏按钮
 * - 主体单列:
 *     - 输入条: 任意支持的颜色字符串 + 原生颜色选择器 (input[type=color])
 *     - 大色块预览: 展示当前颜色, 旁边显示 hex / rgb / hsl / hsv 主串
 *     - 4 行并行输出: HEX / RGB / HSL / HSV, 每行可单独复制
 *     - 速查表: 命名色卡片 (点击载入)
 * - 解析失败时给出友好错误信息, 不让组件崩溃
 */

const SAMPLE_INPUT = "#3b82f6";

/** 命名色速查表 (与 lib 内 NAMED_COLORS 一致, 用于点击载入) */
const NAMED_PRESETS: ReadonlyArray<{ name: string; hex: string }> = [
	{ name: "red", hex: "#ff0000" },
	{ name: "orange", hex: "#ffa500" },
	{ name: "yellow", hex: "#ffff00" },
	{ name: "green", hex: "#008000" },
	{ name: "lime", hex: "#00ff00" },
	{ name: "cyan", hex: "#00ffff" },
	{ name: "blue", hex: "#0000ff" },
	{ name: "purple", hex: "#800080" },
	{ name: "magenta", hex: "#ff00ff" },
	{ name: "pink", hex: "#ffc0cb" },
	{ name: "brown", hex: "#a52a2a" },
	{ name: "black", hex: "#000000" },
	{ name: "gray", hex: "#808080" },
	{ name: "silver", hex: "#c0c0c0" },
	{ name: "white", hex: "#ffffff" },
];

interface ParseState {
	ok: boolean;
	rgb?: ColorRgb;
	hex?: string;
	hsl?: ColorHsl;
	hsv?: ColorHsv;
	error?: string;
	empty?: boolean;
}

const runParse = (input: string): ParseState => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return { ok: true, empty: true };
	}
	try {
		const r = parseColor(trimmed);
		return { ok: true, ...r };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

/** RGB → CSS rgb() 字符串 */
const rgbCss = (rgb: ColorRgb): string => `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
/** HSL → CSS hsl() 字符串 */
const hslCss = (hsl: ColorHsl): string => `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
/** HSV 仅作为展示, 没有原生 CSS 形式, 用约定写法 */
const hsvText = (hsv: ColorHsv): string => `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`;

/**
 * 计算前景色 (黑/白) 以保证在背景上的对比度
 *
 * 经验阈值: 亮度 > 0.55 用黑色, 否则用白色 (相对亮度公式)
 */
const pickFg = (rgb: ColorRgb): string => {
	const r = rgb.r / 255;
	const g = rgb.g / 255;
	const b = rgb.b / 255;
	// W3C 相对亮度近似 (sRGB 简化版)
	const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	return lum > 0.55 ? "#111111" : "#ffffff";
};

export const ColorConverter = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(() => runParse(input), [input]);

	const handleSample = () => setInput(SAMPLE_INPUT);
	const handleClear = () => setInput("");

	const handleCopy = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyAll = async () => {
		if (!result.rgb || !result.hex || !result.hsl || !result.hsv) return;
		const lines = [
			`HEX  ${result.hex}`,
			`RGB  ${rgbCss(result.rgb)}`,
			`HSL  ${hslCss(result.hsl)}`,
			`HSV  ${hsvText(result.hsv)}`,
		];
		await handleCopy("all", lines.join("\n"));
	};

	/** 原生 input[type=color] 仅接受 #rrggbb 形式 */
	const colorInputValue = result.hex ?? "#000000";

	const isEmpty = result.empty === true;
	const hasError = result.ok === false;

	return (
		<ToolLayout
			title={t("tools.color-converter.name")}
			category={t("groups.converter")}
			icon={<Palette size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("colorConverter.sampleTitle", "加载示例颜色")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("colorConverter.clearTitle", "清空输入")}
					>
						{t("common.clear")}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copiedKey === "all" ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopyAll}
						disabled={!result.rgb}
					>
						{copiedKey === "all" ? t("common.copied") : t("common.copyAll")}
					</Button>
				</>
			}
			footer={
				<span>
					{t(
						"colorConverter.footer",
						"输入支持: 命名色 / #rgb / #rrggbb / #rrggbbaa / rgb() / rgba() / hsl() / hsv()",
					)}
				</span>
			}
		>
			<Panel
				title="color"
				lang={result.hex ?? "ANY"}
				rightMeta={
					hasError ? (
						<StatusBadge state="err">{t("common.error")}</StatusBadge>
					) : result.rgb ? (
						<StatusBadge state="ok">
							{t("colorConverter.parsedStatus", "已解析")}
						</StatusBadge>
					) : (
						<Chip variant="default" size="sm">
							{t("common.waitingInput")}
						</Chip>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* 输入条 */}
					<div className="mb-3 flex flex-wrap items-center gap-2">
						<label
							htmlFor="color-input"
							className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
						>
							{t("colorConverter.inputLabel", "颜色")}
						</label>
						<Input
							id="color-input"
							mono
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder={t("colorConverter.inputPlaceholder")}
							className="flex-1 min-w-[200px]"
							aria-label={t("colorConverter.inputAriaLabel", "颜色输入")}
						/>
						<input
							type="color"
							value={colorInputValue}
							onChange={(e) => setInput(e.target.value)}
							aria-label={t("colorConverter.pickerAriaLabel", "颜色拾取器")}
							className="h-[26px] w-[36px] cursor-pointer rounded-sm border border-border-strong bg-bg-raised p-0.5"
							title={t("colorConverter.pickerTitle", "使用系统颜色拾取器")}
						/>
					</div>

					{hasError && (
						<div className="mb-3 flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
							<AlertCircle
								size={12}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>{result.error}</span>
						</div>
					)}

					{result.rgb && result.hex && result.hsl && result.hsv && (
						<div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
							{/* 大色块预览 */}
							<div
								className="lg:col-span-1 flex flex-col items-stretch justify-center rounded-md border border-border min-h-[180px] px-4 py-4 select-all"
								style={{
									backgroundColor: result.hex,
									color: pickFg(result.rgb),
								}}
							>
								<div className="text-[10px] font-medium uppercase tracking-[0.12em] opacity-80">
									{t("colorConverter.preview")}
								</div>
								<div className="mt-1 font-mono text-[28px] font-semibold leading-tight">
									{result.hex}
								</div>
								<div className="mt-1 font-mono text-[12.5px] opacity-90">
									{rgbCss(result.rgb)}
								</div>
								<div className="mt-0.5 font-mono text-[12.5px] opacity-90">
									{hslCss(result.hsl)}
								</div>
							</div>

							{/* 四进制并行展示 */}
							<Section
								title={t("colorConverter.outputSection", "并行输出")}
								className="lg:col-span-2"
							>
								<OutputRow
									label={t("colorConverter.labels.hex")}
									value={result.hex}
									copied={copiedKey === "hex"}
									onCopy={() => handleCopy("hex", result.hex ?? "")}
								/>
								<OutputRow
									label={t("colorConverter.labels.rgb")}
									value={rgbCss(result.rgb)}
									copied={copiedKey === "rgb"}
									onCopy={() =>
										handleCopy("rgb", rgbCss(result.rgb as ColorRgb))
									}
								/>
								<OutputRow
									label={t("colorConverter.labels.hsl")}
									value={hslCss(result.hsl)}
									copied={copiedKey === "hsl"}
									onCopy={() =>
										handleCopy("hsl", hslCss(result.hsl as ColorHsl))
									}
								/>
								<OutputRow
									label={t("colorConverter.labels.hsv")}
									value={hsvText(result.hsv)}
									copied={copiedKey === "hsv"}
									onCopy={() =>
										handleCopy("hsv", hsvText(result.hsv as ColorHsv))
									}
								/>

								{/* 分量明细 */}
								<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fg-muted">
									<span>
										R{" "}
										<span className="font-mono text-fg">{result.rgb.r}</span>
									</span>
									<span>
										G{" "}
										<span className="font-mono text-fg">{result.rgb.g}</span>
									</span>
									<span>
										B{" "}
										<span className="font-mono text-fg">{result.rgb.b}</span>
									</span>
									<span className="text-fg-faint">·</span>
									<span>
										H{" "}
										<span className="font-mono text-fg">{result.hsl.h}°</span>
									</span>
									<span>
										S{" "}
										<span className="font-mono text-fg">{result.hsl.s}%</span>
									</span>
									<span>
										L{" "}
										<span className="font-mono text-fg">{result.hsl.l}%</span>
									</span>
									<span className="text-fg-faint">·</span>
									<span>
										V{" "}
										<span className="font-mono text-fg">{result.hsv.v}%</span>
									</span>
								</div>
							</Section>
						</div>
					)}

					{isEmpty && (
						<div className="rounded-md border border-border bg-bg-surface px-4 py-6 text-center text-fg-faint text-[12px]">
							{t(
								"colorConverter.emptyHint",
								"请输入颜色（任意支持格式）或使用上方颜色拾取器",
							)}
						</div>
					)}

					<Section
						title={t("colorConverter.namedColorsTitle", "命名色（点击载入）")}
						className="mt-3"
					>
						<div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-8">
							{NAMED_PRESETS.map((p) => (
								<button
									key={p.name}
									type="button"
									onClick={() => setInput(p.name)}
									className="flex flex-col items-stretch rounded-sm border border-border-soft hover:border-border-strong overflow-hidden transition-colors duration-100"
									title={t("colorConverter.loadColor", {
										name: p.name,
										hex: p.hex,
										defaultValue: `载入 ${p.name} (${p.hex})`,
									})}
								>
									<span
										className="block h-8 w-full"
										style={{ backgroundColor: p.hex }}
										aria-hidden="true"
									/>
									<span className="block px-1 py-0.5 text-[10.5px] text-fg-muted font-mono truncate text-center">
										{p.name}
									</span>
								</button>
							))}
						</div>
					</Section>
				</div>
			</Panel>
		</ToolLayout>
	);
};

ColorConverter.displayName = "ColorConverter";

/* ═══════════════════════════════════════════════════════════════
   单行输出 (一种表达 + 复制按钮)
   ═══════════════════════════════════════════════════════════════ */

interface OutputRowProps {
	label: string;
	value: string;
	copied: boolean;
	onCopy: () => void;
}

const OutputRow = ({ label, value, copied, onCopy }: OutputRowProps) => {
	const { t } = useTranslation();
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0 w-12 font-mono">
				{label}
			</span>
			<span className="flex-1 font-mono text-[14px] text-fg break-all select-all">
				{value}
			</span>
			<button
				type="button"
				onClick={onCopy}
				className="inline-flex items-center gap-1 h-[22px] px-2 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[11px] transition-colors duration-100"
				title={t("colorConverter.copyLabel", {
					label,
					defaultValue: `复制 ${label}`,
				})}
			>
				{copied ? (
					<Check size={11} strokeWidth={2} />
				) : (
					<Copy size={11} strokeWidth={1.5} />
				)}
				{copied ? t("common.copied") : t("common.copy")}
			</button>
		</div>
	);
};
