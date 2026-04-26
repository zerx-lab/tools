import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import {
	Home,
	FileJson,
	Cpu,
	Settings,
	Network,
	Code2,
	Hash,
	KeyRound,
	Lock,
	FileText,
	Type,
	CaseSensitive,
	Binary,
	QrCode,
	Palette,
	Calculator,
	Calendar,
	Clock,
	Globe,
	Link2,
	Mail,
	Phone,
	Ruler,
	Shuffle,
	Sigma,
	Smartphone,
	Sparkles,
	Tag,
	Terminal,
	Thermometer,
	Wand2,
	Wifi,
	FileCode2,
	FileDigit,
	FileLock2,
	GitCompare,
	IdCard,
	Image,
	ListOrdered,
	MapPin,
	Percent,
	Regex,
	Replace,
	ScrollText,
	ShieldCheck,
	SquareCode,
	Timer,
	Workflow,
} from "lucide-react";
import type {
	MenuGroupDef,
	MenuItem,
	ToolDef,
	ToolId,
} from "../types";

/**
 * 工具注册表 (toolRegistry)
 *
 * 设计要点:
 * - 集中管理所有工具元数据 + 懒加载组件
 * - 新增工具时仅需:
 *     1. 在 features/<tool>/ 创建页面
 *     2. 在本文件中调用 register({...}) 注册
 *   AppShell / Sidebar / Tab / Home 会自动感知, 无需修改
 * - 通过 lazy() 强制按需加载, 保证首屏 bundle 体积
 * - 提供 getter 接口 (按 id / 按 group / 全部) 给 UI 层消费
 *
 * 注意: 本文件只描述"有哪些工具", 不描述"怎么用". 所有具体业务逻辑都在
 * 各 feature 目录下的 lib/ 与页面组件中.
 */

/* ═══════════════════════════════════════════════════════════════
   分组定义
   ═══════════════════════════════════════════════════════════════ */

/**
 * 菜单分组的展示顺序与中文标签
 *
 * 顺序说明:
 * - 概览类放最上 (general)
 * - 高频使用 (data / text / crypto / generator) 紧随其后
 * - converter / web / network / math / measure / validator / dev 按习惯排列
 * - 系统监控类放最后 (system)
 */
export const MENU_GROUPS: MenuGroupDef[] = [
	{ id: "general", label: "概览", order: 0 },
	{ id: "data", label: "数据 & 格式", order: 10 },
	{ id: "text", label: "文本", order: 20 },
	{ id: "crypto", label: "加密 & 哈希", order: 30 },
	{ id: "generator", label: "生成器", order: 40 },
	{ id: "converter", label: "转换器", order: 50 },
	{ id: "web", label: "Web 工具", order: 60 },
	{ id: "network", label: "网络 IT", order: 70 },
	{ id: "math", label: "数学", order: 80 },
	{ id: "measure", label: "时间 & 计量", order: 90 },
	{ id: "validator", label: "校验", order: 100 },
	{ id: "dev", label: "开发者", order: 110 },
	{ id: "system", label: "系统 & 进程", order: 200 },
];

/* ═══════════════════════════════════════════════════════════════
   注册中心
   ═══════════════════════════════════════════════════════════════ */

const _registry = new Map<ToolId, ToolDef>();

/**
 * 注册一个工具
 *
 * @example
 * register({
 *   id: "json",
 *   name: "JSON 格式化",
 *   desc: "格式化 / 校验 / 压缩",
 *   icon: FileJson,
 *   group: "data",
 *   component: lazy(() => import("../features/json/JsonFormatter")
 *                         .then(m => ({ default: m.JsonFormatter }))),
 * });
 */
const register = (def: ToolDef): void => {
	if (_registry.has(def.id)) {
		// eslint-disable-next-line no-console
		console.warn(`[toolRegistry] 重复注册工具 id=${def.id}, 后注册的会覆盖`);
	}
	_registry.set(def.id, def);
};

