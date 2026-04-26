import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Smartphone,
	RefreshCw,
	Trash2,
	AlertCircle,
	Globe,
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
import { parseUserAgent, type UAResult } from "./lib";

/**
 * UserAgent — User-Agent 字符串解析页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 操作按钮 (示例 / 当前 UA / 清空 / 复制 JSON)
 * - 主体单栏滚动 (flush=false): 上方 UA 输入, 下方多 Section 展示 browser / engine / os / device
 * - "使用当前浏览器 UA" 按钮把 navigator.userAgent 填入输入框
 * - 解析永不抛错 (lib 层兜底), 这里直接渲染结果即可
 */
const SAMPLE_UA =
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export const UserAgent = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_UA);
	const [copied, setCopied] = useState(false);

	const result: UAResult = useMemo(() => parseUserAgent(input), [input]);
	const hasInput = input.trim().length > 0;

	const handleSample = () => setInput(SAMPLE_UA);
	const handleClear = () => setInput("");
	const handleUseCurrent = () => {
		if (typeof navigator !== "undefined" && navigator.userAgent) {
			setInput(navigator.userAgent);
		}
	};
	const handleCopy = async () => {
		if (!hasInput) return;
		const ok = await copyToClipboard(JSON.stringify(result, null, 2));
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	return (
		<ToolLayout
			title={t("tools.user-agent.name")}
			category={t("groups.web")}
			icon={<Smartphone size={13} strokeWidth={1.5} />}
			flush={false}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Globe size={11} strokeWidth={1.5} />}
						onClick={handleUseCurrent}
						title={t("userAgent.currentBtn")}
					>
						{t("userAgent.currentBtn")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
					>
						{t("common.sample")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
					>
						{t("common.clear")}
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
						disabled={!hasInput}
					>
						{copied ? t("common.copied", "已复制") : t("userAgent.copyJson", "复制 JSON")}
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-3 px-4 py-4">
				{/* ─── UA 输入 ─── */}
				<Section title="User-Agent">
					<FormRow label={t("userAgent.inputLabel", "UA 字符串")}>
						<Input
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder={t("userAgent.inputPlaceholder")}
							mono
							spellCheck={false}
							aria-label={t("userAgent.inputPlaceholder")}
						/>
					</FormRow>
					<div className="flex items-center gap-1.5">
						{hasInput ? (
							<>
								<StatusBadge state="ok">{t("userAgent.parsed", "已解析")}</StatusBadge>
								{result.isBot && (
									<Chip variant="warn" size="sm">
										{t("userAgent.bot", "爬虫 / 机器人")}
									</Chip>
								)}
							</>
						) : (
							<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
						)}
					</div>
				</Section>

				{!hasInput && (
					<Section>
						<div className="flex items-start gap-2 text-fg-muted font-mono text-[12px]">
							<AlertCircle
								size={14}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>{t("userAgent.hint", '在上方粘贴一个 User-Agent 字符串, 或点击"当前 UA"使用浏览器自身的 UA')}</span>
						</div>
					</Section>
				)}

				{hasInput && (
					<>
						<Section title={t("userAgent.labels.browser")}>
							<KvGrid
								items={[
									{ label: t("userAgent.labels.browser", "name"), value: result.browser.name ?? "—" },
									{ label: t("userAgent.labels.version"), value: result.browser.version ?? "—" },
								]}
							/>
						</Section>

						<Section title={t("userAgent.labels.engine")}>
							<KvGrid
								items={[
									{ label: t("userAgent.labels.engine", "name"), value: result.engine.name ?? "—" },
									{ label: t("userAgent.labels.version"), value: result.engine.version ?? "—" },
								]}
							/>
						</Section>

						<Section title={t("userAgent.labels.os")}>
							<KvGrid
								items={[
									{ label: t("userAgent.labels.os", "name"), value: result.os.name ?? "—" },
									{ label: t("userAgent.labels.version"), value: result.os.version ?? "—" },
								]}
							/>
						</Section>

						<Section title={t("userAgent.labels.device")}>
							<KvGrid
								items={[
									{ label: t("userAgent.labels.deviceType", "type"), value: result.device.type ?? "—" },
									{ label: t("userAgent.labels.vendor", "vendor"), value: result.device.vendor ?? "—" },
									{ label: "isBot", value: result.isBot ? "true" : "false" },
								]}
							/>
						</Section>
					</>
				)}
			</div>
		</ToolLayout>
	);
};

UserAgent.displayName = "UserAgent";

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
						title={`${t("common.copy")} ${it.label}`}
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
