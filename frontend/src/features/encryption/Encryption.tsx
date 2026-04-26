import { useState } from "react";
import { Copy, Lock, Unlock, RotateCcw, Check, X, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	Panel,
	StatusBadge,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { encryptText, decryptText } from "./lib";

/**
 * Encryption — AES-GCM 文本加解密工具页面
 *
 * 设计要点:
 * - 顶部 toolbar: tab 切换 "加密 / 解密" 两种模式
 * - 加密模式: 明文 textarea + 密码 input → "加密" → 输出 base64 密文
 * - 解密模式: base64 密文 textarea + 密码 input → "解密" → 输出明文
 * - 密码框统一使用 type=password (可选 reveal 切换)
 * - 异步执行 (PBKDF2 100k 次约 50-100ms), 按钮显示 loading 文案
 *
 * 安全提示:
 * - 全部加解密在浏览器本地完成 (Web Crypto subtle), 密码与明文不会上传
 * - 解密失败统一报 "密码错误或数据已损坏", 与 lib 行为一致
 */

type Mode = "encrypt" | "decrypt";

/* ═══════════════════════════════════════════════════════════════
   公共: tab 切换器
   ═══════════════════════════════════════════════════════════════ */

interface ModeTabsProps {
	mode: Mode;
	onChange: (mode: Mode) => void;
}

const ModeTabs = ({ mode, onChange }: ModeTabsProps) => {
	const { t } = useTranslation();
	const options: Array<{ label: string; value: Mode }> = [
		{ label: t("encryption.mode.encrypt"), value: "encrypt" },
		{ label: t("encryption.mode.decrypt"), value: "decrypt" },
	];
	return (
		<div
			className={cn(
				"inline-flex items-center gap-0",
				"rounded-sm border border-border bg-bg-hover",
				"p-0.5",
			)}
			role="tablist"
			aria-label={t("encryption.algorithmLabel", "加解密模式")}
		>
			{options.map((opt) => {
				const active = opt.value === mode;
				return (
					<button
						key={opt.value}
						type="button"
						role="tab"
						aria-selected={active}
						onClick={() => onChange(opt.value)}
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
	);
};

/* ═══════════════════════════════════════════════════════════════
   主组件
   ═══════════════════════════════════════════════════════════════ */

export const Encryption = () => {
	const { t } = useTranslation();
	const [mode, setMode] = useState<Mode>("encrypt");

	/* ─── 加密态 ─── */
	const [plain, setPlain] = useState<string>("");
	const [encPwd, setEncPwd] = useState<string>("");
	const [cipherOut, setCipherOut] = useState<string>("");
	const [encError, setEncError] = useState<string>("");
	const [encrypting, setEncrypting] = useState(false);
	const [copiedCipher, setCopiedCipher] = useState(false);

	/* ─── 解密态 ─── */
	const [cipher, setCipher] = useState<string>("");
	const [decPwd, setDecPwd] = useState<string>("");
	const [plainOut, setPlainOut] = useState<string>("");
	const [decError, setDecError] = useState<string>("");
	const [decrypting, setDecrypting] = useState(false);
	const [copiedPlain, setCopiedPlain] = useState(false);

	/* ─── 加密操作 ─── */
	const handleEncrypt = async () => {
		setEncError("");
		setCipherOut("");
		if (!plain) {
			setEncError(t("encryption.inputPlaceholder", "请输入待加密的明文"));
			return;
		}
		if (!encPwd) {
			setEncError(t("encryption.keyRequired", "请输入加密密码"));
			return;
		}
		setEncrypting(true);
		try {
			const out = await encryptText(plain, encPwd);
			setCipherOut(out);
		} catch (err) {
			setEncError(err instanceof Error ? err.message : String(err));
		} finally {
			setEncrypting(false);
		}
	};

	const handleCopyCipher = async () => {
		if (!cipherOut) return;
		const ok = await copyToClipboard(cipherOut);
		if (ok) {
			setCopiedCipher(true);
			window.setTimeout(() => setCopiedCipher(false), 1500);
		}
	};

	const handleClearEncrypt = () => {
		setPlain("");
		setEncPwd("");
		setCipherOut("");
		setEncError("");
	};

	/* ─── 解密操作 ─── */
	const handleDecrypt = async () => {
		setDecError("");
		setPlainOut("");
		if (!cipher.trim()) {
			setDecError(t("encryption.cipherRequired", "请输入待解密的 base64 密文"));
			return;
		}
		if (!decPwd) {
			setDecError(t("encryption.decKeyRequired", "请输入解密密码"));
			return;
		}
		setDecrypting(true);
		try {
			const out = await decryptText(cipher.trim(), decPwd);
			setPlainOut(out);
		} catch (err) {
			setDecError(err instanceof Error ? err.message : String(err));
		} finally {
			setDecrypting(false);
		}
	};

	const handleCopyPlain = async () => {
		if (!plainOut) return;
		const ok = await copyToClipboard(plainOut);
		if (ok) {
			setCopiedPlain(true);
			window.setTimeout(() => setCopiedPlain(false), 1500);
		}
	};

	const handleClearDecrypt = () => {
		setCipher("");
		setDecPwd("");
		setPlainOut("");
		setDecError("");
	};

	/* ─── 示例 / 桥接 ─── */
	const handleSample = () => {
		if (mode === "encrypt") {
			setPlain("Hello, ZTool 加密测试 🔐");
			setEncPwd("demo-password");
		} else {
			setDecError(
				t(
					"encryption.sampleHint",
					'请先在"加密"模式下生成密文，再切回"解密"校验',
				),
			);
		}
	};

	/** 把当前加密结果推到解密侧的输入框 */
	const handlePushToDecrypt = () => {
		if (!cipherOut) return;
		setCipher(cipherOut);
		setDecPwd(encPwd);
		setMode("decrypt");
	};

	return (
		<ToolLayout
			title={t("tools.encryption.name")}
			category={t("groups.crypto")}
			icon={<ShieldCheck size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<ModeTabs mode={mode} onChange={setMode} />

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
					<Button
						variant="default"
						size="sm"
						onClick={
							mode === "encrypt" ? handleClearEncrypt : handleClearDecrypt
						}
					>
						{t("common.clear")}
					</Button>
					{mode === "encrypt" ? (
						<Button
							variant="primary"
							size="sm"
							leftIcon={<Lock size={11} strokeWidth={1.5} />}
							onClick={handleEncrypt}
							disabled={encrypting || !plain || !encPwd}
						>
							{encrypting ? t("common.loading") : t("encryption.mode.encrypt")}
						</Button>
					) : (
						<Button
							variant="primary"
							size="sm"
							leftIcon={<Unlock size={11} strokeWidth={1.5} />}
							onClick={handleDecrypt}
							disabled={decrypting || !cipher.trim() || !decPwd}
						>
							{decrypting ? t("common.loading") : t("encryption.mode.decrypt")}
						</Button>
					)}
				</>
			}
		>
			{mode === "encrypt" ? (
				/* ═══════ 加密模式 ═══════ */
				<div className="grid flex-1 min-h-0 grid-cols-2">
					{/* 左: 明文输入 + 密码 */}
					<Panel
						title="plaintext"
						lang="UTF-8"
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{plain.length} {t("common.charCount", "字符")}
							</span>
						}
					>
						<div className="flex h-full flex-col">
							<div className="min-h-0 flex-1">
								<textarea
									value={plain}
									onChange={(e) => setPlain(e.target.value)}
									spellCheck={false}
									placeholder={t("encryption.inputPlaceholder")}
									aria-label={t("encryption.inputPanel", "待加密明文")}
									className={cn(
										"scrollbar-thin h-full w-full resize-none",
										"bg-bg-code text-fg",
										"font-mono text-[12.5px] leading-[1.6]",
										"px-3 py-2",
										"border-0 outline-none",
										"placeholder:text-fg-faint",
									)}
								/>
							</div>
							{/* 密码输入栏 */}
							<div
								className={cn(
									"flex items-center gap-2 px-3 py-2",
									"border-t border-border bg-bg-surface",
								)}
							>
								<label
									htmlFor="enc-pwd"
									className="shrink-0 text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
								>
									{t("encryption.keyLabel")}
								</label>
								<Input
									id="enc-pwd"
									type="password"
									value={encPwd}
									onChange={(e) => setEncPwd(e.target.value)}
									placeholder={t("encryption.keyPlaceholder")}
									mono
									className="flex-1"
									aria-label={t("encryption.keyLabel")}
								/>
							</div>
						</div>
					</Panel>

					{/* 右: 密文输出 */}
					<Panel
						title="ciphertext"
						lang="base64 (salt + iv + cipher)"
						rightMeta={
							cipherOut ? (
								<StatusBadge state="ok">{t("encryption.status.encrypted")}</StatusBadge>
							) : encError ? (
								<StatusBadge state="err">{t("encryption.status.error")}</StatusBadge>
							) : encrypting ? (
								<StatusBadge state="warn">{t("common.loading")}</StatusBadge>
							) : (
								<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
							)
						}
					>
						<div className="scrollbar-thin h-full overflow-auto">
							<div className="flex h-full flex-col gap-3 px-4 py-4">
								{/* 错误提示 */}
								{encError && (
									<div
										className={cn(
											"flex items-start gap-2 rounded-sm",
											"border border-err-soft bg-err-soft/30",
											"px-3 py-2 text-[12px] text-err",
										)}
									>
										<X size={12} strokeWidth={2} className="mt-0.5 shrink-0" />
										<span>{encError}</span>
									</div>
								)}

								{/* 操作行 */}
								<div className="flex items-center gap-2">
									<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
										{t("common.output", "输出")}
									</span>
									<span className="flex-1" />
									<Button
										variant="ghost"
										size="sm"
										onClick={handlePushToDecrypt}
										disabled={!cipherOut}
										title={t("encryption.pushToDecrypt", "把密文与密码填入解密栏")}
									>
										→ {t("encryption.mode.decrypt")}
									</Button>
									<Button
										variant="ghost"
										size="sm"
										leftIcon={
											copiedCipher ? (
												<Check size={11} strokeWidth={2} />
											) : (
												<Copy size={11} strokeWidth={1.5} />
											)
										}
										onClick={handleCopyCipher}
										disabled={!cipherOut}
									>
										{copiedCipher ? t("common.copied") : t("common.copy")}
									</Button>
								</div>

								{/* 密文展示区 */}
								<pre
									className={cn(
										"scrollbar-thin flex-1 overflow-auto",
										"min-h-[120px] rounded-sm",
										"border border-border bg-bg-code",
										"px-3 py-2",
										"font-mono text-[12.5px] leading-[1.6] text-fg",
										"whitespace-pre-wrap break-all",
									)}
								>
									{cipherOut || (
										<span className="text-fg-faint">
											{encrypting
												? t("common.loading")
												: t(
														"encryption.encryptHint",
														'点击"加密"按钮后此处显示 base64 密文',
													)}
										</span>
									)}
								</pre>

								{/* 算法说明 */}
								<div
									className={cn(
										"rounded-sm border border-border bg-bg-raised",
										"px-3 py-2 text-[11px] leading-[1.6] text-fg-muted",
									)}
								>
									<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
										{t("encryption.algorithmLabel", "算法说明")}
									</div>
									<ul className="list-disc pl-4 space-y-0.5">
										<li>AES-GCM-256 (AEAD), IV 12 字节随机</li>
										<li>PBKDF2-SHA256, 100,000 次迭代, 16 字节随机 salt</li>
										<li>同明文 + 同密码两次加密结果不同 (salt/IV 随机)</li>
										<li>全部计算在本地浏览器完成, 不上传任何数据</li>
									</ul>
								</div>
							</div>
						</div>
					</Panel>
				</div>
			) : (
				/* ═══════ 解密模式 ═══════ */
				<div className="grid flex-1 min-h-0 grid-cols-2">
					{/* 左: 密文 + 密码 */}
					<Panel
						title="ciphertext"
						lang="base64"
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{cipher.length} {t("common.charCount", "字符")}
							</span>
						}
					>
						<div className="flex h-full flex-col">
							<div className="min-h-0 flex-1">
								<textarea
									value={cipher}
									onChange={(e) => setCipher(e.target.value)}
									spellCheck={false}
									placeholder={t("encryption.cipherPlaceholder")}
									aria-label={t("encryption.outputPanel", "待解密 base64 密文")}
									className={cn(
										"scrollbar-thin h-full w-full resize-none",
										"bg-bg-code text-fg",
										"font-mono text-[12.5px] leading-[1.6]",
										"px-3 py-2",
										"border-0 outline-none",
										"placeholder:text-fg-faint",
										"break-all",
									)}
								/>
							</div>
							{/* 密码输入栏 */}
							<div
								className={cn(
									"flex items-center gap-2 px-3 py-2",
									"border-t border-border bg-bg-surface",
								)}
							>
								<label
									htmlFor="dec-pwd"
									className="shrink-0 text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
								>
									{t("encryption.keyLabel")}
								</label>
								<Input
									id="dec-pwd"
									type="password"
									value={decPwd}
									onChange={(e) => setDecPwd(e.target.value)}
									placeholder={t("encryption.keyPlaceholder")}
									mono
									className="flex-1"
									aria-label={t("encryption.keyLabel")}
								/>
							</div>
						</div>
					</Panel>

					{/* 右: 明文输出 */}
					<Panel
						title="plaintext"
						lang="UTF-8"
						rightMeta={
							plainOut ? (
								<StatusBadge state="ok">{t("encryption.status.decrypted")}</StatusBadge>
							) : decError ? (
								<StatusBadge state="err">{t("encryption.status.error")}</StatusBadge>
							) : decrypting ? (
								<StatusBadge state="warn">{t("common.loading")}</StatusBadge>
							) : (
								<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
							)
						}
					>
						<div className="scrollbar-thin h-full overflow-auto">
							<div className="flex h-full flex-col gap-3 px-4 py-4">
								{/* 错误提示 */}
								{decError && (
									<div
										className={cn(
											"flex items-start gap-2 rounded-sm",
											"border border-err-soft bg-err-soft/30",
											"px-3 py-2 text-[12px] text-err",
										)}
									>
										<X size={12} strokeWidth={2} className="mt-0.5 shrink-0" />
										<span>{decError}</span>
									</div>
								)}

								{/* 操作行 */}
								<div className="flex items-center gap-2">
									<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
										{t("common.output", "输出")}
									</span>
									<span className="flex-1" />
									<Button
										variant="ghost"
										size="sm"
										leftIcon={
											copiedPlain ? (
												<Check size={11} strokeWidth={2} />
											) : (
												<Copy size={11} strokeWidth={1.5} />
											)
										}
										onClick={handleCopyPlain}
										disabled={!plainOut}
									>
										{copiedPlain ? t("common.copied") : t("common.copy")}
									</Button>
								</div>

								{/* 明文展示区 */}
								<pre
									className={cn(
										"scrollbar-thin flex-1 overflow-auto",
										"min-h-[120px] rounded-sm",
										"border border-border bg-bg-code",
										"px-3 py-2",
										"font-mono text-[12.5px] leading-[1.6] text-fg",
										"whitespace-pre-wrap break-words",
									)}
								>
									{plainOut || (
										<span className="text-fg-faint">
											{decrypting
												? t("common.loading")
												: t(
														"encryption.decryptHint",
														'点击"解密"按钮后此处显示原始明文',
													)}
										</span>
									)}
								</pre>

								{/* 解密说明 */}
								<div
									className={cn(
										"rounded-sm border border-border bg-bg-raised",
										"px-3 py-2 text-[11px] leading-[1.6] text-fg-muted",
									)}
								>
									<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
										{t("encryption.decryptNote", "解密说明")}
									</div>
									<ul className="list-disc pl-4 space-y-0.5">
										<li>密文必须为 encryptText 的完整输出 (base64)</li>
										<li>密码错误 / 数据被篡改会触发 GCM 标签校验失败</li>
										<li>失败统一报 "密码错误或数据已损坏", 不暴露具体原因</li>
									</ul>
								</div>
							</div>
						</div>
					</Panel>
				</div>
			)}
		</ToolLayout>
	);
};

Encryption.displayName = "Encryption";