/**
 * 懒加载页面工厂 — 让注册声明更紧凑
 *
 * 用法:
 *   component: page(() => import("../features/json/JsonFormatter"), "JsonFormatter")
 *
 * 约定:
 * - 每个 feature 页面以命名导出方式导出 (例如 export const JsonFormatter = ...)
 * - 第二个参数指定该命名导出的 key, 工厂会包成 default 导出供 React.lazy 消费
 */
type PageModule = Record<string, ComponentType<unknown>>;
const page = (
	loader: () => Promise<PageModule>,
	exportName: string,
): LazyExoticComponent<ComponentType<unknown>> =>
	lazy(async () => {
		const mod = await loader();
		const C = mod[exportName];
		if (!C) {
			throw new Error(
				`[toolRegistry] 模块缺少命名导出 "${exportName}". 请检查 feature 页面的 export.`,
			);
		}
		return { default: C };
	});

/* ═══════════════════════════════════════════════════════════════
   工具注册声明
   —— 新增工具请在此处添加一行
   ═══════════════════════════════════════════════════════════════ */

/* ─── 概览 ─── */

register({
	id: "home",
	name: "首页",
	desc: "工具启动器与最近使用",
	icon: Home,
	group: "general",
	hidden: false,
	showInHome: false, // home 自身不应出现在 home 网格里
	component: page(() => import("../features/home/HomePage"), "HomePage"),
});

/* ─── 数据 & 格式 ─── */

register({
	id: "json",
	name: "JSON 格式化",
	desc: "格式化 · 校验 · 压缩 · 树状视图",
	icon: FileJson,
	group: "data",
	keywords: ["json", "format", "pretty", "minify"],
	component: page(
		() => import("../features/json/JsonFormatter"),
		"JsonFormatter",
	),
});

register({
	id: "json-minify",
	name: "JSON 压缩",
	desc: "去空白 / 单行化 JSON",
	icon: FileJson,
	group: "data",
	keywords: ["json", "minify", "compact"],
	component: page(
		() => import("../features/json-minify/JsonMinify"),
		"JsonMinify",
	),
});

register({
	id: "json-diff",
	name: "JSON 对比",
	desc: "结构化 diff · 高亮差异",
	icon: GitCompare,
	group: "data",
	keywords: ["json", "diff", "compare"],
	component: page(() => import("../features/json-diff/JsonDiff"), "JsonDiff"),
});

register({
	id: "json-csv",
	name: "JSON ↔ CSV",
	desc: "对象数组与 CSV 互转",
	icon: FileCode2,
	group: "data",
	keywords: ["json", "csv"],
	component: page(() => import("../features/json-csv/JsonCsv"), "JsonCsv"),
});

register({
	id: "json-xml",
	name: "JSON ↔ XML",
	desc: "JSON 与 XML 互转",
	icon: FileCode2,
	group: "data",
	keywords: ["json", "xml"],
	component: page(() => import("../features/json-xml/JsonXml"), "JsonXml"),
});

register({
	id: "json-yaml",
	name: "JSON ↔ YAML",
	desc: "JSON 与 YAML 互转",
	icon: FileCode2,
	group: "data",
	keywords: ["json", "yaml"],
	component: page(() => import("../features/json-yaml/JsonYaml"), "JsonYaml"),
});

register({
	id: "json-toml",
	name: "JSON ↔ TOML",
	desc: "JSON 与 TOML 互转",
	icon: FileCode2,
	group: "data",
	keywords: ["json", "toml"],
	component: page(() => import("../features/json-toml/JsonToml"), "JsonToml"),
});

register({
	id: "yaml-toml",
	name: "YAML ↔ TOML",
	desc: "YAML 与 TOML 互转",
	icon: FileCode2,
	group: "data",
	keywords: ["yaml", "toml"],
	component: page(() => import("../features/yaml-toml/YamlToml"), "YamlToml"),
});

register({
	id: "xml-formatter",
	name: "XML 格式化",
	desc: "格式化 / 压缩 XML",
	icon: FileCode2,
	group: "data",
	keywords: ["xml", "format"],
	component: page(
		() => import("../features/xml-formatter/XmlFormatter"),
		"XmlFormatter",
	),
});

