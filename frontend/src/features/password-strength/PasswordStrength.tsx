import { useMemo, useState } from "react";
import { Eye, EyeOff, Lock, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	Panel,
	StatusBadge,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { byteLength } from "../../lib/toolkit";
import { analyzePassword } from "./lib";

/**
 * PasswordStrength — 密码强度评估工具页面
 *
 * 设计要点:
 * - 单输入框 (默认 type=password, 可点击 "显示/隐藏" 切换 type=text)
 * - 下方实时显示:
 *   - 强度条 (5 级, 颜色由 0=err → 4=ok 渐变)
 *   - score 文字 (极弱/弱/中/强/极强)
 *   - 关键指标网格: 长度 / 字符集 / 熵 (bits) / 估算破解时间
 *   - 字符类型 chip 行: 含/不含 lower / upper / digits / symbols / 其他
 *
 * 隐私考量:
 * - 全部计算在本地完成, 不上报任何信息
 * - 默认密码框遮蔽, 避免误录屏暴露
 */

/* ─── 强度等级 → tailwind 色值映射 ─── */
const SCORE_COLOR_BAR: Record<0 | 1 | 2 | 3 | 4, string> = {
	0: "bg-err",
	1: "bg-err",
	2: "bg-warn",
	3: "bg-accent",
	4: "bg-ok",
};

/** 强度等级 → 文字色 */
const SCORE_COLOR_TEXT: Record<0 | 1 | 2 | 3 | 4, string> = {
	0: "text-err",
	1: "text-err",
	2: "text-warn",
	3: "text-accent",
	4: "text-ok",
};

/** 强度等级 → StatusBadge state */
const SCORE_BADGE_STATE: Record<
	0 | 1 | 2 | 3 | 4,
	"err" | "warn" | "ok" | "idle"
> = {
	0: "err",
	1: "err",
	2: "warn",
	3: "ok",
	4: "ok",
};

/* ═══════════════════════════════════════════════════════════════
   主组件
   ═══════════════════════════════════════════════════════════════ */

export const PasswordStrength = () => {
	const { t } = useTranslation();
	const [pwd, setPwd] = useState<string>("");
	const [reveal, setReveal] = useState(false);

	/* 实时评估 */
	const result = useMemo(() => analyzePassword(pwd), [pwd]);

	/* 字符类型探测 (用于 chip 行展示) */
	const charTypes = useMemo(() => {
		const out = {
			lower: false,
			upper: false,
			digits: false,
			symbols: false,
			other: false,
		};
		const SYMBOL_SET = new Set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~");
		for (const ch of pwd) {
			const code = ch.codePointAt(0) ?? 0;
			if (code >= 0x61 && code <= 0x7a) out.lower = true;
			else if (code >= 0x41 && code <= 0x5a) out.upper = true;
			else if (code >= 0x30 && code <= 0x39) out.digits = true;
			else if (SYMBOL_SET.has(ch)) out.symbols = true;
			else out.other = true;
		}
		return out;
	}, [pwd]);

	const bytes = useMemo(() => byteLength(pwd), [pwd]);

	const handleClear = () => setPwd("");

	const handleSample = () => {
		// 一个中等强度的密码示例, 体现各字符类型
		setPwd("Tr0ub4dor&3");
	};

	return (
		<ToolLayout
			title={t('tools.password-strength.name')}
			category={t('groups.crypto')}
			icon={<Lock size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RotateCcw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t('common.sample')}
					>
						{t('common.sample')}
					</Button>
					<Button variant="default" size="sm" onClick={handleClear}>
						{t('common.clear')}
					</Button>
				</>
			}
		>
			<Panel
				title="password-analyzer"
				lang="local-only"
				rightMeta={
					pwd ? (
						<StatusBadge state={SCORE_BADGE_STATE[result.score]}>
							{result.scoreLabel}
						</StatusBadge>
					) : (
						<StatusBadge state="idle">{t('common.waitingInput')}</StatusBadge>
					)
				}
				className="flex-1"
			>
				<div className="scrollbar-thin h-full overflow-auto">
					<div className="mx-auto flex max-w-[640px] flex-col gap-5 px-4 py-5">
						{/* ─── 密码输入框 + 显示切换 ─── */}
						<div className="flex flex-col gap-1.5">
							<div className="flex items-baseline justify-between">
								<label
									htmlFor="pwd-input"
									className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
								>
									{t('passwordStrength.inputLabel')}
								</label>
								<span className="font-mono text-[10.5px] text-fg-muted">
									{result.length} {t('common.charCount', '字符')} · {bytes} B
								</span>
							</div>
							<div className="relative">
								<Input
									id="pwd-input"
									type={reveal ? "text" : "password"}
									value={pwd}
									onChange={(e) => setPwd(e.target.value)}
									placeholder={t('passwordStrength.inputPlaceholder')}
									mono
									className="pr-9 w-full"
									aria-label={t('passwordStrength.inputLabel')}
								/>
								<button
									type="button"
									onClick={() => setReveal((r) => !r)}
									className={cn(
										"absolute right-1 top-1/2 -translate-y-1/2",
										"inline-flex h-[20px] w-[24px] items-center justify-center",
										"rounded-xs text-fg-muted hover:text-fg",
										"hover:bg-bg-hover transition-colors",
									)}
									aria-label={reveal ? t('passwordStrength.hidePassword', '隐藏密码') : t('passwordStrength.showPassword', '显示密码')}
									title={reveal ? t('passwordStrength.hidePassword', '隐藏密码') : t('passwordStrength.showPassword', '显示密码')}
								>
									{reveal ? (
										<EyeOff size={12} strokeWidth={1.5} />
									) : (
										<Eye size={12} strokeWidth={1.5} />
									)}
								</button>
							</div>
						</div>

						{/* ─── 强度条 ─── */}
						<div className="flex flex-col gap-1.5">
							<div className="flex items-baseline justify-between">
								<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
									{t('passwordStrength.strengthLabel', '强度')}
								</span>
								<span
									className={cn(
										"font-medium text-[12px]",
										pwd ? SCORE_COLOR_TEXT[result.score] : "text-fg-faint",
									)}
								>
									{pwd ? result.scoreLabel : "—"}
								</span>
							</div>
							{/* 5 段进度条 (类似 macOS 钥匙串风格) */}
							<div className="flex items-center gap-1">
								{[0, 1, 2, 3, 4].map((i) => {
									const filled = pwd && i <= result.score;
									return (
										<div
											key={i}
											className={cn(
												"h-1.5 flex-1 rounded-full transition-colors",
												filled
													? SCORE_COLOR_BAR[result.score]
													: "bg-bg-raised border border-border",
											)}
										/>
									);
								})}
							</div>
						</div>

						{/* ─── 关键指标网格 ─── */}
						<div className="grid grid-cols-2 gap-2">
							<MetricCard
								label={t('passwordStrength.stats.length')}
								value={String(result.length)}
								hint={t('passwordStrength.hintUnicode', '按 Unicode 码点')}
							/>
							<MetricCard
								label={t('passwordStrength.charsetSizeLabel', '字符集大小')}
								value={String(result.charsetSize)}
								hint={t('passwordStrength.hintCharset', '估算字母表')}
							/>
							<MetricCard
								label={t('passwordStrength.stats.entropy')}
								value={result.entropyBits.toFixed(1)}
								hint="length × log2(charset)"
							/>
							<MetricCard
								label={t('passwordStrength.stats.crackTime')}
								value={result.crackTimeDisplay}
								hint={t('passwordStrength.hintCrackRate', '假设 1e10 次/秒')}
								valueClassName="text-[13px]"
							/>
						</div>

						{/* ─── 字符类型 chip 行 ─── */}
						<div className="flex flex-col gap-1.5">
							<span className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">
								{t('passwordStrength.charTypesLabel', '字符类型')}
							</span>
							<div className="flex flex-wrap gap-1.5">
								<TypeChip label={t('passwordStrength.lower', '小写 a-z')} active={charTypes.lower} />
								<TypeChip label={t('passwordStrength.upper', '大写 A-Z')} active={charTypes.upper} />
								<TypeChip label={t('passwordStrength.digits', '数字 0-9')} active={charTypes.digits} />
								<TypeChip label={t('passwordStrength.symbols', '符号 !..~')} active={charTypes.symbols} />
								<TypeChip label={t('passwordStrength.other', '其他 (中文/Emoji)')} active={charTypes.other} />
							</div>
						</div>

						{/* ─── 提示信息 ─── */}
						<div
							className={cn(
								"rounded-sm border border-border bg-bg-raised",
								"px-3 py-2 text-[11.5px] leading-[1.6] text-fg-muted",
							)}
						>
							<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
								{t('passwordStrength.noteTitle', '评估说明')}
							</div>
							<ul className="list-disc pl-4 space-y-0.5">
								<li>
									{t('passwordStrength.note1', '熵假设密码在所属字符集内均匀随机, 真实密码若包含字典词 / 个人信息会被高估')}
								</li>
								<li>
									{t('passwordStrength.note2', '破解时间按离线 GPU 暴力破解 (1e10 次/秒) 估算, 在线攻击通常更慢')}
								</li>
								<li>
									{t('passwordStrength.note3', '其他字符 (中文 / Emoji) 按字符集 100 估算, 仅作粗略上限参考')}
								</li>
								<li>{t('passwordStrength.note4', '所有计算在本地浏览器完成, 不上传任何数据')}</li>
							</ul>
						</div>
					</div>
				</div>
			</Panel>
		</ToolLayout>
	);
};

