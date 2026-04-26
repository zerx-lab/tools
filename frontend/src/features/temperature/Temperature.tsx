import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Thermometer,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeView,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import {
	convertTemperature,
	isBelowAbsoluteZero,
	ABSOLUTE_ZERO,
	type Unit,
} from "./lib";

/**
 * Temperature — 温度单位互转页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / 温度) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (数值 + 单位选择) / 右输出 (三种单位并行展示)
 * - 输入侧使用普通 input (不是 CodeArea), 因为温度只是一个数字
 * - 输出侧并行展示 C/F/K 三个单位的结果
 * - 越过物理下限 (绝对零度) 时给出 warn 状态徽章, 但仍计算返回
 * - 错误处理: 解析数字失败 / 非法单位 → 友好显示, 不让组件崩溃
 */

/** 默认示例: 室温 25°C */
const SAMPLE_VALUE = "25";
const SAMPLE_UNIT: Unit = "C";

interface ParseResult {
	ok: boolean;
	value?: number;
	error?: string;
}

/**
 * 解析输入字符串为有限数字
 *
 * 容忍处理:
 * - 前后空白自动剥离
 * - 末尾的单位符号 (°C / °F / K / ℃ / ℉) 被剥离, 不影响解析
 * - 允许逗号或下划线分隔 (例如 "1,234.5")
 *
 * 严格性:
 * - 空串 / 仅符号位 → ok: true 但 value 缺省, 让 UI 显示"等待输入"
 * - 非数字字符 → ok: false 并附错误说明
 */
const parseNumber = (raw: string): ParseResult => {
	const cleaned = raw
		.trim()
		.replace(/[°℃℉]/g, "")
		.replace(/[Cc]$|[Ff]$|[Kk]$/g, "")
		.replace(/[,_]/g, "")
		.trim();
	if (cleaned.length === 0) {
		return { ok: true };
	}
	// 严格数字校验, 避免 Number("12abc") 之类的宽松解析
	if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned)) {
		return {
			ok: false,
			error: `"${cleaned}" 不是合法数字`,
		};
	}
	const n = Number(cleaned);
	if (!Number.isFinite(n)) {
		return {
			ok: false,
			error: `"${cleaned}" 解析为非有限数 (${n})`,
		};
	}
	return { ok: true, value: n };
};

/**
 * 把数字格式化为最多 N 位小数的字符串, 去除尾部多余的 0
 *
 * 例: 32.000 → "32", 273.150 → "273.15", 36.66666666 → "36.666667"
 */
const formatNumber = (n: number, maxFrac = 6): string => {
	if (!Number.isFinite(n)) return String(n);
	if (Number.isInteger(n)) return n.toString();
	const fixed = n.toFixed(maxFrac);
	// 去除尾部 0 与可能的孤立小数点
	return fixed.replace(/\.?0+$/, "");
};

