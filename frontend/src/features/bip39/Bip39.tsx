import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, KeyRound, RefreshCw, Check, ShieldCheck, ShieldAlert } from "lucide-react";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import {
	generateMnemonic,
	validateMnemonic,
	mnemonicToEntropyHex,
	type WordCount,
} from "./lib";

/**
 * Bip39 — BIP39 助记词生成 / 验证页面
 *
 * 设计要点:
 * - 左侧: 单词数选择 (12/15/18/21/24) + 重新生成按钮 + 安全提示
 * - 右侧: 助记词卡片网格展示 + 验证状态 + 熵 (hex) 展示
 * - 同时提供"验证模式": 用户可粘贴外部助记词, 实时校验 + 显示熵
 */

/** 单词数选项 */
const WORD_COUNT_OPTIONS: WordCount[] = [12, 15, 18, 21, 24];

export const Bip39 = () => {
	const { t } = useTranslation();
	const [wordCount, setWordCount] = useState<WordCount>(12);
	const [mnemonic, setMnemonic] = useState<string>("");
	const [verifyInput, setVerifyInput] = useState<string>("");
	const [error, setError] = useState<string>("");
	const [copied, setCopied] = useState(false);
	const [copiedHex, setCopiedHex] = useState(false);

	/** 重新生成助记词 */
	const regenerate = useCallback(() => {
		setError("");
		try {
			setMnemonic(generateMnemonic(wordCount));
		} catch (err) {
			setMnemonic("");
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [wordCount]);

	useEffect(() => {
		regenerate();
	}, [regenerate]);

	/* 拆分为单词数组, 便于卡片网格渲染 */
	const words = mnemonic ? mnemonic.split(/\s+/) : [];

	/* 自动校验生成出来的助记词 (理论上必为 true, 仅作展示) */
	const ownValid = mnemonic ? validateMnemonic(mnemonic) : false;

	/* 熵 (hex) — 失败则置空 */
	const ownEntropy = (() => {
		if (!mnemonic) return "";
		try {
			return mnemonicToEntropyHex(mnemonic);
		} catch {
			return "";
		}
	})();

	/* 验证模式: 实时校验用户输入 */
	const verifyResult = (() => {
		if (!verifyInput.trim()) return null;
		const ok = validateMnemonic(verifyInput);
		if (!ok) return { ok: false as const };
		try {
			return {
				ok: true as const,
				entropy: mnemonicToEntropyHex(verifyInput),
				wordCount: verifyInput.trim().split(/\s+/).length,
			};
		} catch (err) {
			return {
				ok: false as const,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	})();

	const handleCopy = async () => {
		if (!mnemonic) return;
		const ok = await copyToClipboard(mnemonic);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleCopyHex = async () => {
		if (!ownEntropy) return;
		const ok = await copyToClipboard(ownEntropy);
		if (ok) {
			setCopiedHex(true);
			window.setTimeout(() => setCopiedHex(false), 1200);
		}
	};

	return (
		<ToolLayout
			title={t('tools.bip39.name')}
			category={t('groups.generator')}
			icon={<KeyRound size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
							onClick={regenerate}
							title={t('bip39.generateBtn')}
						>
							{t('bip39.generateBtn')}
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
						disabled={!mnemonic}
					>
						{copied ? t('common.copied') : t('common.copy')}
					</Button>
				</>
			}
		>
			<div className="grid flex-1 min-h-0 grid-cols-2">
				{/* ═══ 左: 表单 + 安全提示 + 验证 ═══ */}
				<Panel
					title="options"
					lang="config"
					className="border-r border-border"
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-5 px-4 py-4">
							{/* 单词数选择 */}
							<FormRow label={t('bip39.options.wordCount')}>
								<div className="grid grid-cols-5 gap-1.5">
									{WORD_COUNT_OPTIONS.map((opt) => {
										const active = opt === wordCount;
										return (
											<button
												key={opt}
												type="button"
												onClick={() => setWordCount(opt)}
												className={cn(
													"flex flex-col items-center gap-0.5 rounded-sm border",
													"px-2 py-1.5 transition-colors",
													active
														? "border-accent bg-accent-soft text-accent"
														: "border-border-strong bg-bg-raised text-fg-muted hover:bg-bg-hover",
												)}
											>
												<span className="font-mono text-[12px] font-medium">
													{opt}
												</span>
												<span className="text-[10px] text-fg-faint">
													{opt === 12 ? 128 : opt === 15 ? 160 : opt === 18 ? 192 : opt === 21 ? 224 : 256}b
												</span>
											</button>
										);
									})}
								</div>
							</FormRow>

							{/* 安全警告 */}
							<div
								className={cn(
									"flex items-start gap-2 rounded-sm",
									"border border-warn-soft bg-warn-soft/30",
									"px-3 py-2 text-[11.5px] text-warn leading-[1.6]",
								)}
							>
								<ShieldAlert
									size={14}
									strokeWidth={1.5}
									className="mt-0.5 shrink-0"
								/>
								<div>
									<div className="font-medium mb-0.5">安全提示</div>
									<div>
										助记词等同私钥. 切勿在联网设备保存截图, 切勿粘贴到任何网页表单.
										建议离线使用 + 物理介质 (纸 / 钢板) 备份.
									</div>
								</div>
							</div>

							{/* 验证模式 */}
							<FormRow
								label={t('bip39.verifyMode')}
								hint={t('bip39.verifyHint', '粘贴外部助记词以校验')}
							>
								<textarea
									value={verifyInput}
									onChange={(e) => setVerifyInput(e.target.value)}
									placeholder={t('bip39.verifyPlaceholder')}
									className={cn(
										"scrollbar-thin min-h-[60px] w-full resize-y",
										"rounded-sm border border-border-strong bg-bg-input",
										"px-2.5 py-2 font-mono text-[12px] text-fg",
										"placeholder:text-fg-faint",
										"focus:outline-2 focus:outline focus:outline-accent-line focus:-outline-offset-1",
										"focus:border-accent",
									)}
									aria-label={t('bip39.verifyPlaceholder')}
								/>
								{verifyResult && (
									<div
										className={cn(
											"mt-1.5 rounded-sm border px-2.5 py-1.5",
											"text-[11.5px] font-mono",
											verifyResult.ok
												? "border-ok-soft bg-ok-soft/30 text-ok"
												: "border-err-soft bg-err-soft/30 text-err",
										)}
									>
										{verifyResult.ok ? (
												<div className="flex flex-col gap-0.5">
													<div className="flex items-center gap-1.5">
														<ShieldCheck size={12} strokeWidth={1.5} />
														<span>{t('bip39.status.valid')} · {verifyResult.wordCount} {t('bip39.wordUnit', '词')}</span>
													</div>
													<div className="text-fg-muted break-all">
														{t('bip39.entropyLabel', '熵')}: {verifyResult.entropy}
													</div>
												</div>
											) : (
												<div className="flex items-center gap-1.5">
													<ShieldAlert size={12} strokeWidth={1.5} />
													<span>{t('bip39.status.invalid')}</span>
												</div>
											)}
									</div>
								)}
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

				{/* ═══ 右: 助记词卡片 + 熵 ═══ */}
				<Panel
					title="mnemonic"
					lang={`${words.length} ${t('bip39.wordUnit', '词')}`}
					rightMeta={
						mnemonic ? (
							ownValid ? (
								<StatusBadge state="ok">{t('bip39.status.valid')}</StatusBadge>
							) : (
								<StatusBadge state="err">{t('bip39.status.invalid')}</StatusBadge>
							)
						) : (
							<StatusBadge state="idle">{t('common.waitingInput', '等待')}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-4 px-4 py-4">
							{/* 助记词卡片网格 */}
							{words.length > 0 ? (
								<div className="grid grid-cols-3 gap-1.5">
									{words.map((word, i) => (
										<div
											key={`${i}-${word}`}
											className={cn(
												"flex items-center gap-2 rounded-sm border border-border bg-bg-raised",
												"px-2.5 py-1.5 select-all",
											)}
										>
											<span className="font-mono text-[10.5px] text-fg-faint w-[18px] text-right">
												{i + 1}
											</span>
											<span className="font-mono text-[12.5px] text-fg flex-1">
												{word}
											</span>
										</div>
									))}
								</div>
							) : (
								<div className="text-[12px] text-fg-faint">{t('common.waitingInput')}</div>
							)}

							{/* 熵 hex */}
							{ownEntropy && (
								<div className="flex flex-col gap-1.5">
									<div className="flex items-center justify-between">
										<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
											熵 (hex)
										</span>
										<Button
											variant="ghost"
											size="icon-sm"
											onClick={handleCopyHex}
											title={t('common.copy')}
											aria-label={t('common.copy')}
										>
											{copiedHex ? (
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
											"rounded-sm border border-border bg-bg-code",
											"px-3 py-2 font-mono text-[12px] text-fg",
											"break-all select-all",
										)}
									>
										{ownEntropy}
									</div>
									<span className="text-[10.5px] text-fg-faint">
										{ownEntropy.length / 2} {t('bip39.byteUnit', '字节')} · {ownEntropy.length * 4} bit
									</span>
								</div>
							)}
						</div>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

Bip39.displayName = "Bip39";