PasswordStrength.displayName = "PasswordStrength";

/* ═══════════════════════════════════════════════════════════════
   MetricCard — 单条指标 (label + 大字号 value + hint)
   ═══════════════════════════════════════════════════════════════ */

interface MetricCardProps {
	label: string;
	value: string;
	hint?: string;
	valueClassName?: string;
}

const MetricCard = ({
	label,
	value,
	hint,
	valueClassName,
}: MetricCardProps) => {
	return (
		<div
			className={cn(
				"flex flex-col gap-0.5",
				"rounded-sm border border-border bg-bg-raised",
				"px-3 py-2",
			)}
		>
			<span className="text-[10px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
				{label}
			</span>
			<span
				className={cn(
					"font-mono text-[15px] font-medium text-fg leading-tight",
					valueClassName,
				)}
			>
				{value}
			</span>
			{hint && (
				<span className="text-[10px] text-fg-faint">{hint}</span>
			)}
		</div>
	);
};

MetricCard.displayName = "MetricCard";

/* ═══════════════════════════════════════════════════════════════
   TypeChip — 字符类型 chip (active / inactive 两态)
   ═══════════════════════════════════════════════════════════════ */

interface TypeChipProps {
	label: string;
	active: boolean;
}

/**
 * 字符类型指示 chip
 *
 * - active: 实色背景 + 强对比文字
 * - inactive: 描边 + 灰文字, 表示未在密码中出现
 */
const TypeChip = ({ label, active }: TypeChipProps) => {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1 rounded-sm",
				"px-2 py-0.5 text-[11px] font-medium",
				"border transition-colors",
				active
					? "border-ok-soft bg-ok-soft/30 text-ok"
					: "border-border bg-bg-raised text-fg-faint",
			)}
		>
			<span
				className={cn(
					"inline-block h-1.5 w-1.5 rounded-full",
					active ? "bg-ok" : "bg-fg-faint",
				)}
				aria-hidden="true"
			/>
			{label}
		</span>
	);
};

TypeChip.displayName = "TypeChip";
