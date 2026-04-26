import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Mail,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import {
	normalizeEmail,
	isValidEmail,
	type NormalizeOpts,
} from "./lib";

/**
 * EmailNormalize — 邮箱归一化页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (校验 / 邮箱归一化) + 工具栏按钮
 * - 主体单列:
 *     - 输入条: 邮箱字符串
 *     - 开关组: lowercase / gmailDots / gmailPlus / cutPlus
 *     - 输出区: 大字号显示规范化后的邮箱 + 复制按钮
 *     - 校验状态: isValidEmail 实时驱动
 *     - 速查表: 常见 Gmail 别名
 * - normalizeEmail 不抛错 (除了类型错误), valid 字段驱动 UI 状态
 */

const SAMPLE_EMAIL = "John.Doe+newsletter@gmail.com";

/** 速查表预设 (展示 Gmail 别名规则) */
const PRESETS: ReadonlyArray<{ email: string; hint: string }> = [
	{ email: "John.Doe+newsletter@gmail.com", hint: "Gmail 含点 + tag" },
	{ email: "j.o.h.n.doe@gmail.com", hint: "Gmail 多点别名" },
	{ email: "alice+work@example.com", hint: "通用 + tag (cutPlus)" },
	{ email: "Bob@EXAMPLE.com", hint: "大小写归一化" },
	{ email: "user+a+b+c@gmail.com", hint: "Gmail 多级 tag" },
];

