import { useEffect, useMemo, useState } from "react";
import {
	Check,
	Copy,
	Calendar,
	RefreshCw,
	Trash2,
	AlertCircle,
	Clock,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { parseDate, dateToForms, type DateForms } from "./lib";

/**
 * DateTime — 日期时间多格式互转页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / 日期时间) + 工具栏按钮
 * - 主体单列:
 *     - 输入条: 时间字符串 / 时间戳 (10 位秒 / 13 位毫秒) / ISO / RFC2822
 *     - "现在" 按钮: 把输入设为当前时间的 ISO 串
 *     - 输出区: 6 行并行展示 unixSec / unixMs / iso / utc / local / rfc2822
 * - parseDate 自动识别: 纯数字 → 时间戳; 其它 → Date 构造器
 * - 错误处理: 解析失败时给出友好错误信息, 不让组件崩溃
 */

const SAMPLE_INPUT = "2024-01-15T12:00:00Z";

interface ParseResult {
	ok: boolean;
	forms?: DateForms;
	date?: Date;
	error?: string;
	empty?: boolean;
}

/**
 * 把输入字符串解析为 DateForms
 *
 * - 纯数字 (含可选符号 / 小数点) → 当作时间戳, 10 位以内当秒, 11+ 位当毫秒
 * - 其它 → 直接传给 parseDate
 */
const runParse = (input: string): ParseResult => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return { ok: true, empty: true };
	}
	try {
		// 纯数字 (允许前导 +/-) → 按时间戳处理
		if (/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) {
			const n = Number(trimmed);
			if (!Number.isFinite(n)) {
				return { ok: false, error: `"${trimmed}" 不是有限数字` };
			}
			// 10 位以内当秒, 否则当毫秒 (经验阈值: 2001-09-09 后秒数为 10 位)
			const isSec = Math.abs(n) < 1e11;
			const ms = isSec ? n * 1000 : n;
			const d = parseDate(ms);
			return { ok: true, date: d, forms: dateToForms(d) };
		}
		const d = parseDate(trimmed);
		return { ok: true, date: d, forms: dateToForms(d) };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

/** 输出行定义 */
interface OutputRowDef {
	key: keyof DateForms;
	label: string;
	hint: string;
}

const OUTPUT_ROWS: ReadonlyArray<OutputRowDef> = [
	{ key: "unixSec", label: "Unix 秒", hint: "Unix 秒级时间戳 (向下取整)" },
	{ key: "unixMs", label: "Unix 毫秒", hint: "Unix 毫秒级时间戳" },
	{ key: "iso", label: "ISO 8601", hint: "标准 ISO 字符串 (含毫秒, 末尾 Z)" },
	{ key: "utc", label: "UTC", hint: "UTC 字符串 (RFC 1123 风格)" },
	{ key: "local", label: "本地时间", hint: "运行环境时区下的本地化字符串" },
	{ key: "rfc2822", label: "RFC 2822", hint: "邮件协议常用格式" },
];

export const DateTime = () => {
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);
	/** 用于展示当前时区 (在客户端首次挂载后取一次) */
	const [tz, setTz] = useState<string>("");

	useEffect(() => {
		try {
			const t = Intl.DateTimeFormat().resolvedOptions().timeZone;
			setTz(t || "");
		} catch {
			setTz("");
		}
	}, []);

	const result = useMemo(() => runParse(input), [input]);

	const handleSample = () => setInput(SAMPLE_INPUT);
	const handleClear = () => setInput("");
	const handleNow = () => {
		// 用当前时刻的 ISO 8601 串作为输入, 与 parse 链路对齐
		setInput(new Date().toISOString());
	};

	const handleCopy = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyAll = async () => {
		if (!result.forms) return;
		const f = result.forms;
		const lines = OUTPUT_ROWS.map(
			(r) => `${r.label.padEnd(10)} ${String(f[r.key])}`,
		);
		await handleCopy("all", lines.join("\n"));
	};

	const isEmpty = result.empty === true;
	const hasError = result.ok === false;
	const forms = result.forms;

	return (
		<ToolLayout
			title="日期时间"
			category="转换器"
			icon={<Calendar size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Clock size={11} strokeWidth={1.5} />}
						onClick={handleNow}
						title="使用当前时刻 (ISO)"
					>
						现在
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title="加载示例时间"
					>
						示例
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title="清空输入"
					>
						清空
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
						disabled={!forms}
					>
						{copiedKey === "all" ? "已复制" : "复制全部"}
					</Button>
				</>
			}
			footer={
				<span>
					自动识别: 纯数字 → 时间戳 (10 位秒 / 13 位毫秒); 其它 → Date 构造器
					{tz && (
						<>
							{" "}
							· 当前时区: <span className="font-mono">{tz}</span>
						</>
					)}
				</span>
			}
		>
			<Panel
				title="datetime"
				lang="ANY → ALL"
				rightMeta={
					hasError ? (
						<StatusBadge state="err">解析错误</StatusBadge>
					) : forms ? (
						<StatusBadge state="ok">已解析</StatusBadge>
					) : (
						<Chip variant="default" size="sm">
							等待输入
						</Chip>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* 输入条 */}
					<div className="mb-3 flex items-center gap-2">
						<label
							htmlFor="dt-input"
							className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
						>
							时间
						</label>
						<Input
							id="dt-input"
							mono
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder="例如 2024-01-15T12:00:00Z 或 1705320000 或 1705320000000"
							className="flex-1"
							aria-label="日期时间输入"
						/>
					</div>

					{hasError && (
						<div className="mb-3 flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
							<AlertCircle
								size={12}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>{result.error}</span>
						</div>
					)}

					{forms && (
						<Section title="并行输出">
							{OUTPUT_ROWS.map((r) => {
								const v = String(forms[r.key]);
								return (
									<OutputRow
										key={r.key}
										label={r.label}
										hint={r.hint}
										value={v}
										copied={copiedKey === r.key}
										onCopy={() => handleCopy(r.key, v)}
									/>
								);
							})}
						</Section>
					)}

					{forms && result.date && (
						<Section title="元信息" className="mt-3">
							<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-fg-muted">
								<span>
									星期:{" "}
									<span className="font-mono text-fg">
										{["日", "一", "二", "三", "四", "五", "六"][
											result.date.getDay()
										]}
									</span>
								</span>
								<span>
									距今:{" "}
									<span className="font-mono text-fg">
										{relativeTo(result.date)}
									</span>
								</span>
								<span>
									年内第:{" "}
									<span className="font-mono text-fg">
										{dayOfYear(result.date)} 天
									</span>
								</span>
								<span>
									ISO 周:{" "}
									<span className="font-mono text-fg">
										W{isoWeek(result.date)}
									</span>
								</span>
							</div>
						</Section>
					)}

					{isEmpty && (
						<div className="rounded-md border border-border bg-bg-surface px-4 py-6 text-center text-fg-faint text-[12px]">
							请输入时间字符串或时间戳, 或点击"现在"载入当前时刻
						</div>
					)}
				</div>
			</Panel>
		</ToolLayout>
	);
};

