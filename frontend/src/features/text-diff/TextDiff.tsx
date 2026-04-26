import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, GitCompare, Check, Trash2, ArrowLeftRight } from "lucide-react";
import {
	ToolLayout,
	Panel,
	CodeArea,
	StatusBadge,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import { diffLines, type DiffLine } from "./lib";

/**
 * TextDiff — 文本逐行对比页面
 *
 * 设计要点:
 * - 顶部 toolbar: 互换 / 清空 / 复制 unified diff
 * - 主体: 上半部左右两个 CodeArea 输入 (原文 / 新文)
 *         下半部 diff 结果区, 红色背景=removed / 绿色背景=added / 透明=equal
 * - diff 结果与编辑器/终端的 unified diff 风格类似:
 *   - 每行带行号 (left / right) + 操作前缀 (- / + / 空)
 *   - 虚拟列宽固定, 等宽字体, 长行自动换行
 */

/** 默认示例 — 同时含 equal / removed / added, 让结果一眼可见 */
const SAMPLE_LEFT = `function greet(name) {
  console.log("Hello, " + name);
  return name.length;
}

const user = "World";
greet(user);`;

const SAMPLE_RIGHT = `function greet(name) {
  console.log(\`Hi, \${name}!\`);
  return name.length;
}

const user = "ztool";
greet(user);
console.log("done");`;

export const TextDiff = () => {
	const { t } = useTranslation();
	const [left, setLeft] = useState<string>(SAMPLE_LEFT);
	const [right, setRight] = useState<string>(SAMPLE_RIGHT);
	const [copied, setCopied] = useState(false);

	/* 实时计算 diff — 输入变化时重算 */
	const diff = useMemo(() => diffLines(left, right), [left, right]);

	/* 统计变更数量 */
	const counts = useMemo(() => {
		let added = 0;
		let removed = 0;
		let equal = 0;
		for (const line of diff) {
			if (line.op === "added") added++;
			else if (line.op === "removed") removed++;
			else equal++;
		}
		return { added, removed, equal };
	}, [diff]);

	/** 互换左右两侧 */
	const handleSwap = () => {
		setLeft(right);
		setRight(left);
	};

	/** 清空两侧 */
	const handleClear = () => {
		setLeft("");
		setRight("");
	};

	/** 把 diff 拼成 unified 风格的字符串复制到剪贴板 */
	const handleCopy = async () => {
		if (diff.length === 0) return;
		const lines = diff.map((line) => {
			const prefix =
				line.op === "added"
					? "+"
					: line.op === "removed"
						? "-"
						: " ";
			return `${prefix} ${line.text}`;
		});
		const ok = await copyToClipboard(lines.join("\n"));
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const hasChanges = counts.added > 0 || counts.removed > 0;

	return (
		<ToolLayout
			title={t("tools.text-diff.name")}
			category={t("groups.text")}
			icon={<GitCompare size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<ArrowLeftRight size={11} strokeWidth={1.5} />}
						onClick={handleSwap}
						title={t("textDiff.swapTitle", "互换原文与新文")}
					>
						{t("common.swap")}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t("textDiff.clearTitle", "清空两侧")}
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
						disabled={diff.length === 0}
					>
						{copied ? t("common.copied") : t("textDiff.copyDiff", "复制 diff")}
					</Button>
				</>
			}
		>
			<div className="flex flex-1 min-h-0 min-w-0 flex-col">
				{/* ═══ 上: 左右双输入 ═══ */}
				<div className="grid min-h-0 flex-1 grid-cols-2">
					<Panel
						title="left.txt"
						lang={t("textDiff.leftPanel")}
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{left.split("\n").length} {t("common.lines")}
							</span>
						}
					>
						<CodeArea
							value={left}
							onChange={setLeft}
							placeholder={t("textDiff.leftPlaceholder")}
							aria-label={t("textDiff.leftPanel")}
						/>
					</Panel>
					<Panel
						title="right.txt"
						lang={t("textDiff.rightPanel")}
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{right.split("\n").length} {t("common.lines")}
							</span>
						}
					>
						<CodeArea
							value={right}
							onChange={setRight}
							placeholder={t("textDiff.rightPlaceholder")}
							aria-label={t("textDiff.rightPanel")}
						/>
					</Panel>
				</div>

				{/* ═══ 下: diff 结果区 ═══ */}
				<div
					className={cn(
						"flex min-h-[180px] flex-col",
						"border-t border-border bg-bg-code",
					)}
				>
					{/* 头部 */}
					<div
						className={cn(
							"flex h-7 min-h-7 items-center gap-2 px-2.5",
							"border-b border-border bg-bg-surface",
							"text-[11px] text-fg-muted",
						)}
					>
						<span className="font-mono text-fg-muted">diff</span>
						<span className="flex-1" />
						{hasChanges ? (
							<div className="flex items-center gap-1.5 font-mono text-[10.5px]">
								<span className="text-ok">+{counts.added}</span>
								<span className="text-fg-faint">·</span>
								<span className="text-err">-{counts.removed}</span>
								<span className="text-fg-faint">·</span>
								<span className="text-fg-muted">={counts.equal}</span>
							</div>
						) : diff.length > 0 ? (
							<StatusBadge state="ok">{t("textDiff.noDiff")}</StatusBadge>
						) : (
							<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
						)}
					</div>

					{/* 行列表 */}
					<div className="scrollbar-thin min-h-0 flex-1 overflow-auto">
						{diff.length === 0 ? (
							<div className="px-3 py-2 font-mono text-[12px] text-fg-faint">
								{t("common.waitingInput")}
							</div>
						) : (
							<table className="w-full font-mono text-[12px] leading-[1.55]">
								<tbody>
									{diff.map((line, i) => (
										<DiffRow key={i} line={line} />
									))}
								</tbody>
							</table>
						)}
					</div>
				</div>
			</div>
		</ToolLayout>
	);
};