export const EmailNormalize = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_EMAIL);
	const [opts, setOpts] = useState<Required<NormalizeOpts>>({
		lowercase: true,
		gmailDots: true,
		gmailPlus: true,
		cutPlus: true,
	});
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	/* ─── 派生输出 ─── */

	const output = useMemo(() => {
		const trimmed = input.trim();
		if (trimmed.length === 0) return "";
		try {
			return normalizeEmail(trimmed, opts);
		} catch {
			return "";
		}
	}, [input, opts]);

	const valid = useMemo(() => {
		const trimmed = input.trim();
		if (trimmed.length === 0) return null;
		return isValidEmail(trimmed);
	}, [input]);

	const validOutput = useMemo(() => {
		if (!output) return null;
		return isValidEmail(output);
	}, [output]);

	const isEmpty = input.trim().length === 0;

	/* ─── 控制 ─── */

	const handleSample = () => {
		setInput(SAMPLE_EMAIL);
		setOpts({
			lowercase: true,
			gmailDots: true,
			gmailPlus: true,
			cutPlus: true,
		});
	};

	const handleClear = () => setInput("");

	const handleCopy = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const toggle = (key: keyof NormalizeOpts) => {
		setOpts((prev) => ({ ...prev, [key]: !prev[key] }));
	};

	return (
		<ToolLayout
			title={t('tools.email-normalize.name')}
			category={t('groups.validator')}
			icon={<Mail size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t('common.sample')}
					>
						{t('common.sample')}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t('common.clear')}
					>
						{t('common.clear')}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copiedKey === "out" ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={() => handleCopy("out", output)}
						disabled={!output}
					>
						{copiedKey === "out" ? t('common.copied') : t('emailNormalize.copyResult', '复制结果')}
					</Button>
				</>
			}
			footer={
				<span>
					Gmail 规则: 本地部分忽略大小写 / 忽略点 / +tag 后缀视为别名 → 归并到主邮箱
				</span>
			}
		>
			<Panel
				title="email.normalize"
				lang="GMAIL + GENERIC"
				rightMeta={
					isEmpty ? (
						<Chip variant="default" size="sm">
							{t('common.waitingInput')}
						</Chip>
					) : valid ? (
						<StatusBadge state="ok">{t('common.valid')}</StatusBadge>
					) : (
						<StatusBadge state="err">{t('common.invalid')}</StatusBadge>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* 输入条 */}
					<div className="mb-3 flex items-center gap-2">
						<label
							htmlFor="email-input"
							className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
						>
							{t('emailNormalize.inputLabel', '邮箱')}
						</label>
						<Input
							id="email-input"
							mono
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder={t('emailNormalize.inputPlaceholder')}
							className="flex-1"
							aria-label={t('emailNormalize.inputPlaceholder')}
						/>
					</div>

					{!isEmpty && !valid && (
						<div className="mb-3 flex items-start gap-2 rounded-sm border border-warn-soft bg-warn-soft px-3 py-2 text-warn text-[11.5px]">
							<AlertCircle
								size={12}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>
								输入不符合常见邮箱格式 (格式校验仅供参考, 不阻止归一化)
							</span>
						</div>
					)}

					<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
						<Section title="选项">
							<OptToggle
								label={t('emailNormalize.options.toLowerCase')}
								hint="整体转为小写, 减少大小写差异导致的别名"
								checked={opts.lowercase}
								onToggle={() => toggle("lowercase")}
							/>
							<OptToggle
								label={t('emailNormalize.options.removeDots')}
								hint="@gmail.com 邮箱本地部分忽略点 (a.b@gmail.com → ab@gmail.com)"
								checked={opts.gmailDots}
								onToggle={() => toggle("gmailDots")}
							/>
							<OptToggle
								label={t('emailNormalize.options.removeSubaddress')}
								hint="@gmail.com 邮箱本地部分剥离 +tag 后缀"
								checked={opts.gmailPlus}
								onToggle={() => toggle("gmailPlus")}
							/>
							<OptToggle
								label={t('emailNormalize.options.removeSubaddress', '所有域去+tag')}
								hint="对任意域名都剥离本地部分的 +tag 后缀"
								checked={opts.cutPlus}
								onToggle={() => toggle("cutPlus")}
							/>
						</Section>

						<Section title="输出">
							<div className="rounded-sm border border-border bg-bg-surface px-3 py-3 flex flex-col gap-1">
								<div className="text-[10px] font-medium text-fg-subtle uppercase tracking-[0.12em]">
									规范化结果
								</div>
								{output ? (
									<div className="flex items-center gap-2">
										<span className="font-mono text-[16px] text-fg break-all flex-1 select-all">
											{output}
										</span>
										<button
											type="button"
											onClick={() => handleCopy("out2", output)}
											className="inline-flex items-center gap-1 h-[22px] px-2 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[11px] transition-colors duration-100"
											title={t('common.copy')}
										>
											{copiedKey === "out2" ? (
												<Check size={11} strokeWidth={2} />
											) : (
												<Copy size={11} strokeWidth={1.5} />
											)}
											{copiedKey === "out2" ? t('common.copied') : t('common.copy')}
										</button>
									</div>
								) : (
									<span className="font-mono text-[14px] text-fg-faint">
										{t('common.waitingInput')}
									</span>
								)}
							</div>

							{output && (
								<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fg-muted">
									<span>
											输入校验:{" "}
											<span
												className={
													valid
														? "text-ok font-medium"
														: "text-err font-medium"
												}
											>
												{valid ? t('common.valid') : t('common.invalid')}
											</span>
										</span>
										<span>
											输出校验:{" "}
											<span
												className={
													validOutput
														? "text-ok font-medium"
														: "text-err font-medium"
												}
											>
												{validOutput ? t('common.valid') : t('common.invalid')}
											</span>
										</span>
									<span>
										长度: <span className="font-mono text-fg">{output.length}</span>
									</span>
									<span>
										等于输入:{" "}
										<span className="font-mono text-fg">
											{output === input.trim() ? "是" : "否"}
										</span>
									</span>
								</div>
							)}
						</Section>
					</div>

					<Section title="速查表 (点击载入)" className="mt-3">
						<div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
							{PRESETS.map((p) => (
								<button
									key={p.email}
									type="button"
									onClick={() => setInput(p.email)}
									className="flex items-center gap-2 px-2 py-1.5 rounded-xs hover:bg-bg-hover text-left transition-colors duration-100"
									title={p.hint}
								>
									<span className="font-mono text-[11.5px] text-fg flex-1 truncate">
										{p.email}
									</span>
									<span className="text-[10.5px] text-fg-muted shrink-0 hidden sm:inline">
										{p.hint}
									</span>
								</button>
							))}
						</div>
					</Section>
				</div>
			</Panel>
		</ToolLayout>
	);
};

EmailNormalize.displayName = "EmailNormalize";

/* ═══════════════════════════════════════════════════════════════
   单个开关行
   ═══════════════════════════════════════════════════════════════ */

interface OptToggleProps {
	label: string;
	hint: string;
	checked: boolean;
	onToggle: () => void;
}

const OptToggle = ({ label, hint, checked, onToggle }: OptToggleProps) => {
	return (
		<label className="flex items-start gap-2 cursor-pointer select-none border-b border-border-soft py-1.5 last:border-b-0">
			<input
				type="checkbox"
				checked={checked}
				onChange={onToggle}
				className="h-4 w-4 mt-0.5 accent-accent cursor-pointer shrink-0"
				aria-label={label}
			/>
			<div className="flex flex-col gap-0.5 min-w-0">
				<span className="text-[12px] text-fg font-medium">{label}</span>
				<span className="text-[11px] text-fg-muted leading-snug">{hint}</span>
			</div>
		</label>
	);
};
