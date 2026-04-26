/**
 * mime-types/lib.ts — MIME 类型与扩展名互查
 *
 * 设计要点:
 * - 静态数据集合, 覆盖 100+ 条常见类型 (图像 / 视频 / 音频 / 文档 / 代码 / 压缩 / 字体 等)
 * - lookupByExt: O(1) 通过扩展名查 MIME (大小写不敏感, 自动去前导点)
 * - lookupByMime: 支持一个 MIME 对应多个扩展名 (例如 image/jpeg → [jpg, jpeg, jpe])
 * - searchMime: 在 ext / mime / description 上做大小写不敏感子串匹配
 * - description 使用简体中文一句话描述
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface MimeEntry {
	/** 扩展名 (无前导点, 小写) */
	ext: string;
	/** MIME 类型, 例如 "image/png" */
	mime: string;
	/** 简体中文描述 */
	description?: string;
}

/* ═══════════════════════════════════════════════════════════════
   工具
   ═══════════════════════════════════════════════════════════════ */

/** 简化构造 */
const m = (ext: string, mime: string, description: string): MimeEntry => ({
	ext,
	mime,
	description,
});

/** 规范化扩展名输入: 去前导点 / 小写 / trim */
const normalizeExt = (input: string): string => {
	let s = input.trim().toLowerCase();
	if (s.startsWith(".")) s = s.slice(1);
	return s;
};

/* ═══════════════════════════════════════════════════════════════
   MIME 数据库
   ═══════════════════════════════════════════════════════════════ */

/**
 * MIME 类型全集
 *
 * 同一 MIME 对应多个扩展名时, 列出每个扩展名一行 (相同 mime 字段),
 * 便于 lookupByMime 直接聚合.
 */