TextDiff.displayName = "TextDiff";

/* ═══════════════════════════════════════════════════════════════
   DiffRow — 单行 diff 渲染
   ═══════════════════════════════════════════════════════════════ */

interface DiffRowProps {
	line: DiffLine;
}

const DiffRow = ({ line }: DiffRowProps) => {
	/* 操作前缀 + 行背景色 */
	const config = (() => {
		switch (line.op) {
			case "added":
				return {
					prefix: "+",
					bg: "bg-ok-soft/40",
					textColor: "text-ok",
					prefixColor: "text-ok",
				};
			case "removed":
				return {
					prefix: "-",
					bg: "bg-err-soft/40",
					textColor: "text-err",
					prefixColor: "text-err",
				};
			case "equal":
			default:
				return {
					prefix: " ",
					bg: "",
					textColor: "text-fg",
					prefixColor: "text-fg-faint",
				};
		}
	})();

	return (
		<tr className={cn("align-top", config.bg)}>
			{/* 左行号 */}
			<td
				className={cn(
					"w-[44px] min-w-[44px] px-2 py-0.5 text-right",
					"border-r border-border",
					"text-[10.5px] text-fg-faint select-none",
				)}
			>
				{line.left ?? ""}
			</td>
			{/* 右行号 */}
			<td
				className={cn(
					"w-[44px] min-w-[44px] px-2 py-0.5 text-right",
					"border-r border-border",
					"text-[10.5px] text-fg-faint select-none",
				)}
			>
				{line.right ?? ""}
			</td>
			{/* 操作前缀 */}
			<td
				className={cn(
					"w-[20px] min-w-[20px] px-1 py-0.5 text-center select-none",
					"font-mono",
					config.prefixColor,
				)}
			>
				{config.prefix}
			</td>
			{/* 文本 */}
			<td
				className={cn(
					"px-2 py-0.5 whitespace-pre-wrap break-all",
					config.textColor,
				)}
			>
				{line.text || " "}
			</td>
		</tr>
	);
};

DiffRow.displayName = "DiffRow";
