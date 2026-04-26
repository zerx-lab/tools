import { useCallback, useEffect, useState } from "react";
import { Copy, Wifi, RefreshCw, Check, Download } from "lucide-react";
import {
	ToolLayout,
	Panel,
	StatusBadge,
	FormRow,
} from "../../components/layout";
import { Button, Input } from "../../components/ui";
import { cn } from "../../lib/cn";
import { copyToClipboard } from "../../lib/toolkit";
import {
	buildWifiString,
	generateWifiQrDataUrl,
	type WifiAuth,
} from "./lib";

/**
 * WifiQr — WiFi 二维码生成器页面
 *
 * 设计要点:
 * - 左侧: SSID / 密码 / 认证类型 / 隐藏网络
 * - 右侧: 实时预览 + 下方显示构造出的 WIFI:... 字符串
 * - 表单变化时异步重生成 dataURL, 失败 (例如空 SSID) 时友好提示
 */

/** 认证类型选项 */
const AUTH_OPTIONS: Array<{ label: string; value: WifiAuth; hint: string }> = [
	{ label: "WPA / WPA2", value: "WPA", hint: "最常见" },
	{ label: "WEP", value: "WEP", hint: "旧" },
	{ label: "无密码", value: "nopass", hint: "Open" },
];

export const WifiQr = () => {
	const [ssid, setSsid] = useState<string>("MyNetwork");
	const [password, setPassword] = useState<string>("p@ssw0rd");
	const [auth, setAuth] = useState<WifiAuth>("WPA");
	const [hidden, setHidden] = useState<boolean>(false);
	const [dataUrl, setDataUrl] = useState<string>("");
	const [wifiString, setWifiString] = useState<string>("");
	const [error, setError] = useState<string>("");
	const [copied, setCopied] = useState(false);

	/** 重新生成 — 任何依赖变化都触发 */
	const regenerate = useCallback(async () => {
		setError("");
		if (!ssid) {
			setDataUrl("");
			setWifiString("");
			setError("SSID 不能为空");
			return;
		}
		try {
			const cfg = {
				ssid,
				password: auth === "nopass" ? undefined : password,
				auth,
				hidden,
			};
			const text = buildWifiString(cfg);
			const url = await generateWifiQrDataUrl(cfg);
			setWifiString(text);
			setDataUrl(url);
		} catch (err) {
			setDataUrl("");
			setWifiString("");
			setError(err instanceof Error ? err.message : String(err));
		}
	}, [ssid, password, auth, hidden]);

	useEffect(() => {
		void regenerate();
	}, [regenerate]);

	const handleCopy = async () => {
		if (!wifiString) return;
		const ok = await copyToClipboard(wifiString);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleDownloadPng = () => {
		if (!dataUrl) return;
		const a = document.createElement("a");
		a.href = dataUrl;
		a.download = `wifi-${ssid || "qr"}.png`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	};

	return (
		<ToolLayout
			title="WiFi QR"
			category="生成器"
			icon={<Wifi size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={() => void regenerate()}
						title="重新生成"
					>
						重新生成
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
						disabled={!wifiString}
					>
						{copied ? "已复制" : "复制 WIFI 字符串"}
					</Button>
				</>
			}
		>
			<div className="grid flex-1 min-h-0 grid-cols-2">
				{/* ═══ 左: 表单 ═══ */}
				<Panel
					title="options"
					lang="config"
					className="border-r border-border"
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex flex-col gap-5 px-4 py-4">
							{/* SSID */}
							<FormRow label="SSID" hint="网络名称">
								<Input
									value={ssid}
									onChange={(e) => setSsid(e.target.value)}
									placeholder="例如: MyHomeWifi"
									mono
									aria-label="SSID"
								/>
							</FormRow>

							{/* 认证类型 (segmented) */}
							<FormRow label="认证类型">
								<div className="grid grid-cols-3 gap-1.5">
									{AUTH_OPTIONS.map((opt) => {
										const active = opt.value === auth;
										return (
											<button
												key={opt.value}
												type="button"
												onClick={() => setAuth(opt.value)}
												className={cn(
													"flex flex-col items-center gap-0.5 rounded-sm border",
													"px-2 py-1.5 transition-colors",
													active
														? "border-accent bg-accent-soft text-accent"
														: "border-border-strong bg-bg-raised text-fg-muted hover:bg-bg-hover",
												)}
											>
												<span className="text-[12px] font-medium">
													{opt.label}
												</span>
												<span className="text-[10px] text-fg-faint">
													{opt.hint}
												</span>
											</button>
										);
									})}
								</div>
							</FormRow>

							{/* 密码 — auth=nopass 时隐藏 */}
							{auth !== "nopass" && (
								<FormRow label="密码">
									<Input
										type="text"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										placeholder="WiFi 密码"
										mono
										aria-label="WiFi 密码"
									/>
								</FormRow>
							)}

							{/* 隐藏网络 */}
							<FormRow label="高级">
								<label
									className={cn(
										"flex items-center gap-2 cursor-pointer select-none",
										"rounded-sm border border-border bg-bg-raised",
										"px-2.5 py-1.5",
										"hover:bg-bg-hover transition-colors",
									)}
								>
									<input
										type="checkbox"
										checked={hidden}
										onChange={(e) => setHidden(e.target.checked)}
										className="accent-accent"
									/>
									<span className="flex-1 text-[12px] text-fg">
										隐藏网络
									</span>
									<span className="font-mono text-[10.5px] text-fg-faint">
										hidden
									</span>
								</label>
							</FormRow>

							{/* 错误提示 */}
							{error && (
								<div
									className={cn(
										"rounded-sm border border-err-soft bg-err-soft/30",
										"px-3 py-2 text-[12px] text-err",
									)}
								>
									{error}
								</div>
							)}

							{/* 提示 */}
							<div className="text-[11px] text-fg-faint leading-[1.6]">
								<p>
									扫码后, iOS 13+ / Android 10+ 等系统会弹出连接确认对话框.
								</p>
								<p className="mt-1">
									SSID / 密码中的 <code className="font-mono">; , : " \</code>{" "}
									会被自动转义.
								</p>
							</div>
						</div>
					</div>
				</Panel>

				{/* ═══ 右: 预览 ═══ */}
				<Panel
					title="preview"
					lang="image/png"
					rightMeta={
						dataUrl ? (
							<StatusBadge state="ok">已生成</StatusBadge>
						) : error ? (
							<StatusBadge state="err">参数错误</StatusBadge>
						) : (
							<StatusBadge state="idle">等待</StatusBadge>
						)
					}
				>
					<div className="scrollbar-thin h-full overflow-auto">
						<div className="flex h-full flex-col items-center gap-4 px-4 py-6">
							{dataUrl ? (
								<>
									<div
										className={cn(
											"rounded-sm border border-border bg-bg-raised",
											"p-3 shadow-sm",
										)}
									>
										<img
											src={dataUrl}
											alt="WiFi QR 预览"
											className="block"
											style={{ width: 256 }}
										/>
									</div>
									<Button
										variant="default"
										size="sm"
										leftIcon={<Download size={11} strokeWidth={1.5} />}
										onClick={handleDownloadPng}
									>
										下载 PNG
									</Button>

									{/* WiFi 字符串 — 复制粘贴友好 */}
									<div className="w-full">
										<div className="text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted mb-1.5">
											WiFi 字符串
										</div>
										<div
											className={cn(
												"rounded-sm border border-border bg-bg-code",
												"px-3 py-2 font-mono text-[11.5px] text-fg",
												"break-all select-all",
											)}
										>
											{wifiString}
										</div>
									</div>
								</>
							) : (
								<div className="text-[12px] text-fg-faint pt-12">
									{error ? "(参数错误, 无法生成)" : "(等待输入)"}
								</div>
							)}
						</div>
					</div>
				</Panel>
			</div>
		</ToolLayout>
	);
};

WifiQr.displayName = "WifiQr";
