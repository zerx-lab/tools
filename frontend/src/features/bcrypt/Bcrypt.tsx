import { useMemo, useState } from "react";
import { Copy, Lock, RotateCcw, Check, Shield, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	Panel,
	StatusBadge,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import {
	bcryptHash,
	bcryptVerify,
	isValidBcryptHash,
	BCRYPT_MIN_COST,
	BCRYPT_MAX_COST,
	BCRYPT_DEFAULT_COST,
} from "./lib";

type Mode = "hash" | "verify";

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
		{ label: t("bcrypt.mode.hash"), value: "hash" },
		{ label: t("bcrypt.mode.verify"), value: "verify" },
	];
	return (
		<div
			className={cn(
				"inline-flex items-center gap-0",
				"rounded-sm border border-border bg-bg-hover",
				"p-0.5",
			)}
			role="tablist"
			aria-label={t("bcrypt.modeAriaLabel")}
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

export const Bcrypt = () => {
	const { t } = useTranslation();
	const [mode, setMode] = useState<Mode>("hash");

	/* ─── 哈希模式状态 ─── */
	const [password, setPassword] = useState<string>("");
	const [cost, setCost] = useState<number>(BCRYPT_DEFAULT_COST);
	const [hashResult, setHashResult] = useState<string>("");
	const [hashError, setHashError] = useState<string>("");
	const [hashing, setHashing] = useState(false);
	const [copiedHash, setCopiedHash] = useState(false);

	/* ─── 校验模式状态 ─── */
	const [verifyPwd, setVerifyPwd] = useState<string>("");
	const [verifyHash, setVerifyHash] = useState<string>("");
	const [verifyResult, setVerifyResult] = useState<
		"idle" | "ok" | "err" | "checking"
	>("idle");
	const [verifyError, setVerifyError] = useState<string>("");

	/* 校验模式下, 哈希格式预检 (实时反馈) */
	const verifyHashValid = useMemo(
		() => verifyHash.trim() === "" || isValidBcryptHash(verifyHash.trim()),
		[verifyHash],
	);

	/* ─── 哈希操作 ─── */
	const handleHash = async () => {
		setHashError("");
		setHashResult("");
		if (!password) {
			setHashError(t("bcrypt.error.emptyPassword"));
			return;
		}
		setHashing(true);
		try {
			const h = await bcryptHash(password, cost);
			setHashResult(h);
		} catch (err) {
			setHashError(err instanceof Error ? err.message : String(err));
		} finally {
			setHashing(false);
		}
	};

	const handleCopyHash = async () => {
		if (!hashResult) return;
		const ok = await copyToClipboard(hashResult);
		if (ok) {
			setCopiedHash(true);
			window.setTimeout(() => setCopiedHash(false), 1500);
		}
	};

	const handleClearHash = () => {
		setPassword("");
		setHashResult("");
		setHashError("");
	};

	/* ─── 校验操作 ─── */
	const handleVerify = async () => {
		setVerifyError("");
		setVerifyResult("idle");
		if (!verifyPwd) {
			setVerifyError(t("bcrypt.error.emptyPassword"));
			return;
		}
		if (!verifyHash.trim()) {
			setVerifyError(t("bcrypt.error.emptyHash"));
			return;
		}
		if (!isValidBcryptHash(verifyHash.trim())) {
			setVerifyError(t("bcrypt.error.invalidFormat"));
			return;
		}
		setVerifyResult("checking");
		try {
			const ok = await bcryptVerify(verifyPwd, verifyHash.trim());
			setVerifyResult(ok ? "ok" : "err");
		} catch (err) {
			setVerifyResult("err");
			setVerifyError(err instanceof Error ? err.message : String(err));
		}
	};

	const handleClearVerify = () => {
		setVerifyPwd("");
		setVerifyHash("");
		setVerifyResult("idle");
		setVerifyError("");
	};

	const handleSample = () => {
		if (mode === "hash") {
			setPassword("hunter2");
			setCost(BCRYPT_DEFAULT_COST);
		} else {
			setVerifyPwd("hunter2");
			setVerifyHash("");
			setVerifyResult("idle");
			setVerifyError(t("bcrypt.sampleHint"));
		}
	};

	return (
		<ToolLayout
			title={t("tools.bcrypt.name")}
			category={t("groups.crypto")}
			icon={<Lock size={13} strokeWidth={1.5} />}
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
						onClick={mode === "hash" ? handleClearHash : handleClearVerify}
					>
						{t("common.clear")}
					</Button>
					{mode === "hash" ? (
						<Button
							variant="primary"
							size="sm"
							leftIcon={<Shield size={11} strokeWidth={1.5} />}
							onClick={handleHash}
							disabled={hashing || !password}
						>
							{hashing ? t("bcrypt.action.generating") : t("bcrypt.action.generate")}
						</Button>
					) : (
						<Button
							variant="primary"
							size="sm"
							leftIcon={<Shield size={11} strokeWidth={1.5} />}
							onClick={handleVerify}
							disabled={verifyResult === "checking"}
						>
							{verifyResult === "checking"
								? t("bcrypt.action.verifying")
								: t("bcrypt.action.verify")}
						</Button>
					)}
				</>
			}
		>
			{mode === "hash" ? (
				/* ═══════ 哈希模式 ═══════ */
				<Panel
					title="bcrypt-hash"
					lang={`cost=${cost}`}
					rightMeta={
						hashResult ? (
							<StatusBadge state="ok">{t("bcrypt.status.generated")}</StatusBadge>
						) : hashError ? (
							<StatusBadge state="err">{t("common.error")}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t("bcrypt.status.waiting")}</StatusBadge>
						)
					}
					className="flex-1"
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-4 px-4 py-4">
							{/* 密码输入 */}
							<div className="flex flex-col gap-1.5">
								<label
									htmlFor="bcrypt-pwd"
									className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
								>
									{t("bcrypt.passwordLabel")}
								</label>
								<Input
									id="bcrypt-pwd"
									type="password"
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									placeholder={t("bcrypt.passwordPlaceholder")}
									aria-label={t("bcrypt.passwordLabel")}
								/>
							</div>

							{/* cost 滑块 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="bcrypt-cost"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t("bcrypt.costLabel")}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{cost}{" "}
										<span className="text-fg-faint">
											{t("bcrypt.costRange", {
												min: BCRYPT_MIN_COST,
												max: BCRYPT_MAX_COST,
											})}
										</span>
									</span>
								</div>
								<input
									id="bcrypt-cost"
									type="range"
									min={BCRYPT_MIN_COST}
									max={BCRYPT_MAX_COST}
									step={1}
									value={cost}
									onChange={(e) => setCost(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label="bcrypt cost"
								/>
								<span className="text-[10.5px] text-fg-faint">
									{t("bcrypt.costHint")}
								</span>
							</div>

							{/* 错误提示 */}
							{hashError && (
								<div
									className={cn(
										"flex items-start gap-2 rounded-sm",
										"border border-err-soft bg-err-soft/30",
										"px-3 py-2 text-[12px] text-err",
									)}
								>
									<X size={12} strokeWidth={2} className="mt-0.5 shrink-0" />
									<span>{hashError}</span>
								</div>
							)}

							{/* 结果输出 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
										{t("bcrypt.hashOutputLabel")}
									</span>
									<Button
										variant="ghost"
										size="sm"
										leftIcon={
											copiedHash ? (
												<Check size={11} strokeWidth={2} />
											) : (
												<Copy size={11} strokeWidth={1.5} />
											)
										}
										onClick={handleCopyHash}
										disabled={!hashResult}
									>
										{copiedHash ? t("common.copied") : t("common.copy")}
									</Button>
								</div>
								<pre
									className={cn(
										"scrollbar-thin overflow-auto",
										"min-h-[60px] rounded-sm",
										"border border-border bg-bg-code",
										"px-3 py-2",
										"font-mono text-[12.5px] leading-[1.6] text-fg",
										"whitespace-pre-wrap break-all",
									)}
								>
									{hashResult || (
										<span className="text-fg-faint">
											{hashing
												? t("common.loading")
												: t("bcrypt.hashResultPlaceholder")}
										</span>
									)}
								</pre>
							</div>
						</div>
					</div>
				</Panel>
			) : (
				/* ═══════ 校验模式 ═══════ */
				<Panel
					title="bcrypt-verify"
					lang="compare"
					rightMeta={
						verifyResult === "ok" ? (
							<StatusBadge state="ok">{t("bcrypt.status.matched")}</StatusBadge>
						) : verifyResult === "err" ? (
							<StatusBadge state="err">{t("bcrypt.status.notMatched")}</StatusBadge>
						) : verifyResult === "checking" ? (
							<StatusBadge state="warn">{t("bcrypt.status.checking")}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t("bcrypt.status.waitingVerify")}</StatusBadge>
						)
					}
					className="flex-1"
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-4 px-4 py-4">
							{/* 密码输入 */}
							<div className="flex flex-col gap-1.5">
								<label
									htmlFor="bcrypt-verify-pwd"
									className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
								>
									{t("bcrypt.verifyPasswordLabel")}
								</label>
								<Input
									id="bcrypt-verify-pwd"
									type="password"
									value={verifyPwd}
									onChange={(e) => setVerifyPwd(e.target.value)}
									placeholder={t("bcrypt.verifyPasswordPlaceholder")}
									aria-label={t("bcrypt.verifyPasswordLabel")}
								/>
							</div>

							{/* 哈希输入 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="bcrypt-verify-hash"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t("bcrypt.verifyHashLabel")}
									</label>
									{verifyHash && (
										<span
											className={cn(
												"text-[10.5px] font-mono",
												verifyHashValid ? "text-ok" : "text-err",
											)}
										>
											{verifyHashValid
												? t("bcrypt.hashFormatValid")
												: t("bcrypt.hashFormatInvalid")}
										</span>
									)}
								</div>
								<textarea
									id="bcrypt-verify-hash"
									value={verifyHash}
									onChange={(e) => setVerifyHash(e.target.value)}
									placeholder="$2b$10$N9qo8uLOickgx2ZMRZoMye..."
									spellCheck={false}
									rows={3}
									className={cn(
										"scrollbar-thin w-full resize-none rounded-sm",
										"border border-border-strong bg-bg-input",
										"px-2.5 py-2 font-mono text-[12.5px] leading-[1.6] text-fg",
										"placeholder:text-fg-faint",
										"focus:outline focus:outline-2 focus:outline-accent-line focus:-outline-offset-1 focus:border-accent",
										!verifyHashValid && "border-err",
									)}
									aria-label={t("bcrypt.verifyHashLabel")}
								/>
							</div>

							{/* 错误提示 */}
							{verifyError && (
								<div
									className={cn(
										"flex items-start gap-2 rounded-sm",
										"border border-err-soft bg-err-soft/30",
										"px-3 py-2 text-[12px] text-err",
									)}
								>
									<X size={12} strokeWidth={2} className="mt-0.5 shrink-0" />
									<span>{verifyError}</span>
								</div>
							)}

							{/* 校验结果 */}
							{verifyResult === "ok" && (
								<div
									className={cn(
										"flex items-start gap-2 rounded-sm",
										"border border-ok-soft bg-ok-soft/30",
										"px-3 py-2 text-[12px] text-ok",
									)}
								>
									<Check
										size={12}
										strokeWidth={2}
										className="mt-0.5 shrink-0"
									/>
									<span>{t("bcrypt.result.matched")}</span>
								</div>
							)}
							{verifyResult === "err" && !verifyError && (
								<div
									className={cn(
										"flex items-start gap-2 rounded-sm",
										"border border-err-soft bg-err-soft/30",
										"px-3 py-2 text-[12px] text-err",
									)}
								>
									<X size={12} strokeWidth={2} className="mt-0.5 shrink-0" />
									<span>{t("bcrypt.result.notMatched")}</span>
								</div>
							)}
						</div>
					</div>
				</Panel>
			)}
		</ToolLayout>
	);
};

Bcrypt.displayName = "Bcrypt";
