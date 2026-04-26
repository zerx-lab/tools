import { useCallback, useEffect, useState } from "react";
import { Copy, Wand2, RefreshCw, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import {
	generateBatch,
	getUuidVersion,
	type UuidVersion,
} from "./lib";

/**
 * Uuid — UUID 生成器页面
 *
 * 设计要点:
 * - 左侧: 版本选择 + 数量滑块 + 大写开关 + 去横线开关
 * - 右侧: 多行结果列表, 行级复制 + 全部复制
 * - 参数变化自动重新生成, 也可点 "重新生成" 手动刷新
 */

/** 版本选项 */
const VERSION_OPTIONS: Array<{ label: string; value: UuidVersion; hint: string }> = [
	{ label: "v1", value: "v1", hint: "时间戳" },
	{ label: "v4", value: "v4", hint: "随机" },
	{ label: "v7", value: "v7", hint: "时序随机" },
	{ label: "nil", value: "nil", hint: "全 0" },
];

/** 数量滑块取值范围 */
const MIN_COUNT = 1;
const MAX_COUNT = 100;

export const Uuid = () => {
	const { t } = useTranslation();
	const [version, setVersion] = useState<UuidVersion>("v4");
	const [count, setCount] = useState<number>(5);
	const [uppercase, setUppercase] = useState(false);
	const [stripDashes, setStripDashes] = useState(false);
	const [results, setResults] = useState<string[]>([]);
	const [error, setError] = useState<string>("");
	const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
	const [copiedAll, setCopiedAll] = useState(false);

	/** 重新生成 */
	const regenerate = useCallback(() => {
		setError("");
		try {
			let arr = generateBatch(version, count);
			if (uppercase) arr = arr.map((s) => s.toUpperCase());
			if (stripDashes) arr = arr.map((s) => s.replace(/-/g, ""));
			setResults(arr);
		} catch (err) {
			setResults([]);
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [version, count, uppercase, stripDashes]);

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

	/** 当前展示的版本徽标 */
	const versionBadge = (() => {
		const sample = results[0];
		if (!sample) return version.toUpperCase();
		const v = getUuidVersion(sample);
		if (v === null) return "NIL";
		return `v${v}`;
	})();

	return (
		<ToolLayout
			title={t('tools.uuid.name')}
			category={t('groups.generator')}
			icon={<Wand2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={regenerate}
						title={t('uuid.generateBtn')}
					>
						{t('uuid.generateBtn')}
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
						{copiedAll ? t('common.copied') : t('uuid.copyAll')}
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
					rightMeta={
						<span className="font-mono text-[10.5px] text-fg-muted">
							{versionBadge}
						</span>
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-5 px-4 py-4">
							{/* 版本选择 */}
							<FormRow label={t('uuid.options.version')}>
								<div className="grid grid-cols-4 gap-1.5">
									{VERSION_OPTIONS.map((opt) => {
										const active = opt.value === version;
										return (
											<button
												key={opt.value}
												type="button"
												onClick={() => setVersion(opt.value)}
												className={cn(
													"flex flex-col items-center gap-0.5 rounded-sm border",
													"px-2 py-1.5 transition-colors",
													active
														? "border-accent bg-accent-soft text-accent"
														: "border-border-strong bg-bg-raised text-fg-muted hover:bg-bg-hover",
												)}
											>
												<span className="text-[12px] font-medium">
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

							{/* 数量滑块 */}
							<div className="flex flex-col gap-1.5">
								<div className="flex items-baseline justify-between">
									<label
										htmlFor="uuid-count"
										className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted"
									>
										{t('uuid.options.count')}
									</label>
									<span className="font-mono text-[11px] text-fg">
										{count}{" "}
										<span className="text-fg-faint">
											({MIN_COUNT}..{MAX_COUNT})
										</span>
									</span>
								</div>
								<input
									id="uuid-count"
									type="range"
									min={MIN_COUNT}
									max={MAX_COUNT}
									step={1}
									value={count}
									onChange={(e) => setCount(Number(e.target.value))}
									className="w-full accent-accent"
									aria-label={t('uuid.options.count')}
								/>
							</div>

							{/* 格式选项 */}
							<FormRow label={t('uuid.format', '格式')}>
								<div className="flex flex-col gap-1.5">
									<OptionCheckbox
										label={t('uuid.options.uppercase')}
										hint="A-F"
										checked={uppercase}
										onChange={setUppercase}
									/>
									<OptionCheckbox
										label={t('uuid.options.hyphens')}
										hint={t('uuid.removeHyphensHint', '去掉 4 个 -')}
										checked={stripDashes}
										onChange={setStripDashes}
									/>
								</div>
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
					lang={`${results.length} ${t('uuid.items', '项')}`}
					rightMeta={
						results.length > 0 ? (
							<StatusBadge state="ok">{t('uuid.generated', '已生成')}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t('common.waitingInput')}</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<table className="w-full font-mono text-[12.5px]">
							<tbody>
								{results.map((id, i) => {
									const copied = copiedIndex === i;
									return (
										<tr
											key={`${i}-${id}`}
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
												{id}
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

Uuid.displayName = "Uuid";

/* ═══════════════════════════════════════════════════════════════
   OptionCheckbox — 通用选项复选框
   ═══════════════════════════════════════════════════════════════ */

interface OptionCheckboxProps {
	label: string;
	hint?: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}

const OptionCheckbox = ({
	label,
	hint,
	checked,
	onChange,
}: OptionCheckboxProps) => {
	return (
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
				checked={checked}
				onChange={(e) => onChange(e.target.checked)}
				className="accent-accent"
			/>
			<span className="flex-1 text-[12px] text-fg">{label}</span>
			{hint && (
				<span className="font-mono text-[10.5px] text-fg-faint">{hint}</span>
			)}
		</label>
	);
};

OptionCheckbox.displayName = "OptionCheckbox";
