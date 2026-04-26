import { useMemo, useState } from "react";
import { Copy, KeyRound, RotateCcw, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	StatusBadge,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard, byteLength } from "../../lib/toolkit";
import { hmacText, type HmacAlgo, type HmacEncoding } from "./lib";

/**
 * Hmac — HMAC 消息认证码工具页面
 *
 * 设计要点:
 * - 左侧: 文本输入区 (主消息) + 上方密钥输入框
 * - 右侧: 实时计算的 HMAC 输出, 一键复制
 * - 顶部 toolbar: 算法切换 (sha1/sha256/sha512) + 编码切换 (hex/base64)
 *
 * HMAC 同时需要 message 与 key, 所以左侧布局比 hash-text 多一行 key 输入,
 * 视觉上仍保持 IOSplit 的左输入 / 右输出节奏.
 */

const SAMPLE_INPUT = "what do ya want for nothing?";
const SAMPLE_KEY = "Jefe";

/** 算法显示名 */
const ALGO_OPTIONS: Array<{ label: string; value: HmacAlgo }> = [
	{ label: "SHA-1", value: "sha1" },
	{ label: "SHA-256", value: "sha256" },
	{ label: "SHA-512", value: "sha512" },
];

/** 编码下拉选项 */
const ENCODING_OPTIONS: Array<{ label: string; value: HmacEncoding }> = [
	{ label: "hex", value: "hex" },
	{ label: "base64", value: "base64" },
];

export const Hmac = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [key, setKey] = useState<string>(SAMPLE_KEY);
	const [algo, setAlgo] = useState<HmacAlgo>("sha256");
	const [encoding, setEncoding] = useState<HmacEncoding>("hex");
	const [copied, setCopied] = useState(false);

	/* 计算 HMAC — input / key / algo / encoding 任一变化即重算 */
	const result = useMemo(() => {
		// 空消息空 key 也是合法输入, hmac 库会正常返回
		try {
			return { ok: true as const, value: hmacText(input, key, algo, encoding) };
		} catch (err) {
			return {
				ok: false as const,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	}, [input, key, algo, encoding]);

	const inputBytes = useMemo(() => byteLength(input), [input]);
	const keyBytes = useMemo(() => byteLength(key), [key]);

	const handleCopy = async () => {
		if (!result.ok) return;
		const ok = await copyToClipboard(result.value);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1500);
		}
	};

	const handleClear = () => {
		setInput("");
		setKey("");
	};

	const handleSample = () => {
		setInput(SAMPLE_INPUT);
		setKey(SAMPLE_KEY);
	};

	return (
		<ToolLayout
			title={t("tools.hmac.name")}
			category={t("groups.crypto")}
			icon={<KeyRound size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					{/* 算法切换 */}
					<div
						className={cn(
							"inline-flex items-center gap-0",
							"rounded-sm border border-border bg-bg-hover",
							"p-0.5",
						)}
						role="tablist"
						aria-label={t("hmac.algorithmLabel")}
					>
						{ALGO_OPTIONS.map((opt) => {
							const active = opt.value === algo;
							return (
								<button
									key={opt.value}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => setAlgo(opt.value)}
									className={cn(
										"px-2.5 py-0.5 text-[11px] font-medium rounded-xs",
										"transition-colors duration-100",
										active
											? "bg-bg-raised text-fg shadow-sm"
											: "text-fg-muted hover:text-fg",
									)}
								>
									{opt.label}
								</button>
							);
						})}
					</div>

					{/* 编码切换 */}
					<div
						className={cn(
							"inline-flex items-center gap-0",
							"rounded-sm border border-border bg-bg-hover",
							"p-0.5",
						)}
						role="tablist"
						aria-label={t("hmac.encodingLabel")}
					>
						{ENCODING_OPTIONS.map((opt) => {
							const active = opt.value === encoding;
							return (
								<button
									key={opt.value}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => setEncoding(opt.value)}
									className={cn(
										"px-2.5 py-0.5 text-[11px] font-medium rounded-xs",
										"transition-colors duration-100",
										active
											? "bg-bg-raised text-fg shadow-sm"
											: "text-fg-muted hover:text-fg",
									)}
								>
									{opt.label}
								</button>
							);
						})}
					</div>

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					<Button
						variant="default"
						size="sm"
						leftIcon={<RotateCcw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("common.sample")}
					>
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
						title="message + key"
						lang="text"
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								msg {inputBytes} B · key {keyBytes} B
							</span>
						}
					>
						<div className="flex h-full flex-col">
							{/* 密钥输入框 — 顶部一行 */}
							<div
								className={cn(
									"flex items-center gap-2 px-3 py-2",
									"border-b border-border bg-bg-surface",
								)}
							>
								<label
									htmlFor="hmac-key"
									className="shrink-0 text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
								>
									{t("hmac.keyLabel")}
								</label>
								<Input
									id="hmac-key"
									value={key}
									onChange={(e) => setKey(e.target.value)}
									placeholder={t("hmac.keyPlaceholder")}
									mono
									className="flex-1"
									aria-label={t("hmac.keyLabel")}
								/>
							</div>
							{/* 消息输入区 */}
							<div className="min-h-0 flex-1">
								<CodeArea
									value={input}
									onChange={setInput}
									placeholder={t("hmac.messagePlaceholder")}
									aria-label={t("hmac.messageLabel")}
								/>
							</div>
						</div>
					</Panel>
				}
				right={
					<Panel
						title="hmac"
						lang={`${algo} · ${encoding}`}
						rightMeta={
							result.ok && result.value ? (
								<StatusBadge state="ok">{t("common.ok", "已计算")}</StatusBadge>
							) : !result.ok ? (
								<StatusBadge state="err">{t("common.error")}</StatusBadge>
							) : (
								<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
							)
						}
					>
						{result.ok ? (
							<pre
								className={cn(
									"scrollbar-thin h-full w-full overflow-auto",
									"bg-bg-code text-fg",
									"font-mono text-[13px] leading-[1.6]",
									"m-0 px-3 py-2",
									"whitespace-pre-wrap break-all",
								)}
							>
								{result.value || (
									<span className="text-fg-faint">{t("common.empty")}</span>
								)}
							</pre>
						) : (
							<div
								className={cn(
									"flex h-full items-start gap-2 px-4 py-4",
									"font-mono text-[12px] leading-[1.6] text-err",
								)}
							>
								{result.error}
							</div>
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

Hmac.displayName = "Hmac";
