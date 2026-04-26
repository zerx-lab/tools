import { useMemo, useState } from "react";
import {
	Check,
	Copy,
	GitCompare,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	CodeArea,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { cn } from "../../lib/cn";
import { diffJsonText, type DiffEntry, type DiffStatus } from "./lib";
import { useTranslation } from "react-i18next";

/**
 * JsonDiff — JSON 结构化对比页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 工具栏 (示例 / 清空 / 交换 / 复制)
 * - 主体 IOSplit: 左 / 右两个 JSON 输入面板, 之外用底部统计区展示 diff 结果
 *
 * 由于左右两侧都是输入, 这里用一个三列网格 — 左输入 / 右输入 / diff 列表
 * 的展示并不友好; 改为左右双输入, diff 结果显示在底部 footer-like 面板中.
 *
 * 实现选择: IOSplit 仍然是上半部分两个输入面板,
 * 下半部分用一个独立的 Panel 显示扁平 diff 列表 (path / status / left / right).
 */

const SAMPLE_LEFT = `{
  "name": "ztool",
  "version": "0.1.0",
  "users": [
    { "name": "li", "age": 20 },
    { "name": "chen", "age": 22 }
  ],
  "deprecated": true
}`;

const SAMPLE_RIGHT = `{
  "name": "ztool",
  "version": "0.2.0",
  "users": [
    { "name": "li", "age": 21 },
    { "name": "wang", "age": 22 }
  ],
  "license": "MIT"
}`;

interface DiffResult {
	ok: boolean;
	entries: DiffEntry[];
	error?: string;
}



const STATUS_COLOR: Record<DiffStatus, string> = {
	equal: "text-fg-muted",
	added: "text-ok",
	removed: "text-err",
	changed: "text-warn",
};

const renderValue = (v: unknown): string => {
	if (v === undefined) return "—";
	try {
		return JSON.stringify(v);
	} catch {
		return String(v);
	}
};

export const JsonDiff = () => {
	const { t } = useTranslation();
	const STATUS_LABEL: Record<DiffStatus, string> = {
		equal: t("jsonDiff.statusEqual", "相等"),
		added: t("jsonDiff.statusAdded", "新增"),
		removed: t("jsonDiff.statusRemoved", "删除"),
		changed: t("jsonDiff.statusChanged", "变更"),
	};
	const [left, setLeft] = useState(SAMPLE_LEFT);
	const [right, setRight] = useState(SAMPLE_RIGHT);
	const [copied, setCopied] = useState(false);

	const result = useMemo<DiffResult>(() => {
		if (left.trim().length === 0 || right.trim().length === 0) {
			return { ok: true, entries: [] };
		}
		try {
			return { ok: true, entries: diffJsonText(left, right) };
		} catch (err) {
			return {
				ok: false,
				entries: [],
				error: err instanceof Error ? err.message : String(err),
			};
		}
	}, [left, right]);

	const summary = useMemo(() => {
		const s = { equal: 0, added: 0, removed: 0, changed: 0 };
		for (const e of result.entries) {
			s[e.status]++;
		}
		return s;
	}, [result.entries]);

	const handleSample = () => {
		setLeft(SAMPLE_LEFT);
		setRight(SAMPLE_RIGHT);
	};
	const handleClear = () => {
		setLeft("");
		setRight("");
	};
	const handleSwap = () => {
		setLeft(right);
		setRight(left);
	};
	const handleCopy = async () => {
		if (!result.ok) return;
		const text = result.entries
			.map((e) => `${e.status.padEnd(8)} ${e.path}`)
			.join("\n");
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	return (
		<ToolLayout
			title={t("tools.json-diff.name")}
			category={t("groups.data")}
			icon={<GitCompare size={13} strokeWidth={1.5} />}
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
					<Button variant="default" size="sm" onClick={handleSwap}>
						{t("common.swap")}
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
						disabled={!result.ok || result.entries.length === 0}
					>
						{copied ? t("common.copied") : t("jsonDiff.copyDiff", "复制差异")}
					</Button>
				</>
			}
		>
			<div className="flex flex-1 min-h-0 flex-col">
				{/* ─── 上半: 左右输入 ─── */}
				<div className="grid h-1/2 min-h-0 grid-cols-2 border-b border-border">
					<Panel
						title="left.json"
						lang="JSON"
						className="border-r border-border"
						rightMeta={
							<Chip variant="default" size="sm">
								{t("jsonDiff.leftPanel", "左侧")}
							</Chip>
						}
					>
						<CodeArea
							value={left}
							onChange={setLeft}
							placeholder={t("jsonDiff.leftPlaceholder")}
							aria-label={t("jsonDiff.leftPanel", "左侧 JSON")}
							language="json"
						/>
					</Panel>
					<Panel
						title="right.json"
						lang="JSON"
						rightMeta={
							<Chip variant="default" size="sm">
								{t("jsonDiff.rightPanel", "右侧")}
							</Chip>
						}
					>
						<CodeArea
							value={right}
							onChange={setRight}
							placeholder={t("jsonDiff.rightPlaceholder")}
							aria-label={t("jsonDiff.rightPanel", "右侧 JSON")}
							language="json"
						/>
					</Panel>
				</div>

				{/* ─── 下半: diff 结果 ─── */}
				<div className="flex h-1/2 min-h-0 flex-col">
					<Panel
						title="diff"
						lang="entries"
						rightMeta={
							result.ok ? (
								<div className="flex items-center gap-1.5 font-mono text-[10.5px] text-fg-muted">
									<span className="text-ok">+{summary.added}</span>
									<span className="text-err">-{summary.removed}</span>
									<span className="text-warn">~{summary.changed}</span>
									<span>={summary.equal}</span>
								</div>
							) : (
								<StatusBadge state="err">{t("jsonFormatter.error.parse", "解析错误")}</StatusBadge>
							)
						}
					>
						{result.ok ? (
							<div className="scrollbar-thin h-full overflow-auto">
								{result.entries.length === 0 ? (
									<div className="flex h-full items-center justify-center text-fg-faint text-[12px]">
										{t("jsonDiff.noDiff", "等待输入或两侧相等")}
									</div>
								) : (
									<table className="w-full font-mono text-[12px]">
										<tbody>
											{result.entries.map((e, i) => (
												<tr
													key={`${e.path}-${i}`}
													className="border-b border-border last:border-0 hover:bg-bg-hover"
												>
													<td
														className={cn(
															"w-[80px] min-w-[80px] px-3 py-1.5 align-top",
															"border-r border-border",
															"text-[11px] font-medium uppercase tracking-[0.04em]",
															STATUS_COLOR[e.status],
														)}
													>
														{STATUS_LABEL[e.status]}
													</td>
													<td className="w-[280px] px-3 py-1.5 align-top text-fg break-all">
														{e.path}
													</td>
													<td className="px-3 py-1.5 align-top text-fg-muted break-all">
														<span className="text-err">
															{renderValue(e.left)}
														</span>
														{e.status === "changed" && (
															<>
																<span className="mx-2 text-fg-faint">→</span>
																<span className="text-ok">
																	{renderValue(e.right)}
																</span>
															</>
														)}
														{e.status === "added" && (
															<span className="text-ok">
																{renderValue(e.right)}
															</span>
														)}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								)}
							</div>
						) : (
							<div className="flex h-full flex-col gap-2 overflow-auto bg-bg-code px-4 py-4 font-mono text-[12px] leading-[1.6]">
								<div className="flex items-start gap-2 text-err">
									<AlertCircle
										size={14}
										strokeWidth={1.5}
										className="mt-0.5 shrink-0"
									/>
									<div className="flex flex-col gap-1">
										<span className="font-medium">{t("jsonDiff.parseFailed", "JSON 对比失败")}</span>
										<span className="text-fg-muted">{result.error}</span>
									</div>
								</div>
							</div>
						)}
					</Panel>
				</div>
			</div>
		</ToolLayout>
	);
};

JsonDiff.displayName = "JsonDiff";
