import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Phone as PhoneIcon,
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
import { parsePhone, type CountryCode, type PhoneInfo } from "./lib";

/**
 * Phone — 电话号码解析页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (校验 / 电话号码) + 工具栏按钮
 * - 主体单列:
 *     - 输入条: 电话号码字符串 (允许 +前缀 / 空格 / 短横线 / 括号)
 *     - 默认国家选择: 6 个支持的国家
 *     - 字段拆分: raw / e164 / country / areaCode / formatted / valid
 *     - 速查表: 各国典型号码示例 (点击载入)
 * - parsePhone 不抛错, valid 字段直接驱动 UI 状态
 */

/** 默认国家选项 */
const COUNTRIES: ReadonlyArray<{
	code: CountryCode;
	label: string;
	flag: string;
	dial: string;
}> = [
	{ code: "CN", label: "中国 (China)", flag: "🇨🇳", dial: "+86" },
	{ code: "US", label: "美国 (United States)", flag: "🇺🇸", dial: "+1" },
	{ code: "JP", label: "日本 (Japan)", flag: "🇯🇵", dial: "+81" },
	{ code: "GB", label: "英国 (United Kingdom)", flag: "🇬🇧", dial: "+44" },
	{ code: "DE", label: "德国 (Germany)", flag: "🇩🇪", dial: "+49" },
	{ code: "FR", label: "法国 (France)", flag: "🇫🇷", dial: "+33" },
];

/** 速查表预设 (国别典型示例) */
const PRESETS: ReadonlyArray<{
	input: string;
	country: CountryCode;
	hint: string;
}> = [
	{ input: "13800138000", country: "CN", hint: "中国 11 位手机号" },
	{ input: "+86 138 0013 8000", country: "CN", hint: "中国 E.164 形式" },
	{ input: "(415) 555-2671", country: "US", hint: "美国 10 位号" },
	{ input: "+1 415 555 2671", country: "US", hint: "美国 E.164" },
	{ input: "03-1234-5678", country: "JP", hint: "日本固话" },
	{ input: "+44 20 7946 0958", country: "GB", hint: "英国伦敦号" },
	{ input: "+49 30 12345678", country: "DE", hint: "德国柏林号" },
	{ input: "+33 1 23 45 67 89", country: "FR", hint: "法国号" },
];

const SAMPLE_INPUT = PRESETS[0].input;
const SAMPLE_COUNTRY: CountryCode = "CN";

interface ParseState {
	info: PhoneInfo;
	empty: boolean;
}

const runParse = (input: string, country: CountryCode): ParseState => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return {
			empty: true,
			info: {
				raw: "",
				e164: "",
				country: "",
				areaCode: undefined,
				valid: false,
				formatted: "",
			},
		};
	}
	return { empty: false, info: parsePhone(trimmed, country) };
};

