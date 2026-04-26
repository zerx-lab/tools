import { useMemo, useState } from "react";
import { Copy, Hash, RotateCcw, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	StatusBadge,
} from "../../components/layout";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard, byteLength } from "../../lib/toolkit";
import {
	hashAll,
	HASH_ALGOS,
	type HashAlgo,
	type HashEncoding,
} from "./lib";

/**
 * HashText — 文本哈希工具页面
 *
 * 设计要点:
 * - 左侧: 文本输入区
 * - 右侧: 网格列出 7 种算法的哈希值, 每行一键复制
 * - 顶部 toolbar: 编码切换 (hex / base64 / base64url) + 清空 + 示例
 *
 * 与 JsonFormatter 的双栏布局保持视觉一致, 但右侧改为表格式输出
 * (algorithm + value), 便于横向对照不同算法结果.
 */

const SAMPLE_INPUT = "The quick brown fox jumps over the lazy dog";

/** 算法显示名 (大写更易识别) */
const ALGO_LABEL: Record<HashAlgo, string> = {
	md5: "MD5",
	sha1: "SHA-1",
	sha256: "SHA-256",
	sha384: "SHA-384",
	sha512: "SHA-512",
	"sha3-256": "SHA3-256",
	"sha3-512": "SHA3-512",
};

/** 编码下拉选项 */
const ENCODING_OPTIONS: Array<{ label: string; value: HashEncoding }> = [
	{ label: "hex", value: "hex" },
	{ label: "base64", value: "base64" },
	{ label: "base64url", value: "base64url" },
];

export const HashText = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_INPUT);
	const [encoding, setEncoding] = useState<HashEncoding>("hex");
	const [copiedAlgo, setCopiedAlgo] = useState<HashAlgo | null>(null);

	/* 计算所有算法的哈希 — input / encoding 变化时重算 */
	const results = useMemo(
		() => hashAll(input, encoding),
		[input, encoding],
	);

	const inputBytes = useMemo(() => byteLength(input), [input]);

	const handleCopyOne = async (algo: HashAlgo) => {
		const ok = await copyToClipboard(results[algo]);
		if (ok) {
			setCopiedAlgo(algo);
			window.setTimeout(() => setCopiedAlgo(null), 1500);
		}
	};

	const handleCopyAll = async () => {
		const lines = HASH_ALGOS.map(
			(a) => `${ALGO_LABEL[a].padEnd(10)}${results[a]}`,
		).join("\n");
		await copyToClipboard(lines);
	};

	const handleClear = () => setInput("");
	const handleSample = () => setInput(SAMPLE_INPUT);

	return (
		<ToolLayout
			title={t("tools.hash-text.name")}
			category={t("groups.crypto")}
			icon={<Hash size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					{/* 编码切换 */}
					<div
						className={cn(
							"inline-flex items-center gap-0",
							"rounded-sm border border-border bg-bg-hover",
							"p-0.5",
						)}
						role="tablist"
						aria-label={t("hashText.encodingAriaLabel")}
					>
						{ENCODING_OPTIONS.map((opt) => {
							const active = opt.value === encoding;
							return (
								<button
									key={opt.value}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => setEncoding(opt.value)}
									className={cn(
										"px-2.5 py-0.5 text-[11px] font-medium rounded-xs",
										"transition-colors duration-100",
										active
											? "bg-bg-raised text-fg shadow-sm"
											: "text-fg-muted hover:text-fg",
									)}
								>
									{opt.label}
								</button>
							);
						})}
					</div>

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					<Button
						variant="default"
						size="sm"
						leftIcon={<RotateCcw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t("hashText.sampleTitle")}
					>
						{t("common.sample")}
					</Button>
					<Button variant="default" size="sm" onClick={handleClear}>
						{t("common.clear")}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={<Copy size={11} strokeWidth={1.5} />}
						onClick={handleCopyAll}
						disabled={!input}
					>
						{t("common.copyAll")}
					</Button>
				</>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.txt"
						lang="text"
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{inputBytes} B
							</span>
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							placeholder={t("hashText.inputPlaceholder")}
							aria-label={t("hashText.inputAriaLabel")}
						/>
					</Panel>
				}
				right={
					<Panel
						title="hashes"
						lang={encoding}
						rightMeta={
							input ? (
								<StatusBadge state="ok">
									{t("hashText.algosCount", { count: HASH_ALGOS.length })}
								</StatusBadge>
							) : (
								<StatusBadge state="idle">{t("common.waitingInput")}</StatusBadge>
							)
						}
					>
						<div className="scrollbar-thin h-full overflow-auto">
							<table className="w-full font-mono text-[12px]">
								<tbody>
									{HASH_ALGOS.map((algo) => {
										const value = results[algo];
										const copied = copiedAlgo === algo;
										return (
											<tr
												key={algo}
												className={cn(
													"border-b border-border last:border-0",
													"hover:bg-bg-hover transition-colors",
												)}
											>
												{/* 算法名 */}
												<td
													className={cn(
														"w-[110px] min-w-[110px] px-3 py-2",
														"align-top",
														"border-r border-border",
														"text-[11px] font-medium uppercase tracking-[0.04em]",
														"text-fg-muted",
													)}
												>
													{ALGO_LABEL[algo]}
												</td>
												{/* 哈希值 */}
												<td className="px-3 py-2 align-top text-fg break-all">
													{value || (
														<span className="text-fg-faint">{t("common.empty")}</span>
													)}
												</td>
												{/* 复制按钮 */}
												<td className="w-[40px] px-2 py-1.5 align-top">
													<Button
														variant="ghost"
														size="icon-sm"
														onClick={() => handleCopyOne(algo)}
														disabled={!value}
														title={t("hashText.copyAlgo", { algo: ALGO_LABEL[algo] })}
														aria-label={t("hashText.copyAlgo", { algo: ALGO_LABEL[algo] })}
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
				}
			/>
		</ToolLayout>
	);
};

HashText.displayName = "HashText";