DateTime.displayName = "DateTime";

/* ═══════════════════════════════════════════════════════════════
   单行输出
   ═══════════════════════════════════════════════════════════════ */

interface OutputRowProps {
	label: string;
	hint: string;
	value: string;
	copied: boolean;
	onCopy: () => void;
}

const OutputRow = ({ label, hint, value, copied, onCopy }: OutputRowProps) => {
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span
				className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0 w-24"
				title={hint}
			>
				{label}
			</span>
			<span className="flex-1 font-mono text-[12.5px] text-fg break-all select-all">
				{value}
			</span>
			<button
				type="button"
				onClick={onCopy}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] transition-colors duration-100"
				title={`复制 ${label}`}
			>
				{copied ? (
					<Check size={10} strokeWidth={2} />
				) : (
					<Copy size={10} strokeWidth={1.5} />
				)}
				{copied ? "已复制" : "复制"}
			</button>
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   元信息计算
   ═══════════════════════════════════════════════════════════════ */

/**
 * "X 时间前 / 后" 友好相对描述
 */
const relativeTo = (d: Date): string => {
	const diffMs = d.getTime() - Date.now();
	const past = diffMs < 0;
	const abs = Math.abs(diffMs);
	const sec = Math.floor(abs / 1000);
	if (sec < 60) return past ? `${sec} 秒前` : `${sec} 秒后`;
	const min = Math.floor(sec / 60);
	if (min < 60) return past ? `${min} 分钟前` : `${min} 分钟后`;
	const h = Math.floor(min / 60);
	if (h < 24) return past ? `${h} 小时前` : `${h} 小时后`;
	const day = Math.floor(h / 24);
	if (day < 30) return past ? `${day} 天前` : `${day} 天后`;
	const month = Math.floor(day / 30);
	if (month < 12) return past ? `${month} 个月前` : `${month} 个月后`;
	const year = Math.floor(day / 365);
	return past ? `${year} 年前` : `${year} 年后`;
};

/**
 * 一年中的第 N 天 (1-based)
 */
const dayOfYear = (d: Date): number => {
	const start = new Date(d.getFullYear(), 0, 0);
	const diff = d.getTime() - start.getTime();
	return Math.floor(diff / (24 * 60 * 60 * 1000));
};

/**
 * ISO 8601 周数 (周一为一周开始)
 *
 * 算法: 把日期对齐到本周四, 与该年第一个周四比较
 */
const isoWeek = (d: Date): number => {
	const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
	const dayNum = target.getUTCDay() || 7;
	target.setUTCDate(target.getUTCDate() + 4 - dayNum);
	const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
	const week = Math.ceil(
		((target.getTime() - yearStart.getTime()) / (24 * 60 * 60 * 1000) + 1) / 7,
	);
	return week;
};