register({
	id: "sql-prettify",
	name: "SQL 美化",
	desc: "格式化 SQL 语句",
	icon: SquareCode,
	group: "data",
	keywords: ["sql", "format"],
	component: page(
		() => import("../features/sql-prettify/SqlPrettify"),
		"SqlPrettify",
	),
});

/* ─── 文本 ─── */

register({
	id: "case-converter",
	name: "大小写转换",
	desc: "驼峰 / 蛇形 / 短横 / 标题",
	icon: CaseSensitive,
	group: "text",
	keywords: ["case", "camel", "snake", "kebab"],
	component: page(
		() => import("../features/case-converter/CaseConverter"),
		"CaseConverter",
	),
});

register({
	id: "slugify",
	name: "Slugify",
	desc: "字符串 → URL slug",
	icon: Tag,
	group: "text",
	keywords: ["slug", "url"],
	component: page(() => import("../features/slugify/Slugify"), "Slugify"),
});

register({
	id: "text-stats",
	name: "文本统计",
	desc: "字符 / 单词 / 行数 / 字节",
	icon: Sigma,
	group: "text",
	keywords: ["text", "count", "stats", "wc"],
	component: page(() => import("../features/text-stats/TextStats"), "TextStats"),
});

register({
	id: "text-diff",
	name: "文本对比",
	desc: "逐行 diff · 高亮变更",
	icon: GitCompare,
	group: "text",
	keywords: ["diff", "compare"],
	component: page(() => import("../features/text-diff/TextDiff"), "TextDiff"),
});

register({
	id: "lorem",
	name: "Lorem Ipsum",
	desc: "占位文本生成器",
	icon: Type,
	group: "text",
	keywords: ["lorem", "ipsum", "placeholder"],
	component: page(() => import("../features/lorem/Lorem"), "Lorem"),
});

register({
	id: "string-obfuscator",
	name: "字符串混淆",
	desc: "保留首尾, 中间星号化",
	icon: Replace,
	group: "text",
	keywords: ["obfuscate", "mask"],
	component: page(
		() => import("../features/string-obfuscator/StringObfuscator"),
		"StringObfuscator",
	),
});

register({
	id: "numeronym",
	name: "缩略词生成",
	desc: "Internationalization → i18n",
	icon: Tag,
	group: "text",
	keywords: ["numeronym", "i18n", "a11y"],
	component: page(
		() => import("../features/numeronym/Numeronym"),
		"Numeronym",
	),
});

register({
	id: "nato",
	name: "NATO 字母表",
	desc: "文本 → NATO 拼读",
	icon: Type,
	group: "text",
	keywords: ["nato", "phonetic", "alphabet"],
	component: page(() => import("../features/nato/Nato"), "Nato"),
});

register({
	id: "ascii-art",
	name: "ASCII 艺术字",
	desc: "文本 → 大字 ASCII 图",
	icon: Type,
	group: "text",
	keywords: ["ascii", "figlet", "banner"],
	component: page(() => import("../features/ascii-art/AsciiArt"), "AsciiArt"),
});

/* ─── 加密 & 哈希 ─── */

register({
	id: "hash-text",
	name: "Hash 文本",
	desc: "MD5 / SHA-1 / SHA-256 / SHA-512",
	icon: Hash,
	group: "crypto",
	keywords: ["hash", "md5", "sha", "digest"],
	component: page(() => import("../features/hash-text/HashText"), "HashText"),
});

register({
	id: "hmac",
	name: "HMAC 生成",
	desc: "HMAC-SHA1/256/512",
	icon: Hash,
	group: "crypto",
	keywords: ["hmac", "sign"],
	component: page(() => import("../features/hmac/Hmac"), "Hmac"),
});

register({
	id: "bcrypt",
	name: "Bcrypt",
	desc: "Bcrypt 哈希 / 校验",
	icon: Lock,
	group: "crypto",
	keywords: ["bcrypt", "password", "hash"],
	component: page(() => import("../features/bcrypt/Bcrypt"), "Bcrypt"),
});

register({
	id: "jwt",
	name: "JWT 解析",
	desc: "解析 header / payload / 验证",
	icon: KeyRound,
	group: "crypto",
	keywords: ["jwt", "token"],
	component: page(() => import("../features/jwt/Jwt"), "Jwt"),
});

