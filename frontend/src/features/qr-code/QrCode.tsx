import { useCallback, useEffect, useState } from "react";
import { Copy, QrCode as QrCodeIcon, RefreshCw, Check, Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { generateQrDataUrl, generateQrSvg, type QrLevel } from "./lib";

/**
 * QrCode — QR 码生成器页面
 *
 * 设计要点:
 * - 左侧: 文本输入 + 纠错级别 + 尺寸 + 边距 + 颜色
 * - 右侧: 实时预览 PNG 大图, 下方两个按钮: 下载 PNG / 下载 SVG
 * - 文本变化时异步重生 dataURL, 用 useEffect 串联
 * - 失败 (例如空文本) 时展示中文友好错误
 */

const SAMPLE_TEXT = "https://github.com";

/** 纠错级别选项 */
const LEVEL_OPTIONS: Array<{ label: string; value: QrLevel; hint: string }> = [
	{ label: "L", value: "L", hint: "~7%" },
	{ label: "M", value: "M", hint: "~15%" },
	{ label: "Q", value: "Q", hint: "~25%" },
	{ label: "H", value: "H", hint: "~30%" },
];

/** 尺寸滑块取值范围 */
const MIN_SIZE = 128;
const MAX_SIZE = 1024;

/** 边距滑块取值范围 */
const MIN_MARGIN = 0;
const MAX_MARGIN = 8;

export const QrCode = () => {
	const { t } = useTranslation();
	const [text, setText] = useState<string>(SAMPLE_TEXT);
	const [level, setLevel] = useState<QrLevel>("M");
	const [size, setSize] = useState<number>(256);
	const [margin, setMargin] = useState<number>(2);
	const [foreground, setForeground] = useState<string>("#000000");
	const [background, setBackground] = useState<string>("#ffffff");
	const [dataUrl, setDataUrl] = useState<string>("");
	const [error, setError] = useState<string>("");
	const [copied, setCopied] = useState(false);

	/** 重新生成 — 异步, 任何依赖变化都触发 */
	const regenerate = useCallback(async () => {
		setError("");
		if (!text) {
			setDataUrl("");
			return;
		}
		try {
			const url = await generateQrDataUrl(text, {
				level,
				size,
				margin,
				foreground,
				background,
			});
			setDataUrl(url);
		} catch (err) {
			setDataUrl("");
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [text, level, size, margin, foreground, background]);

	useEffect(() => {
		void regenerate();
	}, [regenerate]);

	const handleCopy = async () => {
		if (!dataUrl) return;
		const ok = await copyToClipboard(dataUrl);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	/**
	 * 触发 PNG 下载 — 直接用 dataURL 作为 href, 浏览器自动解码
	 */
	const handleDownloadPng = () => {
		if (!dataUrl) return;
		const a = document.createElement("a");
		a.href = dataUrl;
		a.download = "qrcode.png";
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	};

	/**
	 * 触发 SVG 下载 — 重新调用 generateQrSvg, 走 Blob 下载
	 */
	const handleDownloadSvg = async () => {
		if (!text) return;
		try {
			const svg = await generateQrSvg(text, {
				level,
				size,
				margin,
				foreground,
				background,
			});
			const blob = new Blob([svg], { type: "image/svg+xml" });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = "qrcode.svg";
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			setTimeout(() => URL.revokeObjectURL(url), 0);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	};

	return (
		<ToolLayout
			title={t('tools.qr-code.name')}
			category={t('groups.generator')}
			icon={<QrCodeIcon size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={() => void regenerate()}
						title={t('common.generate')}
					>
						{t('common.generate')}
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
						disabled={!dataUrl}
					>
						{copied ? t('common.copied') : t('common.copy')}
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
							{/* 文本输入 */}
							<FormRow label={t('qrCode.inputLabel')}>
								<textarea
									value={text}
									onChange={(e) => setText(e.target.value)}
									placeholder={t('qrCode.inputPlaceholder')}
									className={cn(
										"scrollbar-thin min-h-[80px] w-full resize-y",
										"rounded-sm border border-border-strong bg-bg-input",
										"px-2.5 py-2 font-mono text-[12px] text-fg",
										"placeholder:text-fg-faint",
										"focus:outline-2 focus:outline focus:outline-accent-line focus:-outline-offset-1",
										"focus:border-accent",
									)}
									aria-label={t('qrCode.inputLabel')}
								/>
							</FormRow>

							{/* 纠错级别 */}
							<FormRow label={t('qrCode.options.errorLevel')}>
								<div className="grid grid-cols-4 gap-1.5">
									{LEVEL_OPTIONS.map((opt) => {
										const active = opt.value === level;
										return (
											<button
												key={opt.value}
												type="button"
												onClick={() => setLevel(opt.value)}
												className={cn(
													"flex flex-col items-center gap-0.5 rounded-sm border",
													"px-2 py-1.5 transition-colors",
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

							{/* 尺寸 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="qr-size"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t('qrCode.options.size')}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{size}px
									</span>
								</div>
								<input
									id="qr-size"
									type="range"
									min={MIN_SIZE}
									max={MAX_SIZE}
									step={32}
									value={size}
									onChange={(e) => setSize(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label={t('qrCode.options.size')}
								/>
							</div>

							{/* 边距 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="qr-margin"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t('qrCode.options.margin', '边距')}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{margin} {t('qrCode.marginUnit', '模块')}
									</span>
								</div>
								<input
									id="qr-margin"
									type="range"
									min={MIN_MARGIN}
									max={MAX_MARGIN}
									step={1}
									value={margin}
									onChange={(e) => setMargin(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label={t('qrCode.options.margin', '边距')}
								/>
							</div>

							{/* 颜色 */}
							<FormRow label={t('qrCode.options.color', '颜色')}>
								<div className="grid grid-cols-2 gap-2">
									<ColorField
										label={t('qrCode.foreground', '前景')}
										value={foreground}
										onChange={setForeground}
									/>
									<ColorField
										label={t('qrCode.background', '背景')}
										value={background}
										onChange={setBackground}
									/>
								</div>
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
						</div>
					</div>
				</Panel>

				{/* ═══ 右: 预览 ═══ */}
				<Panel
					title="preview"
					lang="image/png"
					rightMeta={
						dataUrl ? (
							<StatusBadge state="ok">{t('common.ok', '已生成')}</StatusBadge>
						) : error ? (
							<StatusBadge state="err">{t('common.error')}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t('common.waitingInput')}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex h-full flex-col items-center justify-center gap-4 px-4 py-6">
							{dataUrl ? (
								<>
									<div
										className={cn(
											"rounded-sm border border-border bg-bg-raised",
											"p-3 shadow-sm",
										)}
									>
										<img
											src={dataUrl}
											alt={t('tools.qr-code.name')}
											className="block max-w-full"
											style={{ width: Math.min(size, 320) }}
										/>
									</div>
									<div className="flex items-center gap-2">
										<Button
											variant="default"
											size="sm"
											leftIcon={<Download size={11} strokeWidth={1.5} />}
											onClick={handleDownloadPng}
										>
											{t('qrCode.downloadBtn')} PNG
										</Button>
										<Button
											variant="default"
											size="sm"
											leftIcon={<Download size={11} strokeWidth={1.5} />}
											onClick={() => void handleDownloadSvg()}
										>
											{t('qrCode.downloadBtn')} SVG
										</Button>
									</div>
								</>
							) : (
								<div className="text-[12px] text-fg-faint">
									{error
										? t('qrCode.generateFailed', '(生成失败)')
										: t('common.waitingInput')}
								</div>
							)}
						</div>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

QrCode.displayName = "QrCode";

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
					aria-label={`${label} color`}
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
