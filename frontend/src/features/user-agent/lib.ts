/**
 * user-agent/lib.ts — User-Agent 字符串解析
 *
 * 设计要点:
 * - 自实现轻量解析, 不依赖 ua-parser-js 等第三方库, 行为可预测
 * - 通过一组按优先级排序的正则识别浏览器 / 引擎 / 系统 / 设备 / 是否爬虫
 * - 浏览器识别顺序很关键: Edge (Edg/) 必须先于 Chrome 检测,
 *   Chrome 必须先于 Safari 检测 (因为 Chrome UA 同时包含 Safari 标识)
 * - isBot 通过常见关键字 (case-insensitive) 判定, 命中即视为 bot
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface UAResult {
	/** 原始 UA 字符串 (trim 后) */
	raw: string;
	browser: { name?: string; version?: string };
	engine: { name?: string; version?: string };
	os: { name?: string; version?: string };
	device: { type?: string; vendor?: string };
	/** 是否为爬虫 / 机器人 */
	isBot: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 在 UA 中尝试一组正则, 返回首个命中的捕获组
 *
 * - 每条规则形如 [RegExp, name], 命中后捕获组 1 视为版本号
 * - 仅返回 name + version, 调用方自行决定如何拼装
 */
const matchFirst = (
	ua: string,
	rules: ReadonlyArray<readonly [RegExp, string]>,
): { name?: string; version?: string } => {
	for (const [re, name] of rules) {
		const m = re.exec(ua);
		if (m) {
			return { name, version: m[1] };
		}
	}
	return {};
};

/* ═══════════════════════════════════════════════════════════════
   规则表
   ═══════════════════════════════════════════════════════════════ */

/** 浏览器规则 — 顺序敏感, 越具体的越靠前 */
const BROWSER_RULES: ReadonlyArray<readonly [RegExp, string]> = [
	[/Edg(?:e|A|iOS)?\/(\d+[\w.]*)/, "Edge"],
	[/OPR\/(\d+[\w.]*)/, "Opera"],
	[/Opera\/(\d+[\w.]*)/, "Opera"],
	[/Vivaldi\/(\d+[\w.]*)/, "Vivaldi"],
	[/Brave\/(\d+[\w.]*)/, "Brave"],
	[/SamsungBrowser\/(\d+[\w.]*)/, "Samsung Browser"],
	[/UCBrowser\/(\d+[\w.]*)/, "UC Browser"],
	[/Firefox\/(\d+[\w.]*)/, "Firefox"],
	[/Chrome\/(\d+[\w.]*)/, "Chrome"],
	[/Version\/(\d+[\w.]*)\s+Safari/, "Safari"],
	[/Safari\/(\d+[\w.]*)/, "Safari"],
	[/MSIE\s(\d+[\w.]*)/, "Internet Explorer"],
	[/Trident\/[\w.]*;\s*rv:(\d+[\w.]*)/, "Internet Explorer"],
];

/** 引擎规则 */
const ENGINE_RULES: ReadonlyArray<readonly [RegExp, string]> = [
	[/EdgeHTML\/(\d+[\w.]*)/, "EdgeHTML"],
	[/Trident\/(\d+[\w.]*)/, "Trident"],
	[/Gecko\/(\d+[\w.]*)/, "Gecko"],
	// Blink 没有显式版本, 当 UA 同时包含 Chrome / Edg / OPR 等时认定为 Blink
	[/(?:Chrome|Chromium|CriOS|Edg|OPR|Vivaldi|Brave)\/(\d+[\w.]*)/, "Blink"],
	[/AppleWebKit\/(\d+[\w.]*)/, "WebKit"],
	[/Presto\/(\d+[\w.]*)/, "Presto"],
];

/**
 * 操作系统规则 — 捕获组 1 为版本 (可能为空, 此时返回 undefined version)
 */
interface OsRule {
	re: RegExp;
	name: string;
	versionGroup?: number;
	versionTransform?: (raw: string) => string;
}

const OS_RULES: ReadonlyArray<OsRule> = [
	{ re: /Windows NT (\d+\.\d+)/, name: "Windows", versionGroup: 1, versionTransform: mapWindowsNt },
	{ re: /Windows Phone(?: OS)? (\d+\.\d+)/, name: "Windows Phone", versionGroup: 1 },
	{ re: /Windows/, name: "Windows" },
	{ re: /iPhone OS (\d+[._]\d+(?:[._]\d+)?)/, name: "iOS", versionGroup: 1, versionTransform: dotted },
	{ re: /CPU iPhone OS (\d+[._]\d+(?:[._]\d+)?)/, name: "iOS", versionGroup: 1, versionTransform: dotted },
	{ re: /CPU OS (\d+[._]\d+(?:[._]\d+)?)\s+like Mac OS X/, name: "iOS", versionGroup: 1, versionTransform: dotted },
	{ re: /iPad;.*OS (\d+[._]\d+(?:[._]\d+)?)/, name: "iPadOS", versionGroup: 1, versionTransform: dotted },
	{ re: /Mac OS X (\d+[._]\d+(?:[._]\d+)?)/, name: "macOS", versionGroup: 1, versionTransform: dotted },
	{ re: /Macintosh/, name: "macOS" },
	{ re: /Android (\d+(?:\.\d+)*)/, name: "Android", versionGroup: 1 },
	{ re: /Android/, name: "Android" },
	{ re: /CrOS\s+\w+\s+(\d+(?:\.\d+)*)/, name: "Chrome OS", versionGroup: 1 },
	{ re: /Ubuntu/, name: "Ubuntu" },
	{ re: /Fedora/, name: "Fedora" },
	{ re: /Linux/, name: "Linux" },
	{ re: /FreeBSD/, name: "FreeBSD" },
];