register({
	id: "token-generator",
	name: "Token 生成器",
	desc: "随机 token (字母/数字/符号)",
	icon: KeyRound,
	group: "crypto",
	keywords: ["token", "random"],
	component: page(
		() => import("../features/token-generator/TokenGenerator"),
		"TokenGenerator",
	),
});

register({
	id: "basic-auth",
	name: "Basic Auth",
	desc: "用户名+密码 → Authorization 头",
	icon: ShieldCheck,
	group: "crypto",
	keywords: ["basic", "auth", "header"],
	component: page(
		() => import("../features/basic-auth/BasicAuth"),
		"BasicAuth",
	),
});

register({
	id: "password-strength",
	name: "密码强度",
	desc: "评估密码熵与破解时间",
	icon: ShieldCheck,
	group: "crypto",
	keywords: ["password", "strength", "entropy"],
	component: page(
		() => import("../features/password-strength/PasswordStrength"),
		"PasswordStrength",
	),
});

register({
	id: "encryption",
	name: "对称加密",
	desc: "AES-GCM 加解密",
	icon: FileLock2,
	group: "crypto",
	keywords: ["aes", "encrypt", "decrypt"],
	component: page(
		() => import("../features/encryption/Encryption"),
		"Encryption",
	),
});

/* ─── 生成器 ─── */

register({
	id: "uuid",
	name: "UUID 生成",
	desc: "v1 / v4 / v7 / NIL UUID",
	icon: Wand2,
	group: "generator",
	keywords: ["uuid", "guid"],
	component: page(() => import("../features/uuid/Uuid"), "Uuid"),
});

register({
	id: "ulid",
	name: "ULID 生成",
	desc: "时序友好的 26 字符 ID",
	icon: Wand2,
	group: "generator",
	keywords: ["ulid"],
	component: page(() => import("../features/ulid/Ulid"), "Ulid"),
});

register({
	id: "qr-code",
	name: "QR 码生成",
	desc: "文本 / URL → 二维码",
	icon: QrCode,
	group: "generator",
	keywords: ["qr", "qrcode"],
	component: page(() => import("../features/qr-code/QrCode"), "QrCode"),
});

register({
	id: "wifi-qr",
	name: "WiFi QR",
	desc: "WiFi 配置 → 扫码连接",
	icon: Wifi,
	group: "generator",
	keywords: ["wifi", "qr", "ssid"],
	component: page(() => import("../features/wifi-qr/WifiQr"), "WifiQr"),
});

register({
	id: "lorem-ipsum",
	name: "占位文本",
	desc: "Lorem Ipsum 句段生成",
	icon: Type,
	group: "generator",
	hidden: true, // 与 text/lorem 重复, 仅注册不显示侧栏
	keywords: ["lorem"],
	component: page(() => import("../features/lorem/Lorem"), "Lorem"),
});

register({
	id: "svg-placeholder",
	name: "SVG 占位图",
	desc: "尺寸 / 文字 / 颜色 SVG",
	icon: Image,
	group: "generator",
	keywords: ["svg", "placeholder"],
	component: page(
		() => import("../features/svg-placeholder/SvgPlaceholder"),
		"SvgPlaceholder",
	),
});

register({
	id: "bip39",
	name: "BIP39 助记词",
	desc: "生成 / 验证助记词",
	icon: KeyRound,
	group: "generator",
	keywords: ["bip39", "mnemonic", "seed"],
	component: page(() => import("../features/bip39/Bip39"), "Bip39"),
});

register({
	id: "mac-address",
	name: "MAC 地址",
	desc: "随机 MAC 地址生成",
	icon: Network,
	group: "generator",
	keywords: ["mac", "address"],
	component: page(
		() => import("../features/mac-address/MacAddress"),
		"MacAddress",
	),
});

register({
	id: "random-port",
	name: "随机端口",
	desc: "随机非保留端口号",
	icon: Network,
	group: "generator",
	keywords: ["port", "random"],
	component: page(
		() => import("../features/random-port/RandomPort"),
		"RandomPort",
	),
});

