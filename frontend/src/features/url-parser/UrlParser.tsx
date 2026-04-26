import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Link2,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	Section,
	FormRow,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { cn } from "../../lib/cn";
import { parseUrl, type ParsedUrl } from "./lib";

/**
 * UrlParser — URL 解析页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 操作按钮 (示例 / 清空 / 复制 JSON)
 * - 主体单栏: 上方 URL 输入框, 下方多个 Section 网格展示解析结果
 *   - 基础信息 Section: protocol / host / hostname / port / pathname / origin / username / password
 *   - search / hash Section
 *   - query 表 Section: 列出所有键值对, 重复 key 用 "value, value" 展示
 * - 解析失败时仅显示错误条, 不渲染下方 Section
 * - flush={false} 让主体可滚动
 */
const SAMPLE_URL =
	"https://user:pass@example.com:8080/path/to/page?id=42&tag=ts&tag=react&q=hello%20world#section-2";

interface ParseResult {
	ok: boolean;
	value?: ParsedUrl;
	error?: string;
}

/** 调用 lib.parseUrl 但不抛错; 失败时返回错误信息 */
const runParse = (input: string): ParseResult => {
	if (input.trim().length === 0) return { ok: true };
	try {
		return { ok: true, value: parseUrl(input) };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

/**
 * 把 query 值规范化为字符串 (重复 key 聚合时用逗号 + 空格连接)
 */
const formatQueryValue = (v: string | string[]): string => {
	if (Array.isArray(v)) return v.join(", ");
	return v;
};

export const UrlParser = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_URL);
	const [copied, setCopied] = useState(false);

	const result = useMemo(() => runParse(input), [input]);

	const handleSample = () => setInput(SAMPLE_URL);
	const handleClear = () => setInput("");
	const handleCopy = async () => {
		if (!result.ok || !result.value) return;
		const ok = await copyToClipboard(JSON.stringify(result.value, null, 2));
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	return (
		<ToolLayout
			title={t('tools.url-parser.name')}
			category={t('groups.web')}
			icon={<Link2 size={13} strokeWidth={1.5} />}
			flush={false}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
					>
						{t('common.sample')}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
					>
						{t('common.clear')}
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
						onClick={handleCopy}
						disabled={!result.ok || !result.value}
					>
						{copied ? t('common.copied', '已复制') : t('urlParser.copyJson', '复制 JSON')}
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-3 px-4 py-4">
				{/* ─── URL 输入 ─── */}
				<Section title="URL">
					<FormRow label={t('urlParser.inputLabel', '待解析 URL')}>
						<Input
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder={t('urlParser.inputPlaceholder')}
							mono
							spellCheck={false}
							aria-label={t('urlParser.inputPlaceholder')}
						/>
					</FormRow>
					<div className="flex items-center gap-1.5">
						{result.ok ? (
							result.value ? (
								<StatusBadge state="ok">{t('urlParser.parseSuccess', '解析成功')}</StatusBadge>
							) : (
								<StatusBadge state="idle">{t('common.waitingInput')}</StatusBadge>
							)
						) : (
							<StatusBadge state="err">{t('urlParser.parseFailed', '解析失败')}</StatusBadge>
						)}
					</div>
				</Section>

				{/* ─── 错误信息 ─── */}
				{!result.ok && result.error && (
					<Section>
						<div className="flex items-start gap-2 text-err font-mono text-[12px]">
							<AlertCircle
								size={14}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<div className="flex flex-col gap-1">
								<span className="font-medium">{t('urlParser.parseFailed', 'URL 解析失败')}</span>
								<span className="text-fg-muted whitespace-pre-wrap">
									{result.error}
								</span>
							</div>
						</div>
					</Section>
				)}

				{/* ─── 解析结果 ─── */}
				{result.ok && result.value && (
					<>
						<Section title={t('urlParser.basicInfo', '基础信息')}>
							<KvGrid
								items={[
									{ label: t('urlParser.labels.protocol'), value: result.value.protocol },
									{ label: t('urlParser.labels.origin'), value: result.value.origin },
									{ label: t('urlParser.labels.host'), value: result.value.host },
									{ label: t('urlParser.labels.hostname', 'hostname'), value: result.value.hostname },
									{ label: t('urlParser.labels.port'), value: result.value.port || "—" },
									{ label: t('urlParser.labels.pathname'), value: result.value.pathname },
									{ label: t('urlParser.labels.username', 'username'), value: result.value.username || "—" },
									{ label: t('urlParser.labels.password', 'password'), value: result.value.password || "—" },
								]}
							/>
						</Section>

						<Section title={t('urlParser.searchHash', 'search / hash')}>
							<KvGrid
								items={[
									{ label: t('urlParser.labels.search'), value: result.value.search || "—" },
									{ label: t('urlParser.labels.hash'), value: result.value.hash || "—" },
									{ label: t('urlParser.labels.href', 'href'), value: result.value.href },
								]}
							/>
						</Section>

						<Section title={t('urlParser.queryParams', 'query 参数')}>
							{Object.keys(result.value.query).length === 0 ? (
								<div className="text-fg-faint text-[12px]">{t('common.empty')}</div>
							) : (
								<table className="w-full font-mono text-[12px]">
									<thead>
										<tr className="border-b border-border">
											<th className="w-[200px] px-3 py-1.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-fg-muted">
												{t('urlParser.keyCol', '键')}
											</th>
											<th className="px-3 py-1.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-fg-muted">
												{t('urlParser.valueCol', '值')}
											</th>
											<th className="w-[60px] px-3 py-1.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-fg-muted">
												{t('urlParser.typeCol', '类型')}
											</th>
										</tr>
									</thead>
									<tbody>
										{Object.entries(result.value.query).map(([k, v]) => (
											<tr
												key={k}
												className="border-b border-border last:border-0 hover:bg-bg-hover"
											>
												<td className="px-3 py-1.5 text-fg break-all">{k}</td>
												<td className="px-3 py-1.5 text-fg-muted break-all">
													{formatQueryValue(v)}
												</td>
												<td className="px-3 py-1.5">
													<Chip
														variant={Array.isArray(v) ? "warn" : "default"}
														size="sm"
													>
														{Array.isArray(v) ? `array(${v.length})` : "string"}
													</Chip>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							)}
						</Section>
					</>
				)}
			</div>
		</ToolLayout>
	);
};

UrlParser.displayName = "UrlParser";

/* ═══════════════════════════════════════════════════════════════
   KvGrid — 标签 / 值 网格 (单元格点击可复制)
   ═══════════════════════════════════════════════════════════════ */

interface KvItem {
	label: string;
	value: string;
}

interface KvGridProps {
	items: KvItem[];
}

const KvGrid = ({ items }: KvGridProps) => {
	const { t } = useTranslation();
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const handleCopy = async (label: string, value: string) => {
		if (value === "—") return;
		const ok = await copyToClipboard(value);
		if (ok) {
			setCopiedKey(label);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	return (
		<div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-border rounded-sm overflow-hidden border border-border">
			{items.map((it) => {
				const copied = copiedKey === it.label;
				return (
					<button
						key={it.label}
						type="button"
						onClick={() => handleCopy(it.label, it.value)}
						className={cn(
							"flex items-center gap-3 px-3 py-2 text-left bg-bg-raised hover:bg-bg-hover transition-colors",
							"font-mono text-[12px] min-w-0",
						)}
						title={`${t('common.copy')} ${it.label}`}
					>
						<span className="w-[80px] min-w-[80px] text-[11px] font-medium uppercase tracking-[0.04em] text-fg-muted">
							{it.label}
						</span>
						<span className="flex-1 min-w-0 text-fg break-all">{it.value}</span>
						{copied && (
							<Check size={11} strokeWidth={2} className="text-ok shrink-0" />
						)}
					</button>
				);
			})}
		</div>
	);
};
