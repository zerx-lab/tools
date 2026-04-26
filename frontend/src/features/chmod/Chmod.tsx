import { useMemo, useState } from "react";
import {
	Check,
	Copy,
	FileLock2,
	RefreshCw,
	Trash2,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import {
	chmodToOctal,
	chmodToSymbolic,
	octalToChmod,
	symbolicToChmod,
	type ChmodValue,
	type ChmodPerm,
} from "./lib";

/**
 * Chmod — Unix 权限可视化设置页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (网络 / Chmod 计算) + 工具栏按钮
 * - 主体单列:
 *     - 3x3 复选框矩阵 (user/group/other × r/w/x)
 *     - 三个特殊位 (setuid / setgid / sticky) 复选
 *     - 同时编辑 octal / symbolic 输入框 (反向输入也能驱动矩阵)
 * - 矩阵 / octal / symbolic 三处状态保持双向同步:
 *     - 矩阵勾选 → 直接更新 ChmodValue
 *     - octal 输入 → 解析成功才同步矩阵; 解析失败仅显示错误, 不破坏矩阵当前状态
 *     - symbolic 输入同上
 * - 错误处理: 解析失败时高亮输入框 + 错误提示, 不让组件崩溃
 */

/** 三类参与者的展示配置 */
const ROLES: ReadonlyArray<{
	key: "user" | "group" | "other";
	label: string;
	short: string;
	hint: string;
}> = [
	{ key: "user", label: "用户 (User)", short: "u", hint: "文件所有者权限" },
	{ key: "group", label: "用户组 (Group)", short: "g", hint: "所属用户组权限" },
	{ key: "other", label: "其他 (Other)", short: "o", hint: "其他用户权限" },
];

/** 三种权限位 */
const PERMS: ReadonlyArray<{
	key: keyof ChmodPerm;
	label: string;
	short: string;
	weight: number;
}> = [
	{ key: "read", label: "读 (Read)", short: "r", weight: 4 },
	{ key: "write", label: "写 (Write)", short: "w", weight: 2 },
	{ key: "exec", label: "执行 (Exec)", short: "x", weight: 1 },
];

/** 默认 755 (rwxr-xr-x) */
const DEFAULT_VALUE: ChmodValue = {
	user: { read: true, write: true, exec: true },
	group: { read: true, write: false, exec: true },
	other: { read: true, write: false, exec: true },
	setuid: false,
	setgid: false,
	sticky: false,
};

/** 深拷贝一份 ChmodValue (避免共享引用导致状态串台) */
const cloneValue = (v: ChmodValue): ChmodValue => ({
	user: { ...v.user },
	group: { ...v.group },
	other: { ...v.other },
	setuid: v.setuid ?? false,
	setgid: v.setgid ?? false,
	sticky: v.sticky ?? false,
});

export const Chmod = () => {
	const [value, setValue] = useState<ChmodValue>(() => cloneValue(DEFAULT_VALUE));
	const [octalInput, setOctalInput] = useState<string>(() =>
		chmodToOctal(DEFAULT_VALUE),
	);
	const [symbolicInput, setSymbolicInput] = useState<string>(() =>
		chmodToSymbolic(DEFAULT_VALUE),
	);
	const [octalError, setOctalError] = useState<string | null>(null);
	const [symbolicError, setSymbolicError] = useState<string | null>(null);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	/** 同步派生表示 (矩阵变动时调用) */
	const syncFromMatrix = (next: ChmodValue) => {
		setValue(next);
		setOctalInput(chmodToOctal(next));
		setSymbolicInput(chmodToSymbolic(next));
		setOctalError(null);
		setSymbolicError(null);
	};

	/* ─── 矩阵复选 ─── */
	const togglePerm = (
		role: "user" | "group" | "other",
		perm: keyof ChmodPerm,
	) => {
		const next = cloneValue(value);
		next[role][perm] = !next[role][perm];
		syncFromMatrix(next);
	};

	const toggleSpecial = (key: "setuid" | "setgid" | "sticky") => {
		const next = cloneValue(value);
		next[key] = !next[key];
		syncFromMatrix(next);
	};

	/* ─── octal 输入驱动 ─── */
	const handleOctalChange = (raw: string) => {
		setOctalInput(raw);
		const trimmed = raw.trim();
		if (trimmed.length === 0) {
			setOctalError(null);
			return;
		}
		try {
			const parsed = octalToChmod(trimmed);
			setValue(parsed);
			setSymbolicInput(chmodToSymbolic(parsed));
			setOctalError(null);
			setSymbolicError(null);
		} catch (err) {
			setOctalError(err instanceof Error ? err.message : String(err));
		}
	};

	/* ─── symbolic 输入驱动 ─── */
	const handleSymbolicChange = (raw: string) => {
		setSymbolicInput(raw);
		const trimmed = raw.trim();
		if (trimmed.length === 0) {
			setSymbolicError(null);
			return;
		}
		try {
			const parsed = symbolicToChmod(trimmed);
			setValue(parsed);
			setOctalInput(chmodToOctal(parsed));
			setOctalError(null);
			setSymbolicError(null);
		} catch (err) {
			setSymbolicError(err instanceof Error ? err.message : String(err));
		}
	};

	/* ─── 工具栏动作 ─── */
	const handleSample = () => syncFromMatrix(cloneValue(DEFAULT_VALUE));

	const handleClear = () =>
		syncFromMatrix({
			user: { read: false, write: false, exec: false },
			group: { read: false, write: false, exec: false },
			other: { read: false, write: false, exec: false },
			setuid: false,
			setgid: false,
			sticky: false,
		});

	const handleCopy = async (key: string, text: string) => {
		const ok = await copyToClipboard(text);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	/** 当前 octal / symbolic 的"权威"派生 (来自 value) */
	const derivedOctal = useMemo(() => chmodToOctal(value), [value]);
	const derivedSymbolic = useMemo(() => chmodToSymbolic(value), [value]);

	return (
		<ToolLayout
			title="Chmod 计算"
			category="网络"
			icon={<FileLock2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title="加载默认 755 (rwxr-xr-x)"
					>
						示例
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title="清空所有权限位"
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
						onClick={() =>
							handleCopy(
								"all",
								`${derivedOctal} ${derivedSymbolic}`,
							)
						}
					>
						{copiedKey === "all" ? "已复制" : "复制全部"}
					</Button>
				</>
			}
			footer={
				<span>
					setuid (4000) · setgid (2000) · sticky (1000); 符号位 s/S 表 setuid/setgid, t/T 表 sticky
				</span>
			}
		>
			<Panel
				title="chmod"
				lang="UNIX PERM"
				rightMeta={
					<div className="flex items-center gap-1.5">
						<StatusBadge state="ok">已同步</StatusBadge>
						<Chip variant="accent" size="sm">
							{derivedOctal}
						</Chip>
					</div>
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
						<Section title="权限矩阵">
							<table className="w-full border-separate border-spacing-y-1">
								<thead>
									<tr>
										<th className="text-left text-[11px] font-medium text-fg-subtle uppercase tracking-[0.06em]">
											角色
										</th>
										{PERMS.map((p) => (
											<th
												key={p.key}
												className="text-center text-[11px] font-medium text-fg-subtle uppercase tracking-[0.06em] w-16"
												title={p.label}
											>
												{p.short} ({p.weight})
											</th>
										))}
										<th className="text-right text-[11px] font-medium text-fg-subtle uppercase tracking-[0.06em] w-12">
											数值
										</th>
									</tr>
								</thead>
								<tbody>
									{ROLES.map((r) => {
										const perm = value[r.key];
										const digit =
											(perm.read ? 4 : 0) +
											(perm.write ? 2 : 0) +
											(perm.exec ? 1 : 0);
										return (
											<tr key={r.key}>
												<td
													className="text-[12px] text-fg pr-2"
													title={r.hint}
												>
													<span className="font-medium">{r.label}</span>
												</td>
												{PERMS.map((p) => {
													const checked = perm[p.key];
													return (
														<td key={p.key} className="text-center">
															<label
																className="inline-flex items-center justify-center cursor-pointer select-none"
																title={`${r.short}+${p.short} (${p.label})`}
															>
																<input
																	type="checkbox"
																	checked={checked}
																	onChange={() => togglePerm(r.key, p.key)}
																	className="h-4 w-4 accent-accent cursor-pointer"
																	aria-label={`${r.key} ${p.key}`}
																/>
															</label>
														</td>
													);
												})}
												<td className="text-right font-mono text-[13px] text-fg tabular-nums">
													{digit}
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</Section>

						<Section title="特殊位">
							<div className="flex flex-col gap-1.5">
								<SpecialRow
									label="setuid (4000)"
									hint="以文件所有者身份执行 (符号位 s/S)"
									checked={value.setuid ?? false}
									onToggle={() => toggleSpecial("setuid")}
								/>
								<SpecialRow
									label="setgid (2000)"
									hint="以所属组身份执行 / 目录继承组 (符号位 s/S)"
									checked={value.setgid ?? false}
									onToggle={() => toggleSpecial("setgid")}
								/>
								<SpecialRow
									label="sticky (1000)"
									hint="目录限定删除 (符号位 t/T)"
									checked={value.sticky ?? false}
									onToggle={() => toggleSpecial("sticky")}
								/>
							</div>
						</Section>

						<Section title="八进制" className="lg:col-span-1">
							<div className="flex flex-col gap-2">
								<div className="flex items-center gap-2">
									<Input
										mono
										value={octalInput}
										onChange={(e) => handleOctalChange(e.target.value)}
										placeholder="例如 755 / 0755 / 4755"
										aria-label="八进制输入"
										className="flex-1"
									/>
									<button
										type="button"
										onClick={() => handleCopy("octal", derivedOctal)}
										className="inline-flex items-center gap-1 h-[26px] px-2 rounded-sm border border-border-strong bg-bg-raised text-fg-muted hover:text-fg hover:bg-bg-hover text-[11px] transition-colors duration-100"
										title="复制八进制"
									>
										{copiedKey === "octal" ? (
											<Check size={11} strokeWidth={2} />
										) : (
											<Copy size={11} strokeWidth={1.5} />
										)}
									</button>
								</div>
								{octalError ? (
									<span className="text-err text-[11px]">{octalError}</span>
								) : (
									<span className="text-fg-faint text-[11px]">
										当前: <span className="font-mono text-fg">{derivedOctal}</span>
									</span>
								)}
							</div>
						</Section>

						<Section title="符号" className="lg:col-span-1">
							<div className="flex flex-col gap-2">
								<div className="flex items-center gap-2">
									<Input
										mono
										value={symbolicInput}
										onChange={(e) => handleSymbolicChange(e.target.value)}
										placeholder="例如 rwxr-xr-x"
										aria-label="符号输入"
										className="flex-1"
									/>
									<button
										type="button"
										onClick={() => handleCopy("symbolic", derivedSymbolic)}
										className="inline-flex items-center gap-1 h-[26px] px-2 rounded-sm border border-border-strong bg-bg-raised text-fg-muted hover:text-fg hover:bg-bg-hover text-[11px] transition-colors duration-100"
										title="复制符号串"
									>
										{copiedKey === "symbolic" ? (
											<Check size={11} strokeWidth={2} />
										) : (
											<Copy size={11} strokeWidth={1.5} />
										)}
									</button>
								</div>
								{symbolicError ? (
									<span className="text-err text-[11px]">{symbolicError}</span>
								) : (
									<span className="text-fg-faint text-[11px]">
										当前:{" "}
										<span className="font-mono text-fg">{derivedSymbolic}</span>
									</span>
								)}
							</div>
						</Section>

						<Section title="预览" className="lg:col-span-2">
							<div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[14px]">
								<div className="flex items-baseline gap-2">
									<span className="text-fg-subtle text-[11px] uppercase tracking-[0.06em]">
										chmod
									</span>
									<span className="text-fg text-[18px] font-semibold">
										{derivedOctal}
									</span>
								</div>
								<span className="text-fg-faint">·</span>
								<div className="flex items-baseline gap-2">
									<span className="text-fg-subtle text-[11px] uppercase tracking-[0.06em]">
										ls -l
									</span>
									<span className="text-fg text-[18px] font-semibold">
										-{derivedSymbolic}
									</span>
								</div>
								<span className="text-fg-faint">·</span>
								<div className="flex items-baseline gap-2">
									<span className="text-fg-subtle text-[11px] uppercase tracking-[0.06em]">
										等价命令
									</span>
									<span className="text-fg text-[12.5px]">
										chmod {derivedOctal} file
									</span>
								</div>
							</div>
						</Section>
					</div>
				</div>
			</Panel>
		</ToolLayout>
	);
};

Chmod.displayName = "Chmod";

/* ═══════════════════════════════════════════════════════════════
   特殊位单行
   ═══════════════════════════════════════════════════════════════ */

interface SpecialRowProps {
	label: string;
	hint: string;
	checked: boolean;
	onToggle: () => void;
}

const SpecialRow = ({ label, hint, checked, onToggle }: SpecialRowProps) => {
	return (
		<label className="flex items-center gap-2 cursor-pointer select-none">
			<input
				type="checkbox"
				checked={checked}
				onChange={onToggle}
				className="h-4 w-4 accent-accent cursor-pointer"
				aria-label={label}
			/>
			<span className="text-[12px] text-fg font-medium">{label}</span>
			<span className="text-[11px] text-fg-muted">{hint}</span>
		</label>
	);
};