export const MIME_DB: MimeEntry[] = [
	/* ─── 图像 ─── */
	m("png", "image/png", "PNG 位图"),
	m("jpg", "image/jpeg", "JPEG 图像"),
	m("jpeg", "image/jpeg", "JPEG 图像"),
	m("jpe", "image/jpeg", "JPEG 图像"),
	m("gif", "image/gif", "GIF 动画图像"),
	m("bmp", "image/bmp", "Windows 位图"),
	m("webp", "image/webp", "WebP 图像"),
	m("avif", "image/avif", "AVIF 图像"),
	m("svg", "image/svg+xml", "可缩放矢量图"),
	m("ico", "image/x-icon", "Windows 图标"),
	m("tiff", "image/tiff", "TIFF 图像"),
	m("tif", "image/tiff", "TIFF 图像"),
	m("heic", "image/heic", "苹果 HEIC 图像"),
	m("heif", "image/heif", "HEIF 图像"),
	m("psd", "image/vnd.adobe.photoshop", "Photoshop 源文件"),

	/* ─── 视频 ─── */
	m("mp4", "video/mp4", "MPEG-4 视频"),
	m("m4v", "video/x-m4v", "苹果 MPEG-4 视频"),
	m("mov", "video/quicktime", "QuickTime 视频"),
	m("avi", "video/x-msvideo", "AVI 视频"),
	m("wmv", "video/x-ms-wmv", "Windows Media 视频"),
	m("flv", "video/x-flv", "Flash 视频"),
	m("mkv", "video/x-matroska", "Matroska 视频容器"),
	m("webm", "video/webm", "WebM 视频"),
	m("mpeg", "video/mpeg", "MPEG 视频"),
	m("mpg", "video/mpeg", "MPEG 视频"),
	m("3gp", "video/3gpp", "3GPP 移动视频"),
	m("ogv", "video/ogg", "Ogg 视频"),
	m("ts", "video/mp2t", "MPEG-2 传输流"),

	/* ─── 音频 ─── */
	m("mp3", "audio/mpeg", "MP3 音频"),
	m("wav", "audio/wav", "WAV 音频"),
	m("flac", "audio/flac", "FLAC 无损音频"),
	m("aac", "audio/aac", "AAC 音频"),
	m("m4a", "audio/mp4", "MPEG-4 音频"),
	m("ogg", "audio/ogg", "Ogg Vorbis 音频"),
	m("oga", "audio/ogg", "Ogg 音频"),
	m("opus", "audio/opus", "Opus 音频"),
	m("weba", "audio/webm", "WebM 音频"),
	m("mid", "audio/midi", "MIDI 音乐"),
	m("midi", "audio/midi", "MIDI 音乐"),
	m("amr", "audio/amr", "AMR 自适应多速率音频"),

	/* ─── 文档 ─── */
	m("pdf", "application/pdf", "PDF 文档"),
	m("doc", "application/msword", "Word 97-2003 文档"),
	m("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Word 文档"),
	m("xls", "application/vnd.ms-excel", "Excel 97-2003 工作簿"),
	m("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Excel 工作簿"),
	m("ppt", "application/vnd.ms-powerpoint", "PowerPoint 97-2003 演示"),
	m("pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "PowerPoint 演示"),
	m("odt", "application/vnd.oasis.opendocument.text", "OpenDocument 文本"),
	m("ods", "application/vnd.oasis.opendocument.spreadsheet", "OpenDocument 表格"),
	m("odp", "application/vnd.oasis.opendocument.presentation", "OpenDocument 演示"),
	m("rtf", "application/rtf", "富文本格式"),
	m("epub", "application/epub+zip", "EPUB 电子书"),
	m("mobi", "application/x-mobipocket-ebook", "Mobipocket 电子书"),

	/* ─── 文本 / 代码 ─── */
	m("txt", "text/plain", "纯文本"),
	m("md", "text/markdown", "Markdown 文档"),
	m("markdown", "text/markdown", "Markdown 文档"),
	m("html", "text/html", "HTML 网页"),
	m("htm", "text/html", "HTML 网页"),
	m("css", "text/css", "层叠样式表"),
	m("csv", "text/csv", "逗号分隔值"),
	m("tsv", "text/tab-separated-values", "制表符分隔值"),
	m("xml", "application/xml", "XML 文档"),
	m("json", "application/json", "JSON 数据"),
	m("ndjson", "application/x-ndjson", "换行分隔 JSON"),
	m("yaml", "application/yaml", "YAML 数据"),
	m("yml", "application/yaml", "YAML 数据"),
	m("toml", "application/toml", "TOML 配置"),
	m("ini", "text/plain", "INI 配置"),
	m("conf", "text/plain", "配置文件"),
	m("log", "text/plain", "日志文件"),
	m("sql", "application/sql", "SQL 脚本"),
	m("js", "application/javascript", "JavaScript 脚本"),
	m("mjs", "application/javascript", "ES Module 脚本"),
	m("cjs", "application/javascript", "CommonJS 脚本"),
	m("ts", "application/typescript", "TypeScript 源码"),
	m("tsx", "application/typescript", "TypeScript JSX 源码"),
	m("jsx", "application/javascript", "JavaScript JSX 源码"),
	m("py", "text/x-python", "Python 源码"),
	m("rb", "application/x-ruby", "Ruby 源码"),
	m("php", "application/x-httpd-php", "PHP 源码"),
	m("java", "text/x-java-source", "Java 源码"),
	m("c", "text/x-c", "C 源码"),
	m("h", "text/x-c", "C 头文件"),
	m("cpp", "text/x-c++", "C++ 源码"),
	m("hpp", "text/x-c++", "C++ 头文件"),
	m("cs", "text/x-csharp", "C# 源码"),
	m("go", "text/x-go", "Go 源码"),
	m("rs", "text/x-rust", "Rust 源码"),
	m("swift", "text/x-swift", "Swift 源码"),
	m("kt", "text/x-kotlin", "Kotlin 源码"),
	m("scala", "text/x-scala", "Scala 源码"),
	m("sh", "application/x-sh", "Shell 脚本"),
	m("bat", "application/x-msdos-program", "Windows 批处理"),
	m("ps1", "application/x-powershell", "PowerShell 脚本"),

	/* ─── 压缩 / 归档 ─── */
	m("zip", "application/zip", "ZIP 归档"),
	m("tar", "application/x-tar", "Tar 归档"),
	m("gz", "application/gzip", "Gzip 压缩"),
	m("tgz", "application/gzip", "Gzip 压缩的 Tar"),
	m("bz2", "application/x-bzip2", "Bzip2 压缩"),
	m("xz", "application/x-xz", "XZ 压缩"),
	m("7z", "application/x-7z-compressed", "7-Zip 归档"),
	m("rar", "application/vnd.rar", "RAR 归档"),
	m("zst", "application/zstd", "Zstandard 压缩"),

	/* ─── 字体 ─── */
	m("ttf", "font/ttf", "TrueType 字体"),
	m("otf", "font/otf", "OpenType 字体"),
	m("woff", "font/woff", "WOFF 字体"),
	m("woff2", "font/woff2", "WOFF2 字体"),
	m("eot", "application/vnd.ms-fontobject", "Embedded OpenType 字体"),

	/* ─── 二进制 / 其他 ─── */
	m("bin", "application/octet-stream", "通用二进制"),
	m("exe", "application/vnd.microsoft.portable-executable", "Windows 可执行"),
	m("dmg", "application/x-apple-diskimage", "苹果磁盘映像"),
	m("iso", "application/x-iso9660-image", "ISO 镜像"),
	m("apk", "application/vnd.android.package-archive", "Android 安装包"),
	m("deb", "application/vnd.debian.binary-package", "Debian 软件包"),
	m("rpm", "application/x-rpm", "RPM 软件包"),
	m("wasm", "application/wasm", "WebAssembly 模块"),
	m("torrent", "application/x-bittorrent", "BitTorrent 种子"),
	m("ics", "text/calendar", "iCalendar 日历"),
	m("vcf", "text/vcard", "vCard 通讯录"),
	m("dwg", "application/acad", "AutoCAD 绘图"),
];

/* ═══════════════════════════════════════════════════════════════
   索引
   ═══════════════════════════════════════════════════════════════ */

/** ext → mime 索引 (1:1) */
const EXT_INDEX: Map<string, string> = new Map(
	MIME_DB.map((e) => [e.ext.toLowerCase(), e.mime] as const),
);

/** mime (lower) → 多个 ext 索引 (1:N) */
const MIME_INDEX: Map<string, string[]> = (() => {
	const out = new Map<string, string[]>();
	for (const e of MIME_DB) {
		const key = e.mime.toLowerCase();
		const list = out.get(key);
		if (list) {
			list.push(e.ext);
		} else {
			out.set(key, [e.ext]);
		}
	}
	return out;
})();

/* ═══════════════════════════════════════════════════════════════
   查询接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 根据扩展名查询对应 MIME
 *
 * - 输入大小写不敏感, 自动剥离前导点
 * - 找不到时返回 undefined
 *
 * @example
 *   lookupByExt("png")    // "image/png"
 *   lookupByExt(".PNG")   // "image/png"
 *   lookupByExt("xxx")    // undefined
 */
export const lookupByExt = (ext: string): string | undefined => {
	if (typeof ext !== "string") return undefined;
	const key = normalizeExt(ext);
	if (key.length === 0) return undefined;
	return EXT_INDEX.get(key);
};

/**
 * 根据 MIME 查询所有对应的扩展名
 *
 * - 输入大小写不敏感
 * - 多扩展名按数据集中出现的顺序返回
 * - 找不到时返回空数组
 *
 * @example
 *   lookupByMime("image/jpeg")    // ["jpg", "jpeg", "jpe"]
 *   lookupByMime("image/png")     // ["png"]
 */
export const lookupByMime = (mime: string): string[] => {
	if (typeof mime !== "string") return [];
	const key = mime.trim().toLowerCase();
	if (key.length === 0) return [];
	return (MIME_INDEX.get(key) ?? []).slice();
};

/**
 * 在 ext / mime / description 上做大小写不敏感子串匹配
 *
 * - 空查询返回全部
 * - 输入会自动去前后空白
 *
 * @example
 *   searchMime("image")   // 所有 image/* 类型
 *   searchMime("zip")     // 所有含 zip 的 ext / mime / description
 */
export const searchMime = (query: string): MimeEntry[] => {
	if (typeof query !== "string") return [];
	const q = query.trim().toLowerCase();
	if (q.length === 0) return MIME_DB.slice();
	const dot = q.startsWith(".") ? q.slice(1) : q;

	return MIME_DB.filter((e) => {
		if (e.ext.toLowerCase().includes(dot)) return true;
		if (e.mime.toLowerCase().includes(q)) return true;
		if (e.description && e.description.toLowerCase().includes(q)) return true;
		return false;
	});
};
