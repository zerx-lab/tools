import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Network,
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
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { expandRange, ipsBetween } from "./lib";

/**
 * Ipv4Range — IPv4 范围展开为最少 CIDR 列表
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (网络 / IPv4 范围扩展) + 工具栏按钮
 * - 主体 IOSplit: 左侧两个 IP 输入 + 总地址数 / 右侧 CIDR 列表
 * - 起始 / 终止 IP 用两个 Input 分开输入, 体验比单 textarea 更直观
 * - 解析失败 / a > b 时给出友好错误信息, 不让组件崩溃
 */

const SAMPLE_START = "192.168.1.0";
const SAMPLE_END = "192.168.1.255";

interface ExpandResult {
	ok: boolean;
	cidrs?: string[];
	count?: number;
	error?: string;
}

const runExpand = (start: string, end: string): ExpandResult => {
	const a = start.trim();
	const b = end.trim();
	if (a.length === 0 || b.length === 0) {
		return { ok: true };
	}
	try {
		const cidrs = expandRange(a, b);
		const count = ipsBetween(a, b);
		return { ok: true, cidrs, count };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const Ipv4Range = () => {
	const { t } = useTranslation();
	const [start, setStart] = useState<string>(SAMPLE_START);
	const [end, setEnd] = useState<string>(SAMPLE_END);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(() => runExpand(start, end), [start, end]);

	const handleClear = () => {
		setStart("");
		setEnd("");
	};
	const handleSample = () => {
		setStart(SAMPLE_START);
		setEnd(SAMPLE_END);
	};

	const handleCopyAll = async () => {
		if (!result.cidrs || result.cidrs.length === 0) return;
		const ok = await copyToClipboard(result.cidrs.join("\n"));
		if (ok) {
			setCopiedKey("all");
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyOne = async (key: string, text: string) => {
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	return (
		<ToolLayout
			title={t("tools.ipv4-range.name")}
			category={t("groups.network")}
			icon={<Network size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("ipv4Range.sampleTitle", "加载示例 IP 范围")}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("ipv4Range.clearTitle", "清空输入")}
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
						disabled={!result.cidrs || result.cidrs.length === 0}
					>
						{copiedKey === "all"
							? t("common.copied", "已复制")
							: t("ipv4Range.copyAll", "复制全部")}
					</Button>
				</>
			}
			footer={
				<span>
					{t(
						"ipv4Range.footer",
						"使用经典贪心算法把任意区间分解为最少数量的 CIDR 块, 起始 IP 必须 ≤ 终止 IP",
					)}
				</span>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.range"
						lang="START → END"
						className="border-r border-border"
						rightMeta={
							result.ok ? (
								result.cidrs ? (
									<StatusBadge state="ok">{t("common.valid")}</StatusBadge>
								) : (
									<Chip variant="default" size="sm">
										{t("common.waitingInput")}
									</Chip>
								)
							) : (
								<StatusBadge state="err">{t("common.invalid")}</StatusBadge>
							)
						}
					>
						<div className="flex h-full flex-col gap-3 bg-bg-code px-4 py-4">
							<label className="flex flex-col gap-1.5">
								<span className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em]">
									{t("ipv4Range.startLabel")}
								</span>
								<Input
									mono
									value={start}
									onChange={(e) => setStart(e.target.value)}
									placeholder={t("ipv4Range.startPlaceholder")}
									aria-label={t("ipv4Range.startLabel")}
								/>
							</label>

							<label className="flex flex-col gap-1.5">
								<span className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em]">
									{t("ipv4Range.endLabel")}
								</span>
								<Input
									mono
									value={end}
									onChange={(e) => setEnd(e.target.value)}
									placeholder={t("ipv4Range.endPlaceholder")}
									aria-label={t("ipv4Range.endLabel")}
								/>
							</label>

							{!result.ok && (
								<div className="flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
									<AlertCircle
										size={12}
										strokeWidth={1.5}
										className="mt-0.5 shrink-0"
									/>
									<span>{result.error}</span>
								</div>
							)}

							{result.ok && result.cidrs && (
								<div className="rounded-sm border border-border bg-bg-surface px-3 py-2 text-[11.5px] text-fg-muted">
									<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
										{t("ipv4Range.statsTitle", "统计")}
									</div>
									<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
										<span>
											{t("ipv4Range.totalCount", {
												count: (result.count ?? 0).toLocaleString("en-US"),
											})}
										</span>
										<span>
											{t("ipv4Range.cidrBlockCount", "CIDR 块数:")}
											{" "}
											<span className="font-mono text-fg">
												{result.cidrs.length}
											</span>
										</span>
									</div>
								</div>
							)}

							<div className="mt-auto rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11px] leading-[1.6]">
								<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
									{t("ipv4Range.inputNote", "输入说明")}
								</div>
								<ul className="list-disc pl-4 space-y-0.5">
									<li>{t("ipv4Range.noteItem1", "两端必须是合法 IPv4 (例如 a.b.c.d)")}</li>
									<li>{t("ipv4Range.noteItem2", "起始 IP 必须 ≤ 终止 IP")}</li>
									<li>{t("ipv4Range.noteItem3", "结果是覆盖该区间的最少 CIDR 块集合")}</li>
								</ul>
							</div>
						</div>
					</Panel>
				}
				right={
					<Panel
						title="output.cidrs"
						lang={
							result.cidrs ? `${result.cidrs.length} BLOCKS` : "ALL CIDR"
						}
						rightMeta={
							!result.ok ? (
								<StatusBadge state="err">{t("common.invalid")}</StatusBadge>
							) : null
						}
					>
						{result.ok ? (
							result.cidrs && result.cidrs.length > 0 ? (
								<div className="scrollbar-thin h-full overflow-auto bg-bg-code">
									{result.cidrs.map((cidr, idx) => (
										<CidrRow
											key={`${cidr}-${idx}`}
											index={idx + 1}
											cidr={cidr}
											copied={copiedKey === `cidr-${idx}`}
											onCopy={() => handleCopyOne(`cidr-${idx}`, cidr)}
										/>
									))}
								</div>
							) : (
								<CodeView
									value=""
									emptyText={t("common.waitingInput")}
									className="bg-bg-code"
								/>
							)
						) : (
							<div className="flex h-full flex-col gap-3 bg-bg-code px-4 py-4 font-mono text-[12px]">
								<div className="flex items-start gap-2 text-err">
									<AlertCircle
										size={14}
										strokeWidth={1.5}
										className="mt-0.5 shrink-0"
									/>
									<div className="flex flex-col gap-1">
										<span className="font-medium">
											{t("ipv4Range.expandFailed", "范围展开失败")}
										</span>
										<span className="text-fg-muted">{result.error}</span>
									</div>
								</div>
							</div>
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

Ipv4Range.displayName = "Ipv4Range";

/* ═══════════════════════════════════════════════════════════════
   单行 CIDR 输出
   ═══════════════════════════════════════════════════════════════ */

interface CidrRowProps {
	index: number;
	cidr: string;
	copied: boolean;
	onCopy: () => void;
}

const CidrRow = ({ index, cidr, copied, onCopy }: CidrRowProps) => {
	const { t } = useTranslation();
	return (
		<div className="flex items-center gap-2 border-b border-border px-3 py-2 last:border-b-0">
			<span className="text-[10.5px] text-fg-faint font-mono w-8 shrink-0 text-right">
				#{index}
			</span>
			<span className="flex-1 font-mono text-[13px] text-fg break-all">
				{cidr}
			</span>
			<button
				type="button"
				onClick={onCopy}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] transition-colors duration-100"
				title={`${t("common.copy")} ${cidr}`}
			>
				{copied ? (
					<Check size={10} strokeWidth={2} />
				) : (
					<Copy size={10} strokeWidth={1.5} />
				)}
				{copied ? t("common.copied", "已复制") : t("common.copy")}
			</button>
		</div>
	);
};
