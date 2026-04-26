import { useMemo, useState } from "react";
import { Copy, UserCheck, RotateCcw, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	Panel,
	StatusBadge,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { buildBasicAuth, parseBasicAuth } from "./lib";

/**
 * BasicAuth — HTTP Basic Auth header 构建与解析工具页面
 *
 * 设计要点:
 * - 上下两栏布局:
 *   - 上方 "构建": 双输入 user / pass → 生成 "Basic xxx" header
 *   - 下方 "解析": 输入 header / 纯 base64 → 反向得到 user / pass
 * - 两栏独立, 互不干扰; 用户可单向使用任一方向
 * - 构建栏在 user 含 ":" 等非法字符时实时显示错误
 * - 解析栏支持大小写不敏感前缀, 自动 trim
 *
 * 注: 这里没有用 IOSplit 的左右分栏, 而是上下分栏更符合表单输入风格 —
 * Basic Auth 输入字段较短, 横向分栏会留下大量空白.
 */

/* ═══════════════════════════════════════════════════════════════
   主组件
   ═══════════════════════════════════════════════════════════════ */

export const BasicAuth = () => {
	const { t } = useTranslation();

	/* ─── 构建态 ─── */
	const [user, setUser] = useState<string>("");
	const [pass, setPass] = useState<string>("");
	const [copiedBuild, setCopiedBuild] = useState(false);

	/* ─── 解析态 ─── */
	const [header, setHeader] = useState<string>("");
	const [copiedParseUser, setCopiedParseUser] = useState(false);
	const [copiedParsePass, setCopiedParsePass] = useState(false);

	/* 实时构建结果 — 失败 (user 含 ":") 时返回错误 */
	const buildResult = useMemo(():
		| { ok: true; value: string }
		| { ok: false; error: string }
		| { ok: "idle" } => {
		if (!user && !pass) {
			return { ok: "idle" };
		}
		try {
			return { ok: true, value: buildBasicAuth(user, pass) };
		} catch (err) {
			return {
				ok: false,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	}, [user, pass]);

	/* 实时解析结果 */
	const parseResult = useMemo(():
		| { ok: true; user: string; pass: string }
		| { ok: false; error: string }
		| { ok: "idle" } => {
		if (!header.trim()) {
			return { ok: "idle" };
		}
		try {
			const parsed = parseBasicAuth(header);
			return { ok: true, user: parsed.user, pass: parsed.pass };
		} catch (err) {
			return {
				ok: false,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	}, [header]);

	/* ─── 操作 ─── */
	const handleCopyBuild = async () => {
		if (buildResult.ok !== true) return;
		const ok = await copyToClipboard(buildResult.value);
		if (ok) {
			setCopiedBuild(true);
			window.setTimeout(() => setCopiedBuild(false), 1500);
		}
	};

	const handleCopyParseUser = async () => {
		if (parseResult.ok !== true) return;
		const ok = await copyToClipboard(parseResult.user);
		if (ok) {
			setCopiedParseUser(true);
			window.setTimeout(() => setCopiedParseUser(false), 1500);
		}
	};

	const handleCopyParsePass = async () => {
		if (parseResult.ok !== true) return;
		const ok = await copyToClipboard(parseResult.pass);
		if (ok) {
			setCopiedParsePass(true);
			window.setTimeout(() => setCopiedParsePass(false), 1500);
		}
	};

	const handleClear = () => {
		setUser("");
		setPass("");
		setHeader("");
	};

	const handleSample = () => {
		// RFC 7617 经典示例
		setUser("Aladdin");
		setPass("open sesame");
		setHeader("Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==");
	};

	/* 把构建结果 → 解析输入框 (双向便利按钮) */
	const handlePushToParse = () => {
		if (buildResult.ok === true) {
			setHeader(buildResult.value);
		}
	};

	return (
		<ToolLayout
			title={t("tools.basic-auth.name")}
			category={t("groups.crypto")}
			icon={<UserCheck size={13} strokeWidth={1.5} />}
			toolbar={
				<>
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
				</>
			}
		>
			{/* 整体上下分栏 — 上构建 / 下解析 */}
			<div className="flex flex-1 min-h-0 flex-col">
				{/* ═══ 上: 构建 ═══ */}
				<Panel
					title="build"
					lang="user + pass → header"
					rightMeta={
						buildResult.ok === true ? (
							<StatusBadge state="ok">{t("common.valid", "已生成")}</StatusBadge>
						) : buildResult.ok === false ? (
							<StatusBadge state="err">{t("common.invalid", "输入非法")}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
						)
					}
					className="flex-1 min-h-0 border-b border-border"
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-4 px-4 py-4">
							{/* user / pass 双输入 */}
							<div className="grid grid-cols-2 gap-3">
								<div className="flex flex-col gap-1.5">
									<label
										htmlFor="ba-user"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t("basicAuth.usernameLabel")}
									</label>
									<Input
										id="ba-user"
										value={user}
										onChange={(e) => setUser(e.target.value)}
										placeholder={t("basicAuth.usernamePlaceholder")}
										mono
										aria-label={t("basicAuth.usernameLabel")}
									/>
									<span className="text-[10.5px] text-fg-faint">
										{t("basicAuth.usernameHint", '不可包含 ":" (RFC 7617 §2)')}
									</span>
								</div>
								<div className="flex flex-col gap-1.5">
									<label
										htmlFor="ba-pass"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t("basicAuth.passwordLabel")}
									</label>
									<Input
										id="ba-pass"
										type="password"
										value={pass}
										onChange={(e) => setPass(e.target.value)}
										placeholder={t("basicAuth.passwordPlaceholder")}
										mono
										aria-label={t("basicAuth.passwordLabel")}
									/>
									<span className="text-[10.5px] text-fg-faint">
										{t("basicAuth.passwordHint", '可包含任意 UTF-8 字符 (含 ":" / Emoji)')}
									</span>
								</div>
							</div>

							{/* 构建错误 */}
							{buildResult.ok === false && (
								<div
									className={cn(
										"flex items-start gap-2 rounded-sm",
										"border border-err-soft bg-err-soft/30",
										"px-3 py-2 text-[12px] text-err",
									)}
								>
									<X size={12} strokeWidth={2} className="mt-0.5 shrink-0" />
									<span>{buildResult.error}</span>
								</div>
							)}

							{/* 构建结果 + 操作 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
										{t("basicAuth.headerLabel")}
									</span>
									<div className="flex items-center gap-1.5">
										<Button
											variant="ghost"
											size="sm"
											onClick={handlePushToParse}
											disabled={buildResult.ok !== true}
											title={t("basicAuth.pushToParseTitle", "把生成的 header 填入下方解析框")}
										>
											{t("basicAuth.pushToParse", "→ 解析")}
										</Button>
										<Button
											variant="ghost"
											size="sm"
											leftIcon={
												copiedBuild ? (
													<Check size={11} strokeWidth={2} />
												) : (
													<Copy size={11} strokeWidth={1.5} />
												)
											}
											onClick={handleCopyBuild}
											disabled={buildResult.ok !== true}
										>
											{copiedBuild ? t("common.copied") : t("common.copy")}
										</Button>
									</div>
								</div>
								<pre
									className={cn(
										"scrollbar-thin overflow-auto",
										"min-h-[44px] rounded-sm",
										"border border-border bg-bg-code",
										"px-3 py-2",
										"font-mono text-[12.5px] leading-[1.6] text-fg",
										"whitespace-pre-wrap break-all",
									)}
								>
									{buildResult.ok === true ? (
										buildResult.value
									) : (
										<span className="text-fg-faint">
											{t("basicAuth.buildPlaceholder", "(填写用户名/密码后此处显示生成的 header)")}
										</span>
									)}
								</pre>
							</div>
						</div>
					</div>
				</Panel>

				{/* ═══ 下: 解析 ═══ */}
				<Panel
					title="parse"
					lang="header → user + pass"
					rightMeta={
						parseResult.ok === true ? (
							<StatusBadge state="ok">{t("common.valid", "已解析")}</StatusBadge>
						) : parseResult.ok === false ? (
							<StatusBadge state="err">{t("common.error")}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
						)
					}
					className="flex-1 min-h-0"
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-4 px-4 py-4">
							{/* header 输入 */}
							<div className="flex flex-col gap-1.5">
								<label
									htmlFor="ba-header"
									className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
								>
									Authorization Header / Base64
								</label>
								<textarea
									id="ba-header"
									value={header}
									onChange={(e) => setHeader(e.target.value)}
									placeholder={t(
										"basicAuth.headerInputPlaceholder",
										"Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==  (前缀可选, 大小写不敏感)",
									)}
									spellCheck={false}
									rows={3}
									className={cn(
										"scrollbar-thin w-full resize-none rounded-sm",
										"border border-border-strong bg-bg-input",
										"px-2.5 py-2 font-mono text-[12.5px] leading-[1.6] text-fg",
										"placeholder:text-fg-faint",
										"focus:outline focus:outline-2 focus:outline-accent-line focus:-outline-offset-1 focus:border-accent",
									)}
									aria-label={t("basicAuth.headerLabel")}
								/>
							</div>

							{/* 解析错误 */}
							{parseResult.ok === false && (
								<div
									className={cn(
										"flex items-start gap-2 rounded-sm",
										"border border-err-soft bg-err-soft/30",
										"px-3 py-2 text-[12px] text-err",
									)}
								>
									<X size={12} strokeWidth={2} className="mt-0.5 shrink-0" />
									<span>{parseResult.error}</span>
								</div>
							)}

							{/* 解析结果 */}
							{parseResult.ok === true && (
								<div className="grid grid-cols-2 gap-3">
									<div className="flex flex-col gap-1.5">
										<div className="flex items-baseline justify-between">
											<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
												{t("basicAuth.usernameLabel")}
											</span>
											<Button
												variant="ghost"
												size="sm"
												leftIcon={
													copiedParseUser ? (
														<Check size={11} strokeWidth={2} />
													) : (
														<Copy size={11} strokeWidth={1.5} />
													)
												}
												onClick={handleCopyParseUser}
											>
												{copiedParseUser ? t("common.copied") : t("common.copy")}
											</Button>
										</div>
										<pre
											className={cn(
												"scrollbar-thin overflow-auto",
												"min-h-[32px] rounded-sm",
												"border border-border bg-bg-code",
												"px-3 py-2",
												"font-mono text-[12.5px] leading-[1.6] text-fg",
												"whitespace-pre-wrap break-all",
											)}
										>
											{parseResult.user || (
												<span className="text-fg-faint">{t("common.empty")}</span>
											)}
										</pre>
									</div>
									<div className="flex flex-col gap-1.5">
										<div className="flex items-baseline justify-between">
											<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
												{t("basicAuth.passwordLabel")}
											</span>
											<Button
												variant="ghost"
												size="sm"
												leftIcon={
													copiedParsePass ? (
														<Check size={11} strokeWidth={2} />
													) : (
														<Copy size={11} strokeWidth={1.5} />
													)
												}
												onClick={handleCopyParsePass}
											>
												{copiedParsePass ? t("common.copied") : t("common.copy")}
											</Button>
										</div>
										<pre
											className={cn(
												"scrollbar-thin overflow-auto",
												"min-h-[32px] rounded-sm",
												"border border-border bg-bg-code",
												"px-3 py-2",
												"font-mono text-[12.5px] leading-[1.6] text-fg",
												"whitespace-pre-wrap break-all",
											)}
										>
											{parseResult.pass || (
												<span className="text-fg-faint">{t("common.empty")}</span>
											)}
										</pre>
									</div>
								</div>
							)}
						</div>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

BasicAuth.displayName = "BasicAuth";
