import { useEffect, useMemo, useState } from "react";
import { Copy, FileKey2, RotateCcw, Check, X } from "lucide-react";
import {
	ToolLayout,
	Panel,
	StatusBadge,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { parseJwt, formatJwt, verifyJwtHS256, type JwtParts } from "./lib";

/**
 * Jwt — JSON Web Token 解析与 HS256 验签工具页面
 *
 * 设计要点:
 * - 左侧: token 粘贴区 + 可选 secret 输入框 (用于 HS256 验签)
 * - 右侧: 三栏 (header / payload / signature) 分别展示
 *   - header / payload 美化后的 JSON
 *   - signature 原始 base64url 字符串
 * - 顶部 toolbar: 清空 / 示例 / 复制 (复制 header+payload 组合)
 * - 当 secret 非空时, 自动触发 HS256 验签, 状态以 chip 显示在右侧 panel
 *
 * 错误处理:
 * - parseJwt 抛错时, 右侧三栏显示错误提示, 并以 err StatusBadge 标记
 * - 验签为异步, 在切换 token / secret 时取消上一次结果, 展示 "校验中" 状态
 */

/* ─── 一个固定的示例 token (HS256, payload 含 sub/name/iat) ─── */
const SAMPLE_TOKEN =
	"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
	"eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ." +
	"SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

/** 与 SAMPLE_TOKEN 配套的 secret (RFC 7519 / jwt.io 经典示例) */
const SAMPLE_SECRET = "your-256-bit-secret";

/* ═══════════════════════════════════════════════════════════════
   主组件
   ═══════════════════════════════════════════════════════════════ */

export const Jwt = () => {
	const [token, setToken] = useState<string>(SAMPLE_TOKEN);
	const [secret, setSecret] = useState<string>("");
	const [verifyState, setVerifyState] = useState<
		"idle" | "checking" | "ok" | "err"
	>("idle");
	const [copied, setCopied] = useState(false);

	/* 同步解析 token (失败封装到 ok=false 分支, 不抛到渲染) */
	const parsed = useMemo(():
		| { ok: true; parts: JwtParts }
		| { ok: false; error: string } => {
		if (!token.trim()) {
			return { ok: false, error: "请粘贴 JWT token" };
		}
		try {
			return { ok: true, parts: parseJwt(token) };
		} catch (err) {
			return {
				ok: false,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	}, [token]);

	const formatted = useMemo(
		() => (parsed.ok ? formatJwt(parsed.parts) : null),
		[parsed],
	);

	/* secret 非空且 token 解析成功时, 异步触发验签 */
	useEffect(() => {
		if (!secret) {
			setVerifyState("idle");
			return;
		}
		if (!parsed.ok) {
			setVerifyState("err");
			return;
		}
		let cancelled = false;
		setVerifyState("checking");
		void verifyJwtHS256(parsed.parts.raw, secret).then((ok) => {
			if (cancelled) return;
			setVerifyState(ok ? "ok" : "err");
		});
		return () => {
			cancelled = true;
		};
	}, [secret, parsed]);

	const handleCopyAll = async () => {
		if (!formatted) return;
		// 输出形如:
		// === HEADER ===
		// {...}
		// === PAYLOAD ===
		// {...}
		// === SIGNATURE ===
		// abc...
		const text = [
			"=== HEADER ===",
			formatted.header,
			"",
			"=== PAYLOAD ===",
			formatted.payload,
			"",
			"=== SIGNATURE ===",
			formatted.signature,
		].join("\n");
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1500);
		}
	};

	const handleClear = () => {
		setToken("");
		setSecret("");
		setVerifyState("idle");
	};

	const handleSample = () => {
		setToken(SAMPLE_TOKEN);
		setSecret(SAMPLE_SECRET);
	};

	return (
		<ToolLayout
			title="JWT"
			category="加密"
			icon={<FileKey2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RotateCcw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title="填入示例 token"
					>
						示例
					</Button>
					<Button variant="default" size="sm" onClick={handleClear}>
						清空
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
						onClick={handleCopyAll}
						disabled={!parsed.ok}
					>
						{copied ? "已复制" : "复制全部"}
					</Button>
				</>
			}
		>
			{/* 整体使用 grid 双栏: 左输入 / 右三段输出 */}
			<div className="grid flex-1 min-h-0 grid-cols-2">
				{/* ═══ 左: token + secret ═══ */}
				<Panel
					title="token + secret"
					lang="JWT"
					className="border-r border-border"
					rightMeta={
						parsed.ok ? (
							<StatusBadge state="ok">已解析</StatusBadge>
						) : token.trim() ? (
							<StatusBadge state="err">解析失败</StatusBadge>
						) : (
							<StatusBadge state="idle">等待输入</StatusBadge>
						)
					}
				>
					<div className="flex h-full flex-col">
						{/* token 输入区 */}
						<div className="min-h-0 flex-1">
							<textarea
								value={token}
								onChange={(e) => setToken(e.target.value)}
								spellCheck={false}
								placeholder="在此粘贴 JWT token (header.payload.signature)…"
								aria-label="JWT token"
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

						{/* secret 输入框 — 底部一行 */}
						<div
							className={cn(
								"flex items-center gap-2 px-3 py-2",
								"border-t border-border bg-bg-surface",
							)}
						>
							<label
								htmlFor="jwt-secret"
								className="shrink-0 text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
							>
								Secret
							</label>
							<Input
								id="jwt-secret"
								type="password"
								value={secret}
								onChange={(e) => setSecret(e.target.value)}
								placeholder="HS256 验签密钥 (留空跳过验签)…"
								mono
								className="flex-1"
								aria-label="HS256 验签密钥"
							/>
							{/* 验签状态 chip */}
							{secret &&
								(verifyState === "ok" ? (
									<StatusBadge state="ok">签名有效</StatusBadge>
								) : verifyState === "err" ? (
									<StatusBadge state="err">签名无效</StatusBadge>
								) : verifyState === "checking" ? (
									<StatusBadge state="warn">校验中</StatusBadge>
								) : null)}
						</div>
					</div>
				</Panel>

				{/* ═══ 右: 三段输出 (header / payload / signature) ═══ */}
				<div className="flex min-h-0 flex-col">
					{parsed.ok && formatted ? (
						<>
							{/* header */}
							<JwtSegment
								title="header"
								lang="JSON"
								color="header"
								value={formatted.header}
								className="flex-1 min-h-0"
							/>
							{/* payload */}
							<JwtSegment
								title="payload"
								lang="JSON"
								color="payload"
								value={formatted.payload}
								className="flex-[2] min-h-0 border-t border-border"
							/>
							{/* signature */}
							<JwtSegment
								title="signature"
								lang="base64url"
								color="signature"
								value={formatted.signature}
								wrap
								className="flex-1 min-h-0 border-t border-border"
							/>
						</>
					) : (
						/* 解析错误时占满整个右栏 — 显式判断 ok===false 让 TS 缩窄到错误分支 */
						<div className="flex h-full flex-col bg-bg-code">
							<div
								className={cn(
									"flex h-7 min-h-7 items-center gap-2 px-2.5",
									"border-b border-border bg-bg-surface",
									"text-[11px] text-fg-muted",
								)}
							>
								<span className="font-mono">parse error</span>
							</div>
							<div
								className={cn(
									"flex flex-1 items-start gap-2 px-4 py-4",
									"font-mono text-[12px] leading-[1.6] text-err",
								)}
							>
								<X size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
								<span>{parsed.ok === false ? parsed.error : ""}</span>
							</div>
						</div>
					)}
				</div>
			</div>
		</ToolLayout>
	);
};

Jwt.displayName = "Jwt";

/* ═══════════════════════════════════════════════════════════════
   JwtSegment — 单段 (header / payload / signature) 展示
   ═══════════════════════════════════════════════════════════════ */

interface JwtSegmentProps {
	title: string;
	lang: string;
	/** 用于左侧色条标识 (header=红 / payload=紫 / signature=青, 与 jwt.io 一致) */
	color: "header" | "payload" | "signature";
	value: string;
	/** signature 段需要 wrap, JSON 段不 wrap */
	wrap?: boolean;
	className?: string;
}

/**
 * JwtSegment — 单段输出面板
 *
 * 沿用 jwt.io 的色彩约定:
 * - header    红色
 * - payload   紫色
 * - signature 青色
 *
 * 这里仅在 chip 与左侧色条上体现, 不污染主题 token.
 */
const JwtSegment = ({
	title,
	lang,
	color,
	value,
	wrap = false,
	className,
}: JwtSegmentProps) => {
	const [copied, setCopied] = useState(false);

	const handleCopy = async () => {
		const ok = await copyToClipboard(value);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1500);
		}
	};

	/* 色条颜色 (固定 hex, 与 jwt.io 视觉一致) */
	const colorBar: Record<JwtSegmentProps["color"], string> = {
		header: "bg-[#fb015b]",
		payload: "bg-[#d63aff]",
		signature: "bg-[#00b9f1]",
	};

	return (
		<div className={cn("flex min-h-0 flex-col bg-bg-code", className)}>
			{/* 头部 */}
			<div
				className={cn(
					"flex h-7 min-h-7 items-center gap-2 px-2.5",
					"border-b border-border bg-bg-surface",
					"text-[11px] text-fg-muted",
				)}
			>
				{/* 左侧色条 */}
				<span
					className={cn("inline-block h-3 w-1 rounded-sm", colorBar[color])}
					aria-hidden="true"
				/>
				<span className="font-mono text-fg-muted">{title}</span>
				<span className="text-fg-faint">·</span>
				<span className="text-fg-faint">{lang}</span>
				<span className="flex-1" />
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={handleCopy}
					disabled={!value}
					title={`复制 ${title}`}
					aria-label={`复制 ${title}`}
				>
					{copied ? (
						<Check size={11} strokeWidth={2} className="text-ok" />
					) : (
						<Copy size={11} strokeWidth={1.5} />
					)}
				</Button>
			</div>

			{/* 主体 */}
			<pre
				className={cn(
					"scrollbar-thin m-0 h-full w-full overflow-auto",
					"bg-bg-code text-fg",
					"font-mono text-[12.5px] leading-[1.6]",
					"px-3 py-2",
					wrap ? "whitespace-pre-wrap break-all" : "whitespace-pre",
				)}
			>
				{value || <span className="text-fg-faint">(空)</span>}
			</pre>
		</div>
	);
};

JwtSegment.displayName = "JwtSegment";
