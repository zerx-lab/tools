import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Network, RefreshCw, Check } from "lucide-react";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { generateMac, isValidMac, normalizeMac, type MacOpts } from "./lib";

/**
 * MacAddress — MAC 地址生成 / 归一化页面
 *
 * 设计要点:
 * - 左侧: 数量滑块 + 分隔符 segmented + 大小写开关 + 前缀输入
 *         + 归一化输入框 (粘贴任意格式 → 立即看到统一输出)
 * - 右侧: 多行结果列表, 行级复制 + 全部复制
 * - 任意参数变化都会重新生成
 */

/** 数量滑块取值范围 */
const MIN_COUNT = 1;
const MAX_COUNT = 50;

/** 分隔符选项 */
const SEPARATOR_OPTIONS: Array<{
	label: string;
	value: NonNullable<MacOpts["separator"]>;
	hint: string;
}> = [
	{ label: ":", value: ":", hint: "IEEE" },
	{ label: "-", value: "-", hint: "Win" },
	{ label: ".", value: ".", hint: "Cisco" },
	{ label: "无", value: "", hint: "raw" },
];

export const MacAddress = () => {
	const { t } = useTranslation();
	const [count, setCount] = useState<number>(5);
	const [separator, setSeparator] =
		useState<NonNullable<MacOpts["separator"]>>(":");
	const [uppercase, setUppercase] = useState<boolean>(true);
	const [prefix, setPrefix] = useState<string>("");
	const [normalizeInput, setNormalizeInput] = useState<string>("");
	const [results, setResults] = useState<string[]>([]);
	const [error, setError] = useState<string>("");
	const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
	const [copiedAll, setCopiedAll] = useState(false);

	/** 重新生成 */
	const regenerate = useCallback(() => {
		setError("");
		try {
			const opts: MacOpts = {
				separator,
				uppercase,
				prefix: prefix.trim() || undefined,
			};
			const arr: string[] = [];
			for (let i = 0; i < count; i++) {
				arr.push(generateMac(opts));
			}
			setResults(arr);
		} catch (err) {
			setResults([]);
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [count, separator, uppercase, prefix]);

	useEffect(() => {
		regenerate();
	}, [regenerate]);

	const handleCopyOne = async (index: number) => {
		const value = results[index];
		if (!value) return;
		const ok = await copyToClipboard(value);
		if (ok) {
			setCopiedIndex(index);
			window.setTimeout(() => setCopiedIndex(null), 1200);
		}
	};

	const handleCopyAll = async () => {
		if (results.length === 0) return;
		const ok = await copyToClipboard(results.join("\n"));
		if (ok) {
			setCopiedAll(true);
			window.setTimeout(() => setCopiedAll(false), 1200);
		}
	};

	/* 归一化输出 — 实时计算 */
	const normalizeResult = (() => {
		if (!normalizeInput.trim()) return { ok: true as const, value: "" };
		if (!isValidMac(normalizeInput)) {
			return { ok: false as const, error: "无法识别的 MAC 格式" };
		}
		try {
			return {
				ok: true as const,
				value: normalizeMac(normalizeInput, { separator, uppercase }),
			};
		} catch (err) {
			return {
				ok: false as const,
				error: err instanceof Error ? err.message : String(err),
			};
		}
	})();

	return (
		<ToolLayout
			title={t('tools.mac-address.name')}
			category={t('groups.generator')}
			icon={<Network size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
							onClick={regenerate}
							title={t('macAddress.generateBtn')}
						>
							{t('macAddress.generateBtn')}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copiedAll ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopyAll}
						disabled={results.length === 0}
					>
						{copiedAll ? t('common.copied') : t('common.copyAll')}
					</Button>
				</>
			}
		>
			<div className="grid flex-1 min-h-0 grid-cols-2">
				{/* ═══ 左: 表单 ═══ */}
				<Panel
					title="options"
					lang="config"
					className="border-r border-border"
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-5 px-4 py-4">
							{/* 数量 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
										<label
											htmlFor="mac-count"
											className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
										>
											{t('macAddress.options.count')}
										</label>
									<span className="font-mono text-[11px] text-fg">
										{count}{" "}
										<span className="text-fg-faint">
											({MIN_COUNT}..{MAX_COUNT})
										</span>
									</span>
								</div>
								<input
									id="mac-count"
									type="range"
									min={MIN_COUNT}
									max={MAX_COUNT}
									step={1}
									value={count}
									onChange={(e) => setCount(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label="生成数量"
								/>
							</div>

							{/* 分隔符 */}
							<FormRow label={t('macAddress.options.separator')}>
								<div className="grid grid-cols-4 gap-1.5">
									{SEPARATOR_OPTIONS.map((opt) => {
										const active = opt.value === separator;
										return (
											<button
												key={opt.value || "raw"}
												type="button"
												onClick={() => setSeparator(opt.value)}
												className={cn(
													"flex flex-col items-center gap-0.5 rounded-sm border",
													"px-2 py-1.5 transition-colors",
													active
														? "border-accent bg-accent-soft text-accent"
														: "border-border-strong bg-bg-raised text-fg-muted hover:bg-bg-hover",
												)}
											>
												<span className="font-mono text-[12px] font-medium">
													{opt.label}
												</span>
												<span className="text-[10px] text-fg-faint">
													{opt.hint}
												</span>
											</button>
										);
									})}
								</div>
							</FormRow>

							{/* 大小写 */}
							<FormRow label="大小写">
								<label
									className={cn(
										"flex items-center gap-2 cursor-pointer select-none",
										"rounded-sm border border-border bg-bg-raised",
										"px-2.5 py-1.5",
										"hover:bg-bg-hover transition-colors",
									)}
								>
									<input
										type="checkbox"
										checked={uppercase}
										onChange={(e) => setUppercase(e.target.checked)}
										className="accent-accent"
									/>
									<span className="flex-1 text-[12px] text-fg">大写</span>
									<span className="font-mono text-[10.5px] text-fg-faint">
										A-F
									</span>
								</label>
							</FormRow>

							{/* 前缀 */}
							<FormRow
								label={t('macAddress.options.prefix')}
								hint="可选, 例如 00:1A:2B"
							>
								<Input
									value={prefix}
									onChange={(e) => setPrefix(e.target.value)}
									placeholder="例如: 00:1A:2B"
									mono
									aria-label="MAC 前缀"
								/>
							</FormRow>

							{/* 归一化 */}
							<FormRow
								label={t('macAddress.normalizeLabel', '归一化')}
								hint={t('macAddress.normalizeHint', '粘贴任意格式 → 转为当前格式')}
							>
								<Input
									value={normalizeInput}
									onChange={(e) => setNormalizeInput(e.target.value)}
									placeholder="例如: aabb.ccdd.eeff"
									mono
									aria-label="待归一化 MAC"
								/>
								{normalizeInput && (
									<div
										className={cn(
											"mt-1.5 rounded-sm border px-2.5 py-1.5",
											"font-mono text-[12px]",
											normalizeResult.ok
												? "border-border bg-bg-code text-fg"
												: "border-err-soft bg-err-soft/30 text-err",
										)}
									>
										{normalizeResult.ok
												? normalizeResult.value || t('common.waitingInput')
											: normalizeResult.error}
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

				{/* ═══ 右: 结果列表 ═══ */}
				<Panel
					title="results"
					lang={`${results.length} 项`}
					rightMeta={
						results.length > 0 ? (
							<StatusBadge state="ok">{t('common.valid', '已生成')}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t('common.waitingInput', '等待')}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<table className="w-full font-mono text-[12.5px]">
							<tbody>
								{results.map((mac, i) => {
									const copied = copiedIndex === i;
									return (
										<tr
											key={`${i}-${mac}`}
											className={cn(
												"border-b border-border last:border-0",
												"hover:bg-bg-hover transition-colors",
											)}
										>
											<td
												className={cn(
													"w-[40px] min-w-[40px] px-3 py-2 align-top",
													"border-r border-border",
													"text-[11px] text-fg-faint text-right",
												)}
											>
												{i + 1}
											</td>
											<td className="px-3 py-2 align-top text-fg break-all select-all">
												{mac}
											</td>
											<td className="w-[40px] px-2 py-1.5 align-top">
												<Button
													variant="ghost"
													size="icon-sm"
													onClick={() => handleCopyOne(i)}
													title={t('common.copy')}
													aria-label={t('common.copy')}
												>
													{copied ? (
														<Check
															size={11}
															strokeWidth={2}
															className="text-ok"
														/>
													) : (
														<Copy size={11} strokeWidth={1.5} />
													)}
												</Button>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

MacAddress.displayName = "MacAddress";