export const Phone = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [country, setCountry] = useState<CountryCode>(SAMPLE_COUNTRY);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(() => runParse(input, country), [input, country]);
	const { info, empty } = result;

	const handleSample = () => {
		setInput(SAMPLE_INPUT);
		setCountry(SAMPLE_COUNTRY);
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

	const handleCopyAll = async () => {
		if (empty) return;
		const lines = [
			`输入        ${info.raw}`,
			`E.164       ${info.e164}`,
			`国家        ${info.country}`,
			`区号        ${info.areaCode ?? "—"}`,
			`格式化      ${info.formatted}`,
			`合规        ${info.valid ? "是" : "否"}`,
		];
		await handleCopy("all", lines.join("\n"));
	};

	const status: "ok" | "err" | "idle" = empty
		? "idle"
		: info.valid
			? "ok"
			: "err";

	return (
		<ToolLayout
			title={t('tools.phone.name')}
			category={t('groups.validator')}
			icon={<PhoneIcon size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					{/* 默认国家选择 */}
					<label className="flex items-center gap-1.5 text-[11px] text-fg-muted select-none">
						<span>{t('phone.countryLabel')}</span>
						<select
							value={country}
							onChange={(e) => setCountry(e.target.value as CountryCode)}
							className="h-[22px] px-1.5 rounded-sm border border-border-strong bg-bg-raised text-fg text-[11px] font-mono outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-line focus-visible:outline-offset-1"
							aria-label={t('phone.countryLabel')}
						>
							{COUNTRIES.map((c) => (
								<option key={c.code} value={c.code}>
									{c.code} {c.dial}
								</option>
							))}
						</select>
					</label>

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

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
							copiedKey === "all" ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopyAll}
						disabled={empty}
					>
						{copiedKey === "all" ? t('common.copied') : t('common.copyAll')}
					</Button>
				</>
			}
			footer={
				<span>
					支持 6 国 (CN / US / JP / GB / DE / FR) · 输入含 +xx 时自动识别国家, 否则按"默认国家"解析
				</span>
			}
		>
			<Panel
				title="phone"
				lang={info.country || country}
				rightMeta={
					status === "ok" ? (
						<StatusBadge state="ok">{t('phone.status.valid')}</StatusBadge>
					) : status === "err" ? (
						<StatusBadge state="err">{t('phone.status.invalid')}</StatusBadge>
					) : (
						<Chip variant="default" size="sm">
							{t('common.waitingInput')}
						</Chip>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* 输入条 */}
					<div className="mb-3 flex items-center gap-2">
						<label
							htmlFor="phone-input"
								className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
							>
								{t('phone.inputLabel', '号码')}
							</label>
							<Input
								id="phone-input"
								mono
								value={input}
								onChange={(e) => setInput(e.target.value)}
								placeholder={t('phone.inputPlaceholder')}
								className="flex-1"
								aria-label={t('phone.inputPlaceholder')}
							/>
					</div>

					{!empty && !info.valid && (
						<div className="mb-3 flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
							<AlertCircle
								size={12}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>
								位数 / 字符集校验未通过 — 请检查国家选择是否正确
							</span>
						</div>
					)}

					{!empty && (
						<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
							<Section title={t('phone.fieldsTitle', '字段拆分')}>
									<FieldRow
										label={t('phone.labels.international', '原始')}
										value={info.raw || "—"}
										copied={copiedKey === "raw"}
										onCopy={() => handleCopy("raw", info.raw)}
									/>
									<FieldRow
										label={t('phone.labels.e164')}
										value={info.e164 || "—"}
										copied={copiedKey === "e164"}
										onCopy={() => handleCopy("e164", info.e164)}
									/>
									<FieldRow
										label={t('phone.labels.country')}
										value={info.country || "—"}
										copied={copiedKey === "country"}
										onCopy={() => handleCopy("country", info.country)}
									/>
									<FieldRow
										label={t('phone.labels.national', '区号')}
										value={info.areaCode ?? "—"}
										copied={copiedKey === "area"}
										onCopy={() =>
											handleCopy("area", info.areaCode ?? "")
										}
									/>
								</Section>

							<Section title="规范化">
								<div className="rounded-sm border border-border bg-bg-surface px-3 py-3 flex flex-col gap-1">
									<div className="text-[10px] font-medium text-fg-subtle uppercase tracking-[0.12em]">
										格式化展示
									</div>
									{info.formatted ? (
										<div className="flex items-center gap-2">
											<span className="font-mono text-[18px] text-fg break-all flex-1 select-all">
												{info.formatted}
											</span>
											<button
												type="button"
												onClick={() =>
													handleCopy("formatted", info.formatted)
												}
												className="inline-flex items-center gap-1 h-[22px] px-2 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[11px] transition-colors duration-100"
													title={t('common.copy')}
												>
													{copiedKey === "formatted" ? (
														<Check size={11} strokeWidth={2} />
													) : (
														<Copy size={11} strokeWidth={1.5} />
													)}
													{copiedKey === "formatted" ? t('common.copied') : t('common.copy')}
											</button>
										</div>
									) : (
										<span className="font-mono text-[14px] text-fg-faint">
											(无法格式化)
										</span>
									)}
								</div>

								<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fg-muted">
									<span>
										{t('phone.labels.valid')}:{" "}
										<span
											className={
												info.valid
													? "text-ok font-medium"
													: "text-err font-medium"
											}
										>
											{info.valid ? t('common.valid') : t('common.invalid')}
										</span>
									</span>
									{info.e164 && (
										<span>
											E.164 长度:{" "}
											<span className="font-mono text-fg">
												{info.e164.length}
											</span>
										</span>
									)}
								</div>
							</Section>
						</div>
					)}

					<Section title="速查表 (点击载入)" className="mt-3">
						<div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
							{PRESETS.map((p, i) => (
								<button
									key={`${p.input}-${i}`}
									type="button"
									onClick={() => {
										setInput(p.input);
										setCountry(p.country);
									}}
									className="flex items-center gap-2 px-2 py-1.5 rounded-xs hover:bg-bg-hover text-left transition-colors duration-100"
									title={p.hint}
								>
									<span className="text-[10.5px] text-fg-muted w-6 shrink-0 font-mono">
										{p.country}
									</span>
									<span className="font-mono text-[11.5px] text-fg flex-1 truncate">
										{p.input}
									</span>
									<span className="text-[10.5px] text-fg-faint shrink-0 hidden sm:inline">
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

Phone.displayName = "Phone";

/* ═══════════════════════════════════════════════════════════════
   字段单行
   ═══════════════════════════════════════════════════════════════ */

interface FieldRowProps {
	label: string;
	value: string;
	copied: boolean;
	onCopy: () => void;
}

const FieldRow = ({ label, value, copied, onCopy }: FieldRowProps) => {
	const isPlaceholder = value === "—" || value === "";
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0 w-16">
				{label}
			</span>
			<span
				className={
					isPlaceholder
						? "flex-1 font-mono text-[12.5px] text-fg-faint"
						: "flex-1 font-mono text-[12.5px] text-fg break-all"
				}
			>
				{value || "—"}
			</span>
			<button
				type="button"
				onClick={onCopy}
				disabled={isPlaceholder}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] disabled:opacity-50 disabled:pointer-events-none transition-colors duration-100"
				title={`复制 ${label}`}
			>
				{copied ? (
					<Check size={10} strokeWidth={2} />
				) : (
					<Copy size={10} strokeWidth={1.5} />
				)}
			</button>
		</div>
	);
};