/* ─── 转换器 ─── */

register({
	id: "base64-string",
	name: "Base64 字符串",
	desc: "Base64 编 / 解码",
	icon: Code2,
	group: "converter",
	keywords: ["base64", "encode"],
	component: page(
		() => import("../features/base64-string/Base64String"),
		"Base64String",
	),
});

register({
	id: "url-encode",
	name: "URL 编码",
	desc: "URL encode / decode",
	icon: Link2,
	group: "converter",
	keywords: ["url", "encode", "decode"],
	component: page(() => import("../features/url-encode/UrlEncode"), "UrlEncode"),
});

register({
	id: "html-entities",
	name: "HTML 实体",
	desc: "HTML 实体编 / 解码",
	icon: Code2,
	group: "converter",
	keywords: ["html", "entity", "escape"],
	component: page(
		() => import("../features/html-entities/HtmlEntities"),
		"HtmlEntities",
	),
});

register({
	id: "text-binary",
	name: "文本 ↔ 二进制",
	desc: "文本与二进制串互转",
	icon: Binary,
	group: "converter",
	keywords: ["binary", "text"],
	component: page(
		() => import("../features/text-binary/TextBinary"),
		"TextBinary",
	),
});

register({
	id: "text-unicode",
	name: "文本 ↔ Unicode",
	desc: "文本与 \\uXXXX 互转",
	icon: Binary,
	group: "converter",
	keywords: ["unicode", "escape"],
	component: page(
		() => import("../features/text-unicode/TextUnicode"),
		"TextUnicode",
	),
});

register({
	id: "integer-base",
	name: "整数进制",
	desc: "2 / 8 / 10 / 16 任意进制互转",
	icon: Binary,
	group: "converter",
	keywords: ["base", "binary", "hex", "octal"],
	component: page(
		() => import("../features/integer-base/IntegerBase"),
		"IntegerBase",
	),
});

register({
	id: "roman",
	name: "罗马数字",
	desc: "罗马数字与阿拉伯数字互转",
	icon: ListOrdered,
	group: "converter",
	keywords: ["roman", "numeral"],
	component: page(() => import("../features/roman/Roman"), "Roman"),
});

register({
	id: "temperature",
	name: "温度转换",
	desc: "摄氏 / 华氏 / 开尔文",
	icon: Thermometer,
	group: "converter",
	keywords: ["temperature", "celsius", "fahrenheit"],
	component: page(
		() => import("../features/temperature/Temperature"),
		"Temperature",
	),
});

register({
	id: "color-converter",
	name: "颜色转换",
	desc: "HEX / RGB / HSL / HSV",
	icon: Palette,
	group: "converter",
	keywords: ["color", "hex", "rgb", "hsl"],
	component: page(
		() => import("../features/color-converter/ColorConverter"),
		"ColorConverter",
	),
});

register({
	id: "date-time",
	name: "日期时间",
	desc: "时间戳 · ISO · UTC · 本地",
	icon: Calendar,
	group: "converter",
	keywords: ["date", "time", "timestamp", "iso"],
	component: page(() => import("../features/date-time/DateTime"), "DateTime"),
});

register({
	id: "list-converter",
	name: "列表转换",
	desc: "去重 / 排序 / 拼接 / 反转",
	icon: ListOrdered,
	group: "converter",
	keywords: ["list", "lines", "unique", "sort"],
	component: page(
		() => import("../features/list-converter/ListConverter"),
		"ListConverter",
	),
});

/* ─── Web 工具 ─── */

register({
	id: "url-parser",
	name: "URL 解析",
	desc: "解析 URL 各部分",
	icon: Link2,
	group: "web",
	keywords: ["url", "parse"],
	component: page(() => import("../features/url-parser/UrlParser"), "UrlParser"),
});

register({
	id: "user-agent",
	name: "User-Agent 解析",
	desc: "浏览器 / 系统 / 设备识别",
	icon: Smartphone,
	group: "web",
	keywords: ["ua", "user-agent", "browser"],
	component: page(
		() => import("../features/user-agent/UserAgent"),
		"UserAgent",
	),
});

