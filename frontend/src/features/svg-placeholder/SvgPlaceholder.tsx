import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Image as ImageIcon, RefreshCw, Check, Download } from "lucide-react";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
	CodeView,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { generateSvgPlaceholder, svgToDataUrl } from "./lib";

/**
 * SvgPlaceholder — SVG 占位图生成器页面
 *
 * 设计要点:
 * - 左侧: 宽 / 高 / 文本 / 颜色 / 字号
 * - 右侧: SVG 大图预览 + 下方源码 + 下载 SVG 按钮
 * - 任意参数变化都立即重生成, 纯字符串拼接 (无 IO), 无需异步
 */

/** 尺寸滑块取值范围 */
const MIN_DIM = 32;
const MAX_DIM = 1600;

export const SvgPlaceholder = () => {
	const { t } = useTranslation();
	const [width, setWidth] = useState<number>(640);
	const [height, setHeight] = useState<number>(360);
	const [text, setText] = useState<string>("");
	const [bg, setBg] = useState<string>("#1f2937");
	const [fg, setFg] = useState<string>("#94a3b8");
	const [fontSize, setFontSize] = useState<number>(0); // 0 表示自动 (height/4)
	const [svg, setSvg] = useState<string>("");
	const [dataUrl, setDataUrl] = useState<string>("");
	const [error, setError] = useState<string>("");
	const [copiedSrc, setCopiedSrc] = useState(false);
	const [copiedUrl, setCopiedUrl] = useState(false);

	/** 重新生成 — 纯同步 */
	const regenerate = useCallback(() => {
		setError("");
		try {
			const opts = {
				width,
				height,
				text: text || undefined,
				bg,
				fg,
				fontSize: fontSize > 0 ? fontSize : undefined,
			};
			const out = generateSvgPlaceholder(opts);
			setSvg(out);
			setDataUrl(svgToDataUrl(out));
		} catch (err) {
			setSvg("");
			setDataUrl("");
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [width, height, text, bg, fg, fontSize]);

	useEffect(() => {
		regenerate();
	}, [regenerate]);

	const handleCopySrc = async () => {
		if (!svg) return;
		const ok = await copyToClipboard(svg);
		if (ok) {
			setCopiedSrc(true);
			window.setTimeout(() => setCopiedSrc(false), 1200);
		}
	};

	const handleCopyUrl = async () => {
		if (!dataUrl) return;
		const ok = await copyToClipboard(dataUrl);
		if (ok) {
			setCopiedUrl(true);
			window.setTimeout(() => setCopiedUrl(false), 1200);
		}
	};

	const handleDownload = () => {
		if (!svg) return;
		const blob = new Blob([svg], { type: "image/svg+xml" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `placeholder-${width}x${height}.svg`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		setTimeout(() => URL.revokeObjectURL(url), 0);
	};

	return (
		<ToolLayout
			title={t('tools.svg-placeholder.name')}
			category={t('groups.generator')}
			icon={<ImageIcon size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
							onClick={regenerate}
							title={t('common.generate')}
						>
							{t('common.generate')}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Download size={11} strokeWidth={1.5} />}
						onClick={handleDownload}
						disabled={!svg}
					>
						下载 SVG
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copiedSrc ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopySrc}
						disabled={!svg}
					>
						{copiedSrc ? t('common.copied') : t('svgPlaceholder.copyBtn')}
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
							{/* 宽 */}
							<DimSlider
								id="svg-width"
								label={t('svgPlaceholder.options.width')}
								value={width}
								onChange={setWidth}
							/>

							{/* 高 */}
							<DimSlider
								id="svg-height"
								label={t('svgPlaceholder.options.height')}
								value={height}
								onChange={setHeight}
							/>

							{/* 文本 */}
							<FormRow
								label={t('svgPlaceholder.options.text')}
								hint={text ? "" : `默认 ${width}x${height}`}
							>
								<Input
									value={text}
									onChange={(e) => setText(e.target.value)}
									placeholder={`默认: ${width}x${height}`}
									mono
									aria-label="SVG 显示文本"
								/>
							</FormRow>

							{/* 颜色 */}
							<FormRow label={t('svgPlaceholder.options.bgColor', '颜色')}>
								<div className="grid grid-cols-2 gap-2">
									<ColorField label={t('svgPlaceholder.options.bgColor')} value={bg} onChange={setBg} />
									<ColorField label={t('svgPlaceholder.options.textColor')} value={fg} onChange={setFg} />
								</div>
							</FormRow>

							{/* 字号 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
											htmlFor="svg-fontsize"
											className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
										>
											{t('svgPlaceholder.options.fontSize')}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{fontSize > 0 ? `${fontSize}px` : `自动 (${Math.floor(height / 4)}px)`}
									</span>
								</div>
								<input
									id="svg-fontsize"
									type="range"
									min={0}
									max={200}
									step={2}
									value={fontSize}
									onChange={(e) => setFontSize(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label="字号"
								/>
								<span className="text-[10.5px] text-fg-faint">
									0 表示自动 (height / 4)
								</span>
							</div>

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
						</div>
					</div>
				</Panel>

				{/* ═══ 右: 预览 + 源码 ═══ */}
				<Panel
					title="preview"
					lang="image/svg+xml"
					rightMeta={
						svg ? (
						<StatusBadge state="ok">{t('common.valid', '已生成')}</StatusBadge>
					) : error ? (
						<StatusBadge state="err">{t('common.error', '参数错误')}</StatusBadge>
					) : (
						<StatusBadge state="idle">{t('common.waitingInput', '等待')}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-4 px-4 py-4">
							{/* SVG 预览 */}
							{dataUrl && (
								<div
									className={cn(
										"flex items-center justify-center",
										"rounded-sm border border-border bg-bg-raised",
										"p-3",
									)}
								>
									<img
											src={dataUrl}
											alt={t('svgPlaceholder.preview')}
										className="block max-w-full"
										style={{ maxHeight: 360 }}
									/>
								</div>
							)}

							{/* SVG 源码 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-center justify-between">
									<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
										SVG 源码
									</span>
									<span className="font-mono text-[10.5px] text-fg-faint">
										{svg.length} 字符
									</span>
								</div>
								<div className="h-[200px] rounded-sm border border-border overflow-hidden">
									<CodeView
										value={svg}
										language="xml"
										emptyText={t('common.empty')}
										whitespace="pre-wrap"
									/>
								</div>
							</div>

							{/* dataURL */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-center justify-between">
									<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
										Data URL
									</span>
									<Button
											variant="ghost"
											size="icon-sm"
											onClick={handleCopyUrl}
											disabled={!dataUrl}
											title={t('common.copy')}
											aria-label={t('common.copy')}
									>
										{copiedUrl ? (
											<Check
												size={11}
												strokeWidth={2}
												className="text-ok"
											/>
										) : (
											<Copy size={11} strokeWidth={1.5} />
										)}
									</Button>
								</div>
								<div
									className={cn(
										"max-h-[100px] overflow-auto scrollbar-thin",
										"rounded-sm border border-border bg-bg-code",
										"px-3 py-2 font-mono text-[11px] text-fg-muted",
										"break-all select-all",
									)}
								>
									{dataUrl || t('common.empty')}
								</div>
							</div>
						</div>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

SvgPlaceholder.displayName = "SvgPlaceholder";

/* ═══════════════════════════════════════════════════════════════
   DimSlider — 宽 / 高滑块
   ═══════════════════════════════════════════════════════════════ */

interface DimSliderProps {
	id: string;
	label: string;
	value: number;
	onChange: (v: number) => void;
}

const DimSlider = ({ id, label, value, onChange }: DimSliderProps) => {
	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-baseline justify-between">
				<label
					htmlFor={id}
					className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
				>
					{label}
				</label>
				<span className="font-mono text-[11px] text-fg">
					{value}px{" "}
					<span className="text-fg-faint">
						({MIN_DIM}..{MAX_DIM})
					</span>
				</span>
			</div>
			<input
				id={id}
				type="range"
				min={MIN_DIM}
				max={MAX_DIM}
				step={8}
				value={value}
				onChange={(e) => onChange(Number(e.target.value))}
				className="w-full accent-accent"
				aria-label={label}
			/>
		</div>
	);
};

DimSlider.displayName = "DimSlider";

/* ═══════════════════════════════════════════════════════════════
   ColorField — 颜色选择器 + hex 文本输入并排
   ═══════════════════════════════════════════════════════════════ */

interface ColorFieldProps {
	label: string;
	value: string;
	onChange: (v: string) => void;
}

const ColorField = ({ label, value, onChange }: ColorFieldProps) => {
	return (
		<div className="flex flex-col gap-1">
			<span className="text-[10.5px] text-fg-faint">{label}</span>
			<div className="flex items-center gap-1.5">
				<input
					type="color"
					value={value}
					onChange={(e) => onChange(e.target.value)}
					className={cn(
						"h-[26px] w-[34px] shrink-0 cursor-pointer",
						"rounded-sm border border-border-strong bg-bg-input",
					)}
					aria-label={`${label} 颜色`}
				/>
				<Input
					value={value}
					onChange={(e) => onChange(e.target.value)}
					mono
					className="flex-1"
					aria-label={`${label} hex`}
				/>
			</div>
		</div>
	);
};

ColorField.displayName = "ColorField";
