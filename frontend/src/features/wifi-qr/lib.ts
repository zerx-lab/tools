/**
 * wifi-qr/lib — WiFi 配置二维码生成与解析
 *
 * 设计要点:
 * - 标准 WiFi QR 字符串格式: WIFI:T:<auth>;S:<ssid>;P:<password>;H:<hidden>;;
 *   (RFC 不存在, 是 Android/iOS 普遍支持的 de-facto 约定)
 * - SSID / 密码中的特殊字符 ( \ ; , : " ) 必须用反斜杠转义,
 *   否则扫码端可能误解析
 * - auth=nopass 时不输出 P 字段, 但保留 H 与终止 ;;
 * - 二维码生成直接复用 qr-code/lib 的 generateQrDataUrl
 *
 * 注意: 字符串末尾的 ";;" 是 spec 必需的, 不是笔误.
 */

import { generateQrDataUrl, type QrOpts } from "../qr-code/lib";

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 认证类型: WPA / WPA2 共用 "WPA"; WEP 与无密码独立 */
export type WifiAuth = "WPA" | "WEP" | "nopass";

/** WiFi 配置 */
export interface WifiCfg {
	/** 网络名称 (必填) */
	ssid: string;
	/** 密码 (auth=nopass 时可省略) */
	password?: string;
	/** 认证类型 */
	auth: WifiAuth;
	/** 是否为隐藏网络 */
	hidden?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   转义 / 反转义
   ═══════════════════════════════════════════════════════════════ */

/** 需要转义的字符集 — 与 spec 一致 */
const ESCAPE_CHARS = new Set(["\\", ";", ",", ":", '"']);

/**
 * 对 SSID / 密码做 WiFi 字符串转义
 *
 * 在指定字符前面追加反斜杠.
 */
const escapeField = (value: string): string => {
	let out = "";
	for (let i = 0; i < value.length; i++) {
		const ch = value.charAt(i);
		if (ESCAPE_CHARS.has(ch)) out += "\\";
		out += ch;
	}
	return out;
};

/**
 * 反向解析: 把转义后的字段还原为原文
 *
 * 单纯把 "\X" 替换为 "X" (X 为任意字符).
 */
const unescapeField = (value: string): string => {
	let out = "";
	for (let i = 0; i < value.length; i++) {
		const ch = value.charAt(i);
		if (ch === "\\" && i + 1 < value.length) {
			out += value.charAt(i + 1);
			i++;
		} else {
			out += ch;
		}
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   构造 WiFi 字符串
   ═══════════════════════════════════════════════════════════════ */

/**
 * 构造标准 WiFi QR 字符串
 *
 * @example
 *   buildWifiString({ ssid: "Foo", password: "Bar", auth: "WPA" })
 *   // "WIFI:T:WPA;S:Foo;P:Bar;H:false;;"
 */
export const buildWifiString = (cfg: WifiCfg): string => {
	if (typeof cfg?.ssid !== "string" || cfg.ssid.length === 0) {
		throw new Error("SSID 不能为空");
	}
	const parts: string[] = [];
	parts.push(`T:${cfg.auth}`);
	parts.push(`S:${escapeField(cfg.ssid)}`);
	if (cfg.auth !== "nopass") {
		// nopass 不带 P 字段 — 与多数解析器实现保持一致
		parts.push(`P:${escapeField(cfg.password ?? "")}`);
	}
	parts.push(`H:${cfg.hidden ? "true" : "false"}`);
	return `WIFI:${parts.join(";")};;`;
};

/* ═══════════════════════════════════════════════════════════════
   解析 WiFi 字符串
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把字段串按未转义的 `;` 切分
 *
 * 不能直接用 String.prototype.split, 因为字段内部允许出现 `\;`.
 */
const splitUnescaped = (s: string, delim: string): string[] => {
	const out: string[] = [];
	let buf = "";
	for (let i = 0; i < s.length; i++) {
		const ch = s.charAt(i);
		if (ch === "\\" && i + 1 < s.length) {
			// 保留转义序列, 留给后续 unescapeField 解码
			buf += ch + s.charAt(i + 1);
			i++;
		} else if (ch === delim) {
			out.push(buf);
			buf = "";
		} else {
			buf += ch;
		}
	}
	out.push(buf);
	return out;
};

/**
 * 解析 WiFi QR 字符串
 *
 * @throws 输入不符合 WIFI:...;; 格式时抛错
 *
 * @example
 *   parseWifiString("WIFI:T:WPA;S:Foo;P:Bar;H:false;;")
 *   // { ssid: "Foo", password: "Bar", auth: "WPA", hidden: false }
 */
export const parseWifiString = (s: string): WifiCfg => {
	if (typeof s !== "string") {
		throw new Error("WiFi 字符串必须是 string 类型");
	}
	const trimmed = s.trim();
	if (!trimmed.startsWith("WIFI:")) {
		throw new Error("WiFi 字符串必须以 'WIFI:' 开头");
	}
	if (!trimmed.endsWith(";;")) {
		throw new Error("WiFi 字符串必须以 ';;' 结尾");
	}
	// 去掉前缀 "WIFI:" 与末尾 ";;"
	const body = trimmed.slice(5, -2);
	const fields = splitUnescaped(body, ";");

	let ssid: string | undefined;
	let password: string | undefined;
	let auth: WifiAuth | undefined;
	let hidden = false;

	for (const raw of fields) {
		if (raw.length === 0) continue;
		// key:value 形式, key 是单字符 T/S/P/H
		const idx = raw.indexOf(":");
		if (idx < 0) continue;
		const key = raw.slice(0, idx);
		const value = unescapeField(raw.slice(idx + 1));
		switch (key) {
			case "T": {
				if (value !== "WPA" && value !== "WEP" && value !== "nopass") {
					throw new Error(`不支持的认证类型: ${value}`);
				}
				auth = value;
				break;
			}
			case "S":
				ssid = value;
				break;
			case "P":
				password = value;
				break;
			case "H":
				hidden = value.toLowerCase() === "true";
				break;
			default:
				// 未知字段 (如 EAP / PH2) 忽略, 兼容扩展
				break;
		}
	}

	if (!ssid) throw new Error("WiFi 字符串缺少 SSID (S 字段)");
	if (!auth) throw new Error("WiFi 字符串缺少认证类型 (T 字段)");

	const cfg: WifiCfg = { ssid, auth, hidden };
	if (auth !== "nopass" && password !== undefined) {
		cfg.password = password;
	}
	return cfg;
};

/* ═══════════════════════════════════════════════════════════════
   生成二维码
   ═══════════════════════════════════════════════════════════════ */

/**
 * 直接根据 WiFi 配置生成 QR 码 dataURL
 *
 * 内部先 buildWifiString, 再交给 qr-code/lib 编码.
 */
export const generateWifiQrDataUrl = async (
	cfg: WifiCfg,
	opts?: QrOpts,
): Promise<string> => {
	const text = buildWifiString(cfg);
	return await generateQrDataUrl(text, opts);
};