register({
	id: "http-status",
	name: "HTTP 状态码",
	desc: "状态码速查表",
	icon: Globe,
	group: "web",
	keywords: ["http", "status"],
	component: page(
		() => import("../features/http-status/HttpStatus"),
		"HttpStatus",
	),
});

register({
	id: "mime-types",
	name: "MIME 类型",
	desc: "扩展名 ↔ MIME 互查",
	icon: FileText,
	group: "web",
	keywords: ["mime", "content-type"],
	component: page(
		() => import("../features/mime-types/MimeTypes"),
		"MimeTypes",
	),
});

register({
	id: "meta-tags",
	name: "Meta 标签",
	desc: "Open Graph / Twitter Card 生成",
	icon: Tag,
	group: "web",
	keywords: ["meta", "og", "seo"],
	component: page(() => import("../features/meta-tags/MetaTags"), "MetaTags"),
});

register({
	id: "safelink",
	name: "Safelink 解码",
	desc: "Outlook safelinks → 原始 URL",
	icon: Link2,
	group: "web",
	keywords: ["safelink", "outlook"],
	component: page(() => import("../features/safelink/Safelink"), "Safelink"),
});

/* ─── 网络 IT ─── */

register({
	id: "ipv4-subnet",
	name: "IPv4 子网计算",
	desc: "CIDR / 掩码 / 网段计算",
	icon: Network,
	group: "network",
	keywords: ["ipv4", "subnet", "cidr"],
	component: page(
		() => import("../features/ipv4-subnet/Ipv4Subnet"),
		"Ipv4Subnet",
	),
});

register({
	id: "ipv4-converter",
	name: "IPv4 进制转换",
	desc: "点分 ↔ 十进制 ↔ 十六进制",
	icon: Network,
	group: "network",
	keywords: ["ipv4", "convert", "decimal"],
	component: page(
		() => import("../features/ipv4-converter/Ipv4Converter"),
		"Ipv4Converter",
	),
});

register({
	id: "ipv4-range",
	name: "IPv4 范围扩展",
	desc: "起 → 止 IP 展开为列表",
	icon: Network,
	group: "network",
	keywords: ["ipv4", "range"],
	component: page(
		() => import("../features/ipv4-range/Ipv4Range"),
		"Ipv4Range",
	),
});

register({
	id: "chmod",
	name: "Chmod 计算",
	desc: "可视化设置 Unix 权限",
	icon: FileLock2,
	group: "network",
	keywords: ["chmod", "permission", "unix"],
	component: page(() => import("../features/chmod/Chmod"), "Chmod"),
});

/* ─── 数学 ─── */

register({
	id: "math-eval",
	name: "数学求值",
	desc: "支持函数 / 优先级 / 常量",
	icon: Calculator,
	group: "math",
	keywords: ["math", "eval"],
	component: page(() => import("../features/math-eval/MathEval"), "MathEval"),
});

register({
	id: "percentage",
	name: "百分比计算",
	desc: "X 是 Y 的百分之多少",
	icon: Percent,
	group: "math",
	keywords: ["percentage", "percent"],
	component: page(
		() => import("../features/percentage/Percentage"),
		"Percentage",
	),
});

register({
	id: "eta",
	name: "ETA 估算",
	desc: "进度 + 速率 → 剩余时间",
	icon: Timer,
	group: "math",
	keywords: ["eta", "estimate"],
	component: page(() => import("../features/eta/Eta"), "Eta"),
});

/* ─── 时间 & 计量 ─── */

register({
	id: "chronometer",
	name: "秒表",
	desc: "高精度计时 · 圈速记录",
	icon: Clock,
	group: "measure",
	keywords: ["timer", "stopwatch"],
	component: page(
		() => import("../features/chronometer/Chronometer"),
		"Chronometer",
	),
});

register({
	id: "crontab",
	name: "Crontab 解析",
	desc: "Cron 表达式 → 人类描述",
	icon: Workflow,
	group: "measure",
	keywords: ["cron", "crontab", "schedule"],
	component: page(() => import("../features/crontab/Crontab"), "Crontab"),
});

/* ─── 校验 ─── */

