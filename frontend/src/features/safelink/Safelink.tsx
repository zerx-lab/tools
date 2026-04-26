import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Link2,
	RefreshCw,
	Trash2,
	ShieldCheck,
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
import { decodeSafelink, isSafelink } from "./lib";

/**
 * Safelink — Outlook / ATP / Proofpoint safelink 解码页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 操作按钮 (示例 / 清空 / 复制原始 URL)
 * - flush={false} 让主体可滚动
 * - 主体单栏:
 *   - 顶部输入框: 粘贴 safelink, 实时显示 isSafelink 状态
 *   - 中部"原始 URL"卡片: 显示解码后的 URL, 大字 + 一键复制
 *   - 底部说明卡片: 列出支持识别的 wrapper 域名, 帮助用户判断
 * - 解码失败时返回原 input, UI 给出提示但不报错
 */

const SAMPLE_SAFELINK =
	"https://nam01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fpath%3Fa%3D1%26b%3D2&data=02%7C01%7Cuser%40corp.com%7C&sdata=xxx&reserved=0";

interface DecodeResult {
	/** 是否被识别为 safelink */
	wrapped: boolean;
	/** 解码后的 URL (未识别时与 input 相同) */
	decoded: string;
	/** 是否真的发生了变化 (用于 UI 区分"无变化"场景) */
	changed: boolean;
}

/**
 * 同时跑 isSafelink 与 decodeSafelink, 把两者整合成单一结果对象
 */
const runDecode = (input: string): DecodeResult => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return { wrapped: false, decoded: "", changed: false };
	}
	const wrapped = isSafelink(trimmed);
	const decoded = decodeSafelink(trimmed);
	return {
		wrapped,
		decoded,
		changed: decoded !== trimmed,
	};
};

export const Safelink = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_SAFELINK);
	const [copied, setCopied] = useState(false);

	const result = useMemo(() => runDecode(input), [input]);
	const hasInput = input.trim().length > 0;

	const handleSample = () => setInput(SAMPLE_SAFELINK);
	const handleClear = () => setInput("");

	const handleCopy = async () => {
		if (!result.decoded) return;
		const ok = await copyToClipboard(result.decoded);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	/**
	 * 状态条文案 — 三种情况:
	 * 1. 被识别为 safelink 且解码后有变化 → 解码成功
	 * 2. 被识别为 safelink 但 url 参数缺失等导致没有变化 → 仅识别, 未解码
	 * 3. 未被识别为已知 wrapper → 普通 URL 透传
	 */
	const renderStatus = () => {
		if (!hasInput) return <StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>;
		if (result.wrapped && result.changed) {
			return <StatusBadge state="ok">{t("safelink.statusDecoded", "已识别并解码")}</StatusBadge>;
		}
		if (result.wrapped && !result.changed) {
			return <StatusBadge state="warn">{t("safelink.statusRecognized", "已识别但无可解码内容")}</StatusBadge>;
		}
		return <StatusBadge state="idle">{t("safelink.statusUnknown", "非已知 safelink")}</StatusBadge>;
	};

	return (
		<ToolLayout
			title={t("tools.safelink.name")}
			category={t("groups.web")}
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
						disabled={!result.decoded}
					>
						{copied ? t("common.copied", "已复制") : t("safelink.copyBtn", "复制原 URL")}
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-3 px-4 py-4">
				{/* ─── 输入区 ─── */}
				<Section title={t("safelink.inputSection", "安全链接 (Safelink)")}>
					<FormRow label={t("safelink.inputLabel", "待解码 URL")}>
						<Input
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder={t("safelink.inputPlaceholder")}
							mono
							spellCheck={false}
							aria-label={t("safelink.inputPlaceholder")}
						/>
					</FormRow>
					<div className="flex items-center gap-1.5">{renderStatus()}</div>
				</Section>

				{/* ─── 解码结果 ─── */}
				{hasInput && (
					<Section title={t("safelink.outputSection", "原始 URL")}>
						{result.changed ? (
							<button
								type="button"
								onClick={handleCopy}
								className={cn(
									"flex items-start gap-3 px-3 py-3 text-left",
									"rounded-sm border border-border bg-bg-code hover:bg-bg-hover transition-colors",
									"font-mono text-[12.5px] text-fg break-all min-w-0",
								)}
								title={t("safelink.clickToCopy", "点击复制")}
							>
								<Link2
									size={14}
									strokeWidth={1.5}
									className="text-accent shrink-0 mt-0.5"
								/>
								<span className="flex-1 min-w-0">{result.decoded}</span>
								{copied ? (
									<Check
										size={12}
										strokeWidth={2}
										className="text-ok shrink-0 mt-0.5"
									/>
								) : (
									<Copy
										size={11}
										strokeWidth={1.5}
										className="text-fg-faint shrink-0 mt-0.5"
									/>
								)}
							</button>
						) : (
							<div className="flex items-start gap-2 text-fg-muted font-mono text-[12px]">
								<AlertCircle
									size={14}
									strokeWidth={1.5}
									className="mt-0.5 shrink-0"
								/>
								<span>
									{result.wrapped
										? t("safelink.noUrlParam", "已识别 wrapper 域名, 但未能从 url 参数中提取原始链接 (可能缺少 url 字段或编码格式不支持)")
										: t("safelink.notSafelink", "未识别为已知的 safelink wrapper, 输入将原样视为最终 URL")}
								</span>
							</div>
						)}
					</Section>
				)}

				{/* ─── 支持的 wrapper 列表 ─── */}
				<Section title={t("safelink.wrapperSection", "支持识别的 wrapper")}>
					<div className="flex flex-wrap gap-1.5">
						<Chip variant="default" size="sm">
							safelinks.protection.outlook.com
						</Chip>
						<Chip variant="default" size="sm">
							atp.outlook.com
						</Chip>
						<Chip variant="default" size="sm">
							urldefense.proofpoint.com (v2)
						</Chip>
						<Chip variant="default" size="sm">
							urldefense.com (v3)
						</Chip>
						<Chip variant="default" size="sm">
							protect-*.mimecast.com
						</Chip>
						<Chip variant="default" size="sm">
							clicktime.symantec.com
						</Chip>
					</div>
					<div className="flex items-start gap-2 text-fg-muted text-[11.5px] pt-1">
						<ShieldCheck
							size={12}
							strokeWidth={1.5}
							className="mt-0.5 shrink-0"
						/>
						<span>
							{t("safelink.localNote", "所有解码均在本地完成, 不会向任何 wrapper 服务器发起网络请求. 对于 Mimecast / Proofpoint v3 等使用私有编码的 wrapper, 可能无法 100% 还原原始 URL.")}
						</span>
					</div>
				</Section>
			</div>
		</ToolLayout>
	);
};

Safelink.displayName = "Safelink";
