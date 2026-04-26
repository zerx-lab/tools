import { useCallback, useEffect, useState } from "react";
import { Copy, KeyRound, RefreshCw, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	Panel,
	StatusBadge,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { generateToken, tokenAlphabet, type TokenOpts } from "./lib";

/**
 * TokenGenerator — 随机 token / 密码生成器页面
 *
 * 设计要点:
 * - 左侧: 表单 (长度滑块 + 字符集复选框 + 自定义字符)
 * - 右侧: 大字号显示 token + 重新生成 + 复制
 * - 任何参数变化时自动重新生成一次, 用户也可手动点 "重新生成"
 *
 * 注意: 字符集全部禁用 (含 custom 为空) 时, 库会抛错;
 * 这里在 UI 层捕获并展示中文友好提示, 而不让异常冒泡.
 */

/* 默认表单值 — 给一个常见的 32 字符强 token 作为初始展示 */
const DEFAULT_OPTS: TokenOpts = {
	length: 32,
	lower: true,
	upper: true,
	digits: true,
	symbols: false,
	custom: "",
};

/** 长度滑块的取值范围 (UI 限制, 库本身允许任意正整数) */
const MIN_LENGTH = 1;
const MAX_LENGTH = 128;

export const TokenGenerator = () => {
	const { t } = useTranslation();
	const [opts, setOpts] = useState<TokenOpts>(DEFAULT_OPTS);
	const [token, setToken] = useState<string>("");
	const [error, setError] = useState<string>("");
	const [copied, setCopied] = useState(false);

	/* 当前字母表 — 用于 UI 显示 "字符集大小: N" */
	const alphabetSize = tokenAlphabet({
		lower: opts.lower,
		upper: opts.upper,
		digits: opts.digits,
		symbols: opts.symbols,
		custom: opts.custom,
	}).length;

	/**
	 * 重新生成 token
	 */
	const regenerate = useCallback(() => {
		setError("");
		try {
			setToken(generateToken(opts));
		} catch (err) {
			setToken("");
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [opts]);

	/* 参数变化时自动重生成 */
	useEffect(() => {
		regenerate();
	}, [regenerate]);

	const handleCopy = async () => {
		if (!token) return;
		const ok = await copyToClipboard(token);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1500);
		}
	};

	const handleReset = () => setOpts(DEFAULT_OPTS);

	/* 单字段更新 helper */
	const updateOpt = <K extends keyof TokenOpts>(
		key: K,
		value: TokenOpts[K],
	) => {
		setOpts((prev) => ({ ...prev, [key]: value }));
	};

	return (
		<ToolLayout
			title={t("tools.token-generator.name")}
			category={t("groups.crypto")}
			icon={<KeyRound size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						onClick={handleReset}
						title={t("common.reset")}
					>
						{t("common.reset")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={regenerate}
						title={t("tokenGenerator.generateBtn")}
					>
						{t("tokenGenerator.generateBtn")}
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
						disabled={!token}
					>
						{copied ? t("common.copied") : t("common.copy")}
					</Button>
				</>
			}
		>
			<div className="grid flex-1 min-h-0 grid-cols-2">
				{/* ═══ 左: 参数表单 ═══ */}
				<Panel
					title="options"
					lang="config"
					className="border-r border-border"
					rightMeta={
						<span className="font-mono text-[10.5px] text-fg-muted">
							{t("tokenGenerator.options.symbols", "字符集")} {alphabetSize}
						</span>
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-5 px-4 py-4">
							{/* 长度滑块 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="token-length"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t("tokenGenerator.options.length")}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{opts.length}{" "}
										<span className="text-fg-faint">
											({MIN_LENGTH}..{MAX_LENGTH})
										</span>
									</span>
								</div>
								<input
									id="token-length"
									type="range"
									min={MIN_LENGTH}
									max={MAX_LENGTH}
									step={1}
									value={opts.length}
									onChange={(e) =>
										updateOpt("length", Number(e.target.value))
									}
									className="w-full accent-accent"
									aria-label={t("tokenGenerator.options.length")}
								/>
							</div>

							{/* 字符集复选框 */}
							<div className="flex flex-col gap-2">
								<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
									{t("tokenGenerator.options.symbols", "字符集")}
								</span>
								<div className="grid grid-cols-2 gap-1.5">
									<CharsetCheckbox
										label={t("tokenGenerator.options.lowercase") + " a-z"}
										hint="26"
										checked={!!opts.lower}
										onChange={(v) => updateOpt("lower", v)}
									/>
									<CharsetCheckbox
										label={t("tokenGenerator.options.uppercase") + " A-Z"}
										hint="26"
										checked={!!opts.upper}
										onChange={(v) => updateOpt("upper", v)}
									/>
									<CharsetCheckbox
										label={t("tokenGenerator.options.numbers") + " 0-9"}
										hint="10"
										checked={!!opts.digits}
										onChange={(v) => updateOpt("digits", v)}
									/>
									<CharsetCheckbox
										label={t("tokenGenerator.options.symbols") + " !..~"}
										hint="32"
										checked={!!opts.symbols}
										onChange={(v) => updateOpt("symbols", v)}
									/>
								</div>
							</div>

							{/* 自定义字符 */}
							<div className="flex flex-col gap-1.5">
								<label
									htmlFor="token-custom"
									className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
								>
									{t("tokenGenerator.options.symbols", "自定义字符")}
								</label>
								<Input
									id="token-custom"
									value={opts.custom ?? ""}
									onChange={(e) => updateOpt("custom", e.target.value)}
									placeholder={t(
										"tokenGenerator.customPlaceholder",
										"额外追加的字符 (与上面字符集求并集, 自动去重)",
									)}
									mono
									aria-label={t("tokenGenerator.options.symbols", "自定义字符集")}
								/>
								<span className="text-[10.5px] text-fg-faint">
									{t(
										"tokenGenerator.customHint",
										"例如填入",
									)}{" "}
									<code className="font-mono">-_</code>{" "}
									{t(
										"tokenGenerator.customHint2",
										"即可生成 URL 安全 token",
									)}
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

				{/* ═══ 右: token 输出 ═══ */}
				<Panel
					title="token"
					lang={`${opts.length} chars`}
					rightMeta={
						token ? (
							<StatusBadge state="ok">{t("common.generate", "已生成")}</StatusBadge>
						) : error ? (
							<StatusBadge state="err">{t("common.error")}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex h-full flex-col gap-3 px-4 py-4">
							{/* 大字号 token 显示区 */}
							<div
								className={cn(
									"flex-1 min-h-[120px] rounded-sm",
									"border border-border bg-bg-code",
									"px-4 py-3",
									"font-mono text-[15px] leading-[1.7] text-fg",
									"break-all whitespace-pre-wrap",
									"select-all",
								)}
								aria-label={t("tokenGenerator.outputPanel", "生成的 token")}
							>
								{token || (
									<span className="text-fg-faint text-[13px]">
										{error
											? t("tokenGenerator.invalidParams", "(参数无效, 无法生成)")
											: t("common.loading", "(生成中…)")}
									</span>
								)}
							</div>

							{/* 元信息 */}
							<div
								className={cn(
									"flex items-center gap-3 rounded-sm",
									"border border-border bg-bg-raised",
									"px-3 py-2",
									"font-mono text-[11px] text-fg-muted",
								)}
							>
								<span>
									{t("tokenGenerator.options.length")}{" "}
									<span className="text-fg">{token.length}</span>
								</span>
								<span className="text-fg-faint">·</span>
								<span>
									{t("tokenGenerator.options.symbols", "字符集")}{" "}
									<span className="text-fg">{alphabetSize}</span>
								</span>
								<span className="text-fg-faint">·</span>
								<span>
									{t("tokenGenerator.entropy", "熵")} ≈{" "}
									<span className="text-fg">
										{alphabetSize > 1
											? (
													opts.length * Math.log2(alphabetSize)
												).toFixed(1)
											: "0.0"}{" "}
										bits
									</span>
								</span>
							</div>
						</div>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

TokenGenerator.displayName = "TokenGenerator";

/* ═══════════════════════════════════════════════════════════════
   CharsetCheckbox — 字符集复选框 (单行)
   ═══════════════════════════════════════════════════════════════ */

interface CharsetCheckboxProps {
	label: string;
	hint?: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}

/**
 * 字符集开关 — label 在左, 字符数 hint 在右, 复选框居前
 */
const CharsetCheckbox = ({
	label,
	hint,
	checked,
	onChange,
}: CharsetCheckboxProps) => {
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

CharsetCheckbox.displayName = "CharsetCheckbox";