register({
	id: "iban",
	name: "IBAN 校验",
	desc: "校验 / 解析 IBAN",
	icon: IdCard,
	group: "validator",
	keywords: ["iban", "bank"],
	component: page(() => import("../features/iban/Iban"), "Iban"),
});

register({
	id: "email-normalize",
	name: "邮箱归一化",
	desc: "去 + 标签 / 去点 (Gmail)",
	icon: Mail,
	group: "validator",
	keywords: ["email", "normalize"],
	component: page(
		() => import("../features/email-normalize/EmailNormalize"),
		"EmailNormalize",
	),
});

register({
	id: "phone",
	name: "电话号码解析",
	desc: "格式化 / 国家识别",
	icon: Phone,
	group: "validator",
	keywords: ["phone", "format"],
	component: page(() => import("../features/phone/Phone"), "Phone"),
});

register({
	id: "regex-tester",
	name: "正则测试",
	desc: "实时匹配 / 高亮捕获组",
	icon: Regex,
	group: "validator",
	keywords: ["regex", "regexp", "test"],
	component: page(
		() => import("../features/regex-tester/RegexTester"),
		"RegexTester",
	),
});

/* ─── 开发者 ─── */

register({
	id: "markdown",
	name: "Markdown",
	desc: "Markdown → HTML 预览",
	icon: ScrollText,
	group: "dev",
	keywords: ["markdown", "md", "html"],
	component: page(() => import("../features/markdown/Markdown"), "Markdown"),
});

register({
	id: "git-memo",
	name: "Git 命令速查",
	desc: "常用 Git 命令记忆",
	icon: Terminal,
	group: "dev",
	keywords: ["git", "memo", "cheatsheet"],
	component: page(() => import("../features/git-memo/GitMemo"), "GitMemo"),
});

/* ─── 系统 & 进程 ─── */

register({
	id: "process",
	name: "进程查看器",
	desc: "CPU · 内存 · 进程树",
	icon: Cpu,
	group: "system",
	live: true,
	component: page(
		() => import("../features/process/ProcessExplorer"),
		"ProcessExplorer",
	),
});

register({
	id: "ports",
	name: "端口查看器",
	desc: "监听端口 · 已建立连接 · PID",
	icon: Network,
	group: "system",
	live: true,
	component: page(() => import("../features/ports/PortViewer"), "PortViewer"),
});

/* ─── 设置 (隐藏, 仅通过侧边栏底部按钮打开) ─── */

register({
	id: "settings",
	name: "设置",
	desc: "应用设置与偏好",
	icon: Settings,
	group: "general",
	hidden: true,
	showInHome: false,
	component: page(
		() => import("../features/settings/Settings"),
		"SettingsPage",
	),
});

/* ═══════════════════════════════════════════════════════════════
   查询接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 取所有已注册工具 (含 hidden)
 */
export const getAllTools = (): ToolDef[] => Array.from(_registry.values());

/**
 * 取所有可见工具 (用于侧边栏)
 */
export const getVisibleTools = (): ToolDef[] =>
	getAllTools().filter((t) => !t.hidden);

/**
 * 通过 id 查找工具定义
 */
export const findTool = (id: ToolId): ToolDef | undefined => _registry.get(id);

/**
 * 通过 id 查找工具组件 (供 AppShell 路由)
 *
 * 找不到时返回 undefined, 调用方需提供 fallback UI
 */
export const findToolComponent = (id: ToolId): ComponentType | undefined =>
	_registry.get(id)?.component;

/**
 * 通过 id 查找菜单项 (与历史 findMenuItem 兼容)
 */
export const findMenuItem = (id: ToolId): MenuItem | undefined => {
	const def = _registry.get(id);
	if (!def) return undefined;
	const { component, hidden, showInHome, ...rest } = def;
	void component;
	void hidden;
	void showInHome;
	return rest;
};

/**
 * 按分组聚合可见工具
 *
 * 排序:
 * - 分组按 MENU_GROUPS 中的 order (无 order 时按声明顺序)
 * - 同分组内按注册顺序 (即 register() 调用顺序)
 *
 * 仅返回非 hidden 工具, 且自动过滤掉空分组
 */