/**
 * 把 Windows NT 主版本号映射到市场名
 *
 * 例如 "10.0" → "10/11", "6.3" → "8.1"
 */
function mapWindowsNt(raw: string): string {
	const map: Record<string, string> = {
		"10.0": "10/11",
		"6.3": "8.1",
		"6.2": "8",
		"6.1": "7",
		"6.0": "Vista",
		"5.2": "XP x64",
		"5.1": "XP",
		"5.0": "2000",
	};
	return map[raw] ?? raw;
}

/** 把 iOS / macOS 中的下划线版本号转为点分形式 */
function dotted(raw: string): string {
	return raw.replace(/_/g, ".");
}

/** 爬虫识别关键字 (case-insensitive) */
const BOT_KEYWORDS: readonly string[] = [
	"bot",
	"spider",
	"crawl",
	"slurp",
	"baidu",
	"google",
	"yandex",
	"bing",
	"duckduck",
	"facebook",
	"twitter",
	"linkedin",
	"telegram",
	"applebot",
	"semrush",
	"ahrefs",
	"mj12",
	"seznam",
	"sogou",
	"feedfetcher",
	"pingdom",
	"uptime",
	"http-client",
	"curl",
	"wget",
	"python-requests",
	"axios",
	"node-fetch",
	"go-http-client",
];

/* ═══════════════════════════════════════════════════════════════
   设备识别
   ═══════════════════════════════════════════════════════════════ */

/**
 * 识别设备类型与厂商
 *
 * - mobile: iPhone / Android Mobile / Windows Phone / 含 "Mobile" 关键字
 * - tablet: iPad / Android (不含 "Mobile") / Tablet 关键字
 * - desktop: 默认值
 */
const detectDevice = (ua: string): { type: string; vendor?: string } => {
	if (/iPhone/.test(ua)) return { type: "mobile", vendor: "Apple" };
	if (/iPad/.test(ua)) return { type: "tablet", vendor: "Apple" };
	if (/iPod/.test(ua)) return { type: "mobile", vendor: "Apple" };
	if (/Windows Phone/.test(ua)) return { type: "mobile", vendor: "Microsoft" };
	if (/Android/.test(ua)) {
		// Android UA 中 "Mobile" 关键字标识手机, 否则视为平板
		if (/Mobile/.test(ua)) return { type: "mobile", vendor: detectAndroidVendor(ua) };
		return { type: "tablet", vendor: detectAndroidVendor(ua) };
	}
	if (/Tablet/i.test(ua)) return { type: "tablet" };
	if (/Mobile/i.test(ua)) return { type: "mobile" };
	return { type: "desktop" };
};

/**
 * 从 Android UA 中粗略提取厂商
 *
 * 例: "; SM-G991B Build/" → Samsung
 *      "; Pixel 6 Build/"  → Google
 */
const detectAndroidVendor = (ua: string): string | undefined => {
	if (/Samsung|SM-/.test(ua)) return "Samsung";
	if (/Pixel|Nexus/.test(ua)) return "Google";
	if (/HUAWEI|Honor/i.test(ua)) return "Huawei";
	if (/Xiaomi|Redmi|MI\s/.test(ua)) return "Xiaomi";
	if (/OnePlus/.test(ua)) return "OnePlus";
	if (/OPPO/.test(ua)) return "Oppo";
	if (/vivo/i.test(ua)) return "Vivo";
	if (/Motorola/.test(ua)) return "Motorola";
	if (/LG/.test(ua)) return "LG";
	return undefined;
};

/* ═══════════════════════════════════════════════════════════════
   主接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 User-Agent 字符串
 *
 * @example
 *   parseUserAgent("Mozilla/5.0 ... Chrome/120.0.0.0 Safari/537.36")
 *   // { browser: { name: "Chrome", version: "120.0.0.0" }, engine: ..., os: ..., device: ..., isBot: false }
 */
export const parseUserAgent = (ua: string): UAResult => {
	if (typeof ua !== "string") {
		throw new TypeError("parseUserAgent 输入必须是字符串");
	}
	const raw = ua.trim();

	if (raw.length === 0) {
		return {
			raw,
			browser: {},
			engine: {},
			os: {},
			device: { type: "desktop" },
			isBot: false,
		};
	}

	const browser = matchFirst(raw, BROWSER_RULES);
	const engine = matchFirst(raw, ENGINE_RULES);

	// 操作系统
	let osName: string | undefined;
	let osVersion: string | undefined;
	for (const rule of OS_RULES) {
		const m = rule.re.exec(raw);
		if (!m) continue;
		osName = rule.name;
		if (rule.versionGroup !== undefined) {
			const v = m[rule.versionGroup];
			osVersion = rule.versionTransform ? rule.versionTransform(v) : v;
		}
		break;
	}

	const device = detectDevice(raw);

	// 是否爬虫
	const lower = raw.toLowerCase();
	const isBot = BOT_KEYWORDS.some((kw) => lower.includes(kw));

	return {
		raw,
		browser,
		engine,
		os: { name: osName, version: osVersion },
		device,
		isBot,
	};
};
