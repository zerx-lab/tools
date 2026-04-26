import { useMemo, useState } from "react";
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
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { parseCidr, type SubnetInfo } from "./lib";

/**
 * Ipv4Subnet — IPv4 CIDR 子网计算页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (网络 / IPv4 子网) + 工具栏按钮
 * - 主体单列: 输入条 (CIDR) + 多个 Section 展示完整子网信息
 * - 信息分四组: 网络范围 / 主机数 / 二进制对齐 / 元信息
 * - 解析失败时给出友好错误信息, 不影响其它字段渲染 (此时全部置空)
 */

const SAMPLE_CIDR = "192.168.1.10/24";

interface ParseResult {
	ok: boolean;
	info?: SubnetInfo;
	error?: string;
}

const runParse = (input: string): ParseResult => {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return { ok: true };
	}
	try {
		return { ok: true, info: parseCidr(trimmed) };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const Ipv4Subnet = () => {
	const [input, setInput] = useState<string>(SAMPLE_CIDR);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(() => runParse(input), [input]);
	const info = result.info;

	const handleClear = () => setInput("");
	const handleSample = () => setInput(SAMPLE_CIDR);

	const handleCopyOne = async (key: string, text: string) => {
		if (!text) return;
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyAll = async () => {
		if (!info) return;
		const lines = [
			`CIDR        ${info.cidr}`,
			`掩码        ${info.mask} (/${info.maskBits})`,
			`通配符      ${info.wildcard}`,
			`网络地址    ${info.network}`,
			`广播地址    ${info.broadcast}`,
			`首主机      ${info.firstHost}`,
			`末主机      ${info.lastHost}`,
			`总地址      ${info.hostCount}`,
			`可用主机    ${info.usableHosts}`,
			`私有段      ${info.isPrivate ? "是" : "否"}`,
		];
		const ok = await copyToClipboard(lines.join("\n"));
		if (ok) {
			setCopiedKey("all");
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	return (
		<ToolLayout
			title="IPv4 子网计算"
			category="网络"
			icon={<Network size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title="加载示例 CIDR"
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
						disabled={!info}
					>
						{copiedKey === "all" ? "已复制" : "复制全部"}
					</Button>
				</>
			}
			footer={
				<span>
					RFC 1918 私有段: 10/8 · 172.16/12 · 192.168/16; 127/8 视为回环段; /31 用于 RFC 3021 点对点链路
				</span>
			}
		>
			<Panel
				title="ipv4.subnet"
				lang={info ? `/${info.maskBits}` : "CIDR"}
				rightMeta={
					result.ok ? (
						info ? (
							<div className="flex items-center gap-1.5">
								<StatusBadge state="ok">有效</StatusBadge>
								{info.isPrivate && (
									<Chip variant="accent" size="sm">
										私有段
									</Chip>
								)}
							</div>
						) : (
							<Chip variant="default" size="sm">
								等待输入
							</Chip>
						)
					) : (
						<StatusBadge state="err">解析错误</StatusBadge>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* 输入条 */}
					<div className="mb-4 flex items-center gap-2">
						<label
							htmlFor="cidr-input"
							className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em] shrink-0"
						>
							CIDR
						</label>
						<Input
							id="cidr-input"
							mono
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder="例如 192.168.1.10/24 或 10.0.0.0/8"
							className="flex-1"
							aria-label="CIDR 输入"
						/>
					</div>

					{/* 错误提示 */}
					{!result.ok && (
						<div className="mb-4 flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
							<AlertCircle
								size={12}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>{result.error}</span>
						</div>
					)}

					{info && (
						<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
							<Section title="网络范围">
								<FieldRow
									label="网络地址"
									value={info.network}
									copied={copiedKey === "network"}
									onCopy={() => handleCopyOne("network", info.network)}
								/>
								<FieldRow
									label="广播地址"
									value={info.broadcast}
									copied={copiedKey === "broadcast"}
									onCopy={() => handleCopyOne("broadcast", info.broadcast)}
								/>
								<FieldRow
									label="首主机"
									value={info.firstHost}
									copied={copiedKey === "firstHost"}
									onCopy={() => handleCopyOne("firstHost", info.firstHost)}
								/>
								<FieldRow
									label="末主机"
									value={info.lastHost}
									copied={copiedKey === "lastHost"}
									onCopy={() => handleCopyOne("lastHost", info.lastHost)}
								/>
							</Section>

							<Section title="掩码">
								<FieldRow
									label="子网掩码"
									value={info.mask}
									copied={copiedKey === "mask"}
									onCopy={() => handleCopyOne("mask", info.mask)}
								/>
								<FieldRow
									label="掩码位数"
									value={`/${info.maskBits}`}
									copied={copiedKey === "bits"}
									onCopy={() => handleCopyOne("bits", String(info.maskBits))}
								/>
								<FieldRow
									label="通配符掩码"
									value={info.wildcard}
									copied={copiedKey === "wildcard"}
									onCopy={() => handleCopyOne("wildcard", info.wildcard)}
								/>
								<FieldRow
									label="主机地址"
									value={info.address}
									copied={copiedKey === "address"}
									onCopy={() => handleCopyOne("address", info.address)}
								/>
							</Section>

							<Section title="主机数">
								<FieldRow
									label="总地址"
									value={info.hostCount.toLocaleString("en-US")}
									copied={copiedKey === "hostCount"}
									onCopy={() =>
										handleCopyOne("hostCount", String(info.hostCount))
									}
								/>
								<FieldRow
									label="可用主机"
									value={info.usableHosts.toLocaleString("en-US")}
									copied={copiedKey === "usableHosts"}
									onCopy={() =>
										handleCopyOne("usableHosts", String(info.usableHosts))
									}
								/>
								<FieldRow
									label="私有段"
									value={info.isPrivate ? "是 (RFC 1918 / 回环)" : "否 (公网)"}
									copied={copiedKey === "isPrivate"}
									onCopy={() =>
										handleCopyOne(
											"isPrivate",
											info.isPrivate ? "private" : "public",
										)
									}
								/>
							</Section>

							<Section title="二进制对齐">
								<FieldRow
									label="主机"
									value={info.binary.address}
									mono
									copied={copiedKey === "binAddr"}
									onCopy={() =>
										handleCopyOne("binAddr", info.binary.address)
									}
								/>
								<FieldRow
									label="掩码"
									value={info.binary.mask}
									mono
									copied={copiedKey === "binMask"}
									onCopy={() => handleCopyOne("binMask", info.binary.mask)}
								/>
								<FieldRow
									label="网络"
									value={info.binary.network}
									mono
									copied={copiedKey === "binNet"}
									onCopy={() =>
										handleCopyOne("binNet", info.binary.network)
									}
								/>
								<FieldRow
									label="广播"
									value={info.binary.broadcast}
									mono
									copied={copiedKey === "binBcast"}
									onCopy={() =>
										handleCopyOne("binBcast", info.binary.broadcast)
									}
								/>
							</Section>
						</div>
					)}
				</div>
			</Panel>
		</ToolLayout>
	);
};

Ipv4Subnet.displayName = "Ipv4Subnet";

/* ═══════════════════════════════════════════════════════════════
   FieldRow — 标签 + 等宽值 + 复制按钮
   ═══════════════════════════════════════════════════════════════ */

interface FieldRowProps {
	label: string;
	value: string;
	mono?: boolean;
	copied: boolean;
	onCopy: () => void;
}

const FieldRow = ({ label, value, mono = true, copied, onCopy }: FieldRowProps) => {
	return (
		<div className="flex items-center gap-2 border-b border-border-soft py-1.5 last:border-b-0">
			<span className="text-[11px] text-fg-subtle uppercase tracking-[0.06em] shrink-0 w-20">
				{label}
			</span>
			<span
				className={
					mono
						? "flex-1 font-mono text-[12px] text-fg break-all"
						: "flex-1 text-[12px] text-fg break-all"
				}
			>
				{value}
			</span>
			<button
				type="button"
				onClick={onCopy}
				disabled={!value}
				className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] disabled:opacity-50 disabled:pointer-events-none transition-colors duration-100"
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
