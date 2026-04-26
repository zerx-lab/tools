import { useMemo, useState } from "react";
import { Copy, Lock, RotateCcw, Check, Shield, X } from "lucide-react";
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

/**
 * Bcrypt — bcrypt 密码哈希与校验工具页面
 *
 * 设计要点:
 * - 顶部 toolbar: tab 切换 "哈希 / 校验" 两种模式
 * - 哈希模式: 密码输入 + cost 滑块 + "生成" 按钮 + 结果展示
 * - 校验模式: 密码输入 + 哈希输入 + "校验" 按钮 + ok/err 状态
 * - bcrypt 计算耗时较长 (cost=10 约 50ms, cost=14 约 1s),
 *   全部异步执行并展示 loading / 状态 chip
 */

type Mode = "hash" | "verify";

/* ═══════════════════════════════════════════════════════════════
   公共: tab 切换器
   ═══════════════════════════════════════════════════════════════ */

interface ModeTabsProps {
	mode: Mode;
	onChange: (mode: Mode) => void;
}

const ModeTabs = ({ mode, onChange }: ModeTabsProps) => {
	const options: Array<{ label: string; value: Mode }> = [
		{ label: "哈希", value: "hash" },
		{ label: "校验", value: "verify" },
	];
	return (
		<div
			className={cn(
				"inline-flex items-center gap-0",
				"rounded-sm border border-border bg-bg-hover",
				"p-0.5",
			)}
			role="tablist"
			aria-label="bcrypt 模式"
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
			setHashError("请输入密码");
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
			setVerifyError("请输入密码");
			return;
		}
		if (!verifyHash.trim()) {
			setVerifyError("请输入待校验的 bcrypt 哈希");
			return;
		}
		if (!isValidBcryptHash(verifyHash.trim())) {
			setVerifyError("哈希格式不合法 (需形如 $2b$10$...)");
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
			// 一个真实生成的 cost=4 哈希, 对应密码 "hunter2"
			// (此处放占位示例, 用户点 "校验" 后会得到 ok)
			setVerifyPwd("hunter2");
			setVerifyHash("");
			setVerifyResult("idle");
			setVerifyError("先点击'哈希'生成一个哈希, 复制到下方校验");
		}
	};

	return (
		<ToolLayout
			title="Bcrypt"
			category="加密"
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
						title="填入示例"
					>
						示例
					</Button>
					<Button
						variant="default"
						size="sm"
						onClick={mode === "hash" ? handleClearHash : handleClearVerify}
					>
						清空
					</Button>
					{mode === "hash" ? (
						<Button
							variant="primary"
							size="sm"
							leftIcon={<Shield size={11} strokeWidth={1.5} />}
							onClick={handleHash}
							disabled={hashing || !password}
						>
							{hashing ? "计算中…" : "生成哈希"}
						</Button>
					) : (
						<Button
							variant="primary"
							size="sm"
							leftIcon={<Shield size={11} strokeWidth={1.5} />}
							onClick={handleVerify}
							disabled={verifyResult === "checking"}
						>
							{verifyResult === "checking" ? "校验中…" : "校验"}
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
							<StatusBadge state="ok">已生成</StatusBadge>
						) : hashError ? (
							<StatusBadge state="err">错误</StatusBadge>
						) : (
							<StatusBadge state="idle">等待输入</StatusBadge>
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
									密码
								</label>
								<Input
									id="bcrypt-pwd"
									type="password"
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									placeholder="待哈希的密码…"
									aria-label="待哈希密码"
								/>
							</div>

							{/* cost 滑块 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="bcrypt-cost"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										Cost (工作因子)
									</label>
									<span className="font-mono text-[11px] text-fg">
										{cost}{" "}
										<span className="text-fg-faint">
											({BCRYPT_MIN_COST}..{BCRYPT_MAX_COST})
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
									cost 越大越安全, 但耗时呈指数增长 (10≈50ms, 14≈1s)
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
										哈希输出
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
										{copiedHash ? "已复制" : "复制"}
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
												? "计算中, 请稍候…"
												: '点击 "生成哈希" 后此处显示结果'}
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
							<StatusBadge state="ok">匹配</StatusBadge>
						) : verifyResult === "err" ? (
							<StatusBadge state="err">不匹配</StatusBadge>
						) : verifyResult === "checking" ? (
							<StatusBadge state="warn">校验中</StatusBadge>
						) : (
							<StatusBadge state="idle">等待校验</StatusBadge>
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
									待校验密码
								</label>
								<Input
									id="bcrypt-verify-pwd"
									type="password"
									value={verifyPwd}
									onChange={(e) => setVerifyPwd(e.target.value)}
									placeholder="输入要校验的明文密码…"
									aria-label="待校验明文密码"
								/>
							</div>

							{/* 哈希输入 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="bcrypt-verify-hash"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										bcrypt 哈希
									</label>
									{verifyHash && (
										<span
											className={cn(
												"text-[10.5px] font-mono",
												verifyHashValid ? "text-ok" : "text-err",
											)}
										>
											{verifyHashValid ? "格式合法" : "格式非法"}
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
									aria-label="待校验 bcrypt 哈希"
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
									<span>密码与哈希匹配</span>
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
									<span>密码与哈希不匹配</span>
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