export const getMenuByGroup = (): Array<{
	group: MenuGroupDef;
	items: MenuItem[];
}> => {
	const visible = getVisibleTools();
	const sortedGroups = [...MENU_GROUPS].sort(
		(a, b) => (a.order ?? 9999) - (b.order ?? 9999),
	);
	return sortedGroups
		.map((group) => ({
			group,
			items: visible
				.filter((t) => t.group === group.id)
				.map(({ component, hidden, showInHome, ...rest }) => {
					void component;
					void hidden;
					void showInHome;
					return rest;
				}),
		}))
		.filter((g) => g.items.length > 0);
};

/**
 * 取应在 Home 工具网格中展示的工具
 *
 * 排除规则:
 * - hidden = true
 * - showInHome = false (例如 home 自身)
 */
export const getHomeTools = (): MenuItem[] =>
	getVisibleTools()
		.filter((t) => t.showInHome !== false)
		.map(({ component, hidden, showInHome, ...rest }) => {
			void component;
			void hidden;
			void showInHome;
			return rest;
		});

/**
 * 工具搜索 (命令面板预留)
 *
 * 简单实现: 在 name + desc + keywords 中做大小写不敏感的子串匹配
 * 后续可替换为 fuzzysort / fuse.js
 *
 * @param query 用户输入
 * @returns 命中工具列表 (保持 register 顺序, 截断到 maxResults)
 */
export const searchTools = (query: string, maxResults = 20): MenuItem[] => {
	const q = query.trim().toLowerCase();
	if (!q) return getVisibleTools().slice(0, maxResults);
	const hits: MenuItem[] = [];
	for (const t of getVisibleTools()) {
		const haystack = [t.name, t.desc, ...(t.keywords ?? [])]
			.join(" ")
			.toLowerCase();
		if (haystack.includes(q)) {
			const { component, hidden, showInHome, ...rest } = t;
			void component;
			void hidden;
			void showInHome;
			hits.push(rest);
			if (hits.length >= maxResults) break;
		}
	}
	return hits;
};

/* ═══════════════════════════════════════════════════════════════
   常量再导出 — 为了让侧栏 / Home 老代码 import 不变
   ═══════════════════════════════════════════════════════════════ */

/** @deprecated 请使用 getAllTools() / getVisibleTools(); 保留供兼容 */
export const MENU_ITEMS: MenuItem[] = getVisibleTools().map(
	({ component, hidden, showInHome, ...rest }) => {
		void component;
		void hidden;
		void showInHome;
		return rest;
	},
);

/** 集中的图标白名单, 给 lint / 设计核对用 (无运行时作用) */
export type _IconWhitelist =
	| typeof Home
	| typeof FileJson
	| typeof Cpu
	| typeof Network
	| typeof Code2
	| typeof Hash
	| typeof KeyRound
	| typeof Lock
	| typeof FileText
	| typeof Type
	| typeof CaseSensitive
	| typeof Binary
	| typeof QrCode
	| typeof Palette
	| typeof Calculator
	| typeof Calendar
	| typeof Clock
	| typeof Globe
	| typeof Link2
	| typeof Mail
	| typeof Phone
	| typeof Ruler
	| typeof Shuffle
	| typeof Sigma
	| typeof Smartphone
	| typeof Sparkles
	| typeof Tag
	| typeof Terminal
	| typeof Thermometer
	| typeof Wand2
	| typeof Wifi
	| typeof FileCode2
	| typeof FileDigit
	| typeof FileLock2
	| typeof GitCompare
	| typeof IdCard
	| typeof Image
	| typeof ListOrdered
	| typeof MapPin
	| typeof Percent
	| typeof Regex
	| typeof Replace
	| typeof ScrollText
	| typeof ShieldCheck
	| typeof SquareCode
	| typeof Timer
	| typeof Workflow;

// 让某些图标即使暂未使用也不会被 tree-shake 警告
void Sparkles;
void Shuffle;
void Ruler;
void MapPin;
void FileDigit;

export type { ToolDef, MenuItem, MenuGroup, MenuGroupDef } from "../types";