export const Temperature = () => {
	const { t } = useTranslation();

	/** 三种温度单位的展示配置 (依赖 t, 放在组件内) */
	const UNITS: ReadonlyArray<{
		key: Unit;
		label: string;
		short: string;
		symbol: string;
		hint: string;
	}> = useMemo(
		() => [
			{
				key: "C",
				label: t("temperature.labels.celsius"),
				short: "Celsius",
				symbol: "°C",
				hint: t(
					"temperature.hintCelsius",
					"水的冰点 0°C / 沸点 100°C，公制日常使用",
				),
			},
			{
				key: "F",
				label: t("temperature.labels.fahrenheit"),
				short: "Fahrenheit",
				symbol: "°F",
				hint: t(
					"temperature.hintFahrenheit",
					"水的冰点 32°F / 沸点 212°F，美制日常使用",
				),
			},
			{
				key: "K",
				label: t("temperature.labels.kelvin"),
				short: "Kelvin",
				symbol: "K",
				hint: t(
					"temperature.hintKelvin",
					"绝对温标，0 K = 绝对零度，步长与摄氏度相同",
				),
			},
		],
		[t],
	);

	const [from, setFrom] = useState<Unit>(SAMPLE_UNIT);
	const [input, setInput] = useState<string>(SAMPLE_VALUE);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const parsed = useMemo(() => parseNumber(input), [input]);

	/**
	 * 计算三种单位下的输出
	 *
	 * 如果输入解析失败 / 为空, 三个单位都给空字符串.
	 */
	const outputs = useMemo(() => {
		if (!parsed.ok || parsed.value === undefined) {
			return UNITS.map((u) => ({ ...u, text: "", value: NaN }));
		}
		return UNITS.map((u) => {
			try {
				const v = convertTemperature(parsed.value as number, from, u.key);
				return { ...u, text: formatNumber(v), value: v };
			} catch (err) {
				return {
					...u,
					text: `! ${err instanceof Error ? err.message : String(err)}`,
					value: NaN,
				};
			}
		});
	}, [parsed, from, UNITS]);

	/** 是否低于物理下限 (用于 warn 提示) */
	const belowZero = useMemo(() => {
		if (!parsed.ok || parsed.value === undefined) return false;
		return isBelowAbsoluteZero(parsed.value, from);
	}, [parsed, from]);

	/* ─── 工具栏动作 ─── */

	const handleClear = () => setInput("");

	const handleSample = () => {
		setInput(SAMPLE_VALUE);
		setFrom(SAMPLE_UNIT);
	};

	const handleCopyAll = async () => {
		if (!parsed.ok || parsed.value === undefined) return;
		const text = outputs
			.map((o) => `${o.label.padEnd(8)} ${o.text} ${o.symbol}`)
			.join("\n");
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey("all");
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyOne = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	return (
		<ToolLayout
			title={t("tools.temperature.name")}
			category={t("groups.converter")}
			icon={<Thermometer size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("temperature.sampleTitle", "加载示例数据（室温 25°C）")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("temperature.clearTitle", "清空输入")}
					>
						{t("common.clear")}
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
						disabled={!parsed.ok || parsed.value === undefined}
					>
						{copiedKey === "all" ? t("common.copied") : t("common.copyAll")}
					</Button>
				</>
			}
			footer={
				<span>
					{t(
						"temperature.footer",
						"绝对零度: 0 K = -273.15°C = -459.67°F · 同单位转换不引入浮点误差 · 越界仍计算",
					)}
				</span>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.temp"
						lang={`FROM ${from}`}
						className="border-r border-border"
						rightMeta={
							<div className="flex items-center gap-1.5">
								{parsed.ok ? (
									parsed.value !== undefined ? (
										belowZero ? (
											<StatusBadge state="warn">
												{t("temperature.belowAbsoluteZero", "低于绝对零度")}
											</StatusBadge>
										) : (
											<StatusBadge state="ok">{t("common.valid")}</StatusBadge>
										)
									) : (
										<Chip variant="default" size="sm">
											{t("common.waitingInput")}
										</Chip>
									)
								) : (
									<StatusBadge state="err">{t("common.error")}</StatusBadge>
								)}
							</div>
						}
					>
						<div className="flex h-full flex-col gap-3 bg-bg-code px-4 py-4">
							{/* 数值输入 */}
							<label className="flex flex-col gap-1.5">
								<span className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em]">
									{t("temperature.valueLabel", "数值")}
								</span>
								<input
									type="text"
									inputMode="decimal"
									value={input}
									onChange={(e) => setInput(e.target.value)}
									placeholder={t("temperature.inputPlaceholder")}
									aria-label={t("temperature.inputAriaLabel", "温度数值")}
									className="h-8 px-2.5 rounded-sm border border-border-strong bg-bg-raised text-fg font-mono text-[13px] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-line focus-visible:outline-offset-1 placeholder:text-fg-faint"
								/>
							</label>

							{/* 单位选择 */}
							<div className="flex flex-col gap-1.5">
								<span className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em]">
									{t("temperature.sourceUnitLabel", "来源单位")}
								</span>
								<div className="grid grid-cols-3 gap-1.5">
									{UNITS.map((u) => {
										const active = u.key === from;
										return (
											<button
												key={u.key}
												type="button"
												onClick={() => setFrom(u.key)}
												title={u.hint}
												className={
													active
														? "flex flex-col items-center gap-0.5 rounded-sm border border-accent bg-accent-soft text-accent px-2 py-2 select-none transition-colors duration-100"
														: "flex flex-col items-center gap-0.5 rounded-sm border border-border-strong bg-bg-raised text-fg-muted hover:text-fg hover:bg-bg-hover px-2 py-2 select-none transition-colors duration-100"
												}
											>
												<span className="font-mono text-[15px] font-semibold">
													{u.symbol}
												</span>
												<span className="text-[10.5px]">{u.label}</span>
											</button>
										);
									})}
								</div>
							</div>

							{/* 物理下限提示 */}
							{belowZero && (
								<div className="rounded-sm border border-warn-soft bg-warn-soft px-3 py-2 text-warn text-[11.5px]">
									{t("temperature.belowZeroHint", {
										input: input.trim(),
										unit: from,
										threshold: ABSOLUTE_ZERO[from],
										defaultValue: `输入温度 ${input.trim()} ${from} 低于该单位下的绝对零度 ${ABSOLUTE_ZERO[from]} ${from}，在物理上不可能实现，转换结果仅供参考。`,
									})}
								</div>
							)}

							{/* 解析错误提示 */}
							{!parsed.ok && (
								<div className="rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px] flex items-start gap-2">
									<AlertCircle
										size={12}
										strokeWidth={1.5}
										className="mt-0.5 shrink-0"
									/>
									<span>{parsed.error}</span>
								</div>
							)}

							{/* 解析说明 */}
							<div className="mt-auto rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11px] leading-[1.6]">
								<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
									{t("temperature.inputHintTitle", "输入说明")}
								</div>
								<ul className="list-disc pl-4 space-y-0.5">
									<li>
										{t(
											"temperature.inputHint1",
											"支持整数 / 小数 / 科学计数（例如 1.5e2）",
										)}
									</li>
									<li>
										{t(
											"temperature.inputHint2",
											"末尾的 °C / °F / K / ℃ / ℉ 会被自动剥离",
										)}
									</li>
									<li>
										{t(
											"temperature.inputHint3",
											"支持千位分隔符 , 与 _（例如 1,234.5）",
										)}
									</li>
								</ul>
							</div>
						</div>
					</Panel>
				}
				right={
					<Panel
						title="output.temp"
						lang="ALL UNITS"
						rightMeta={
							!parsed.ok ? (
								<StatusBadge state="err">{t("common.error")}</StatusBadge>
							) : null
						}
					>
						<div className="scrollbar-thin h-full overflow-auto bg-bg-code">
							{outputs.map((o) => {
								const isSource = o.key === from;
								const isBelow =
									parsed.ok &&
									parsed.value !== undefined &&
									Number.isFinite(o.value) &&
									o.value < ABSOLUTE_ZERO[o.key];
								return (
									<UnitRow
										key={o.key}
										label={o.label}
										short={o.short}
										symbol={o.symbol}
										text={o.text}
										hint={o.hint}
										isSource={isSource}
										belowZero={isBelow}
										copied={copiedKey === o.key}
										onCopy={() => handleCopyOne(o.key, o.text)}
									/>
								);
							})}
							{parsed.ok && parsed.value !== undefined && (
								<MetaRow value={parsed.value} from={from} />
							)}
							{!parsed.ok && (
								<div className="flex h-full flex-col gap-3 px-4 py-4 font-mono text-[12px] leading-[1.6]">
									<div className="flex items-start gap-2 text-err">
										<AlertCircle
											size={14}
											strokeWidth={1.5}
											className="mt-0.5 shrink-0"
										/>
										<div className="flex flex-col gap-1">
											<span className="font-medium">
												{t("temperature.parseErrorTitle", "温度解析失败")}
											</span>
											<span className="text-fg-muted">{parsed.error}</span>
										</div>
									</div>
								</div>
							)}
						</div>
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

Temperature.displayName = "Temperature";

/* ═══════════════════════════════════════════════════════════════
   单个单位的输出行
   ═══════════════════════════════════════════════════════════════ */

interface UnitRowProps {
	label: string;
	short: string;
	symbol: string;
	text: string;
	hint: string;
	isSource: boolean;
	belowZero: boolean;
	copied: boolean;
	onCopy: () => void;
}

const UnitRow = ({
	label,
	short,
	symbol,
	text,
	hint,
	isSource,
	belowZero,
	copied,
	onCopy,
}: UnitRowProps) => {
	const { t } = useTranslation();
	return (
		<div className="flex flex-col gap-1.5 border-b border-border px-3 py-3 last:border-b-0">
			<div className="flex items-center gap-2">
				<span className="text-[11px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
					{label}
				</span>
				<Chip variant="default" size="sm">
					{short}
				</Chip>
				{isSource && (
					<Chip variant="accent" size="sm">
						{t("temperature.sourceUnit", "源单位")}
					</Chip>
				)}
				{belowZero && (
					<Chip variant="warn" size="sm" dot>
						{t("temperature.outOfRange", "越界")}
					</Chip>
				)}
				<span className="flex-1" />
				<button
					type="button"
					onClick={onCopy}
					disabled={!text || text.startsWith("!")}
					className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] disabled:opacity-50 disabled:pointer-events-none transition-colors duration-100"
					title={t("temperature.copyUnit", { label, defaultValue: `复制 ${label}` })}
				>
					{copied ? (
						<Check size={10} strokeWidth={2} />
					) : (
						<Copy size={10} strokeWidth={1.5} />
					)}
					{copied ? t("common.copied") : t("common.copy")}
				</button>
			</div>
			<div className="flex items-baseline gap-1.5" title={hint}>
				{text ? (
					<>
						<span className="font-mono text-[20px] font-semibold text-fg tabular-nums">
							{text.startsWith("!") ? (
								<span className="text-err text-[12px] font-normal">
									{text.slice(2)}
								</span>
							) : (
								text
							)}
						</span>
						{!text.startsWith("!") && (
							<span className="font-mono text-[13px] text-fg-muted">
								{symbol}
							</span>
						)}
					</>
				) : (
					<CodeView
						value=""
						emptyText={t("common.empty")}
						className="!h-auto !px-0 !py-0 bg-transparent"
					/>
				)}
			</div>
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   元信息行 (源单位 + 物理参考点)
   ═══════════════════════════════════════════════════════════════ */

interface MetaRowProps {
	value: number;
	from: Unit;
}

const MetaRow = ({ value, from }: MetaRowProps) => {
	const { t } = useTranslation();

	// 一些常见参考点 (统一以摄氏度为基准, 现场换算到当前源单位以做对比)
	const refs: { label: string; c: number }[] = [
		{ label: t("temperature.refAbsZero", "绝对零度"), c: -273.15 },
		{ label: t("temperature.refWaterFreeze", "水的冰点"), c: 0 },
		{ label: t("temperature.refBodyTemp", "人体体温"), c: 37 },
		{ label: t("temperature.refWaterBoil", "水的沸点"), c: 100 },
	];
	// 找到与当前值最接近的参考点 (在源单位坐标系里比较)
	let closest = refs[0];
	let minDiff = Infinity;
	for (const r of refs) {
		const inFrom = convertTemperature(r.c, "C", from);
		const d = Math.abs(inFrom - value);
		if (d < minDiff) {
			minDiff = d;
			closest = r;
		}
	}

	return (
		<div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-bg-surface px-3 py-2 text-[11px] text-fg-muted">
			<span>
				{t("temperature.metaSourceUnit", "源单位")}:{" "}
				<span className="font-mono text-fg">
					{value} {from}
				</span>
			</span>
			<span>
				{t("temperature.metaClosest", "最接近")}:{" "}
				<span className="font-mono text-fg">
					{closest.label} ({t("temperature.metaDiff", { diff: formatNumber(minDiff, 2), unit: from, defaultValue: `差 ${formatNumber(minDiff, 2)} ${from}` })})
				</span>
			</span>
		</div>
	);
};
