/**
 * url-encode/lib.ts — URL 编/解码核心逻辑
 *
 * 设计要点:
 * - 提供两种编码模式:
 *   - "component": 等价 encodeURIComponent, 编码所有保留字符 (适合 URL 参数)
 *   - "full":      等价 encodeURI, 保留 URL 结构字符 (`: / ? # [ ] @ ! $ & ' ( ) * + , ; =`)
 * - 解码使用 decodeURIComponent, 失败时抛出带"位置信息"的错误
 * - 校验函数仅做"形态合法"判断 (尝试解码), 不会抛错
 *
 * 所有错误以 Error 形式抛出, 由调用方 (页面组件) try/catch 后友好显示.
 */

/* ═══════════════════════════════════════════════════════════════
   编码
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将文本编码为 URL 安全形式
 *
 * @param text 原始字符串 (允许任意 UTF-8 字符)
 * @param mode 编码模式
 *   - "component": 全部保留字符也会被编码, 用于 query / path 段
 *   - "full":      仅编码非 ASCII 与少数必要字符, 保留 URL 结构字符
 *
 * @example
 *   encodeUrl("a b&c=d", "component")  // "a%20b%26c%3Dd"
 *   encodeUrl("a b&c=d", "full")       // "a%20b&c=d"
 *   encodeUrl("中文", "component")      // "%E4%B8%AD%E6%96%87"
 */
export const encodeUrl = (
	text: string,
	mode: "component" | "full",
): string => {
	if (typeof text !== "string") {
		throw new TypeError("encodeUrl 输入必须是字符串");
	}
	if (text.length === 0) return "";
	try {
		return mode === "component"
			? encodeURIComponent(text)
			: encodeURI(text);
	} catch (err) {
		// encodeURIComponent 仅在出现孤立代理对时抛 URIError
		const msg = err instanceof Error ? err.message : String(err);
		throw new Error(`URL 编码失败: ${msg}`);
	}
};

/* ═══════════════════════════════════════════════════════════════
   解码
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将 URL 编码字符串解码回原文
 *
 * - 自动把 `+` 视为空格 (与表单 application/x-www-form-urlencoded 行为一致)
 * - 解码失败 (例如 "%E4%B8" 截断) 时抛出包含字节位置的错误信息,
 *   便于调用方在 UI 上指明问题位置.
 *
 * @example
 *   decodeUrl("a%20b%26c%3Dd")        // "a b&c=d"
 *   decodeUrl("%E4%B8%AD%E6%96%87")   // "中文"
 *   decodeUrl("a+b")                   // "a b"
 */
export const decodeUrl = (text: string): string => {
	if (typeof text !== "string") {
		throw new TypeError("decodeUrl 输入必须是字符串");
	}
	if (text.length === 0) return "";

	// 表单语义: + 表示空格 (decodeURIComponent 不会处理)
	const replaced = text.replace(/\+/g, " ");

	try {
		return decodeURIComponent(replaced);
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		// 定位第一个非法 % 序列, 便于用户排查
		const pos = findInvalidPercent(replaced);
		const locInfo =
			pos >= 0
				? ` (位置 ${pos + 1}, 附近: "${snippetAround(replaced, pos)}")`
				: "";
		throw new Error(`URL 解码失败: ${msg}${locInfo}`);
	}
};

/* ═══════════════════════════════════════════════════════════════
   校验
   ═══════════════════════════════════════════════════════════════ */

/**
 * 判断字符串是否能被合法解码
 *
 * 实现策略: 尝试解码, 不抛错即视为合法.
 * 空串视为合法.
 *
 * @example
 *   isValidEncodedUrl("a%20b")    // true
 *   isValidEncodedUrl("%E4%B8")   // false (截断的 UTF-8 序列)
 *   isValidEncodedUrl("a%ZZ")     // false (非法十六进制)
 */
export const isValidEncodedUrl = (text: string): boolean => {
	if (typeof text !== "string") return false;
	if (text.length === 0) return true;
	try {
		decodeURIComponent(text.replace(/\+/g, " "));
		return true;
	} catch {
		return false;
	}
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 扫描字符串, 返回第一处不合法 `%XX` 序列的起始索引
 *
 * 不合法情形:
 * - `%` 后剩余字符不足 2 位
 * - `%` 后两位不是合法的十六进制
 * - 多字节 UTF-8 序列首字节后续 continuation 字节缺失/错位
 *
 * 找不到时返回 -1 (理论上调用方仅在解码已抛错后才走到这里).
 */
const findInvalidPercent = (s: string): number => {
	for (let i = 0; i < s.length; i++) {
		if (s.charCodeAt(i) !== 0x25 /* % */) continue;
		if (i + 2 >= s.length) return i;
		const hi = s.charCodeAt(i + 1);
		const lo = s.charCodeAt(i + 2);
		if (!isHex(hi) || !isHex(lo)) return i;
		// 进一步尝试单段解码; 失败说明此处就是问题源头
		try {
			decodeURIComponent(s.slice(i, i + 3));
		} catch {
			return i;
		}
	}
	return -1;
};

/** 判断 char code 是否为合法十六进制字符 */
const isHex = (code: number): boolean =>
	(code >= 0x30 && code <= 0x39) || // 0-9
	(code >= 0x41 && code <= 0x46) || // A-F
	(code >= 0x61 && code <= 0x66); // a-f

/**
 * 截取 pos 附近的小段上下文, 用于错误信息展示
 *
 * 取 pos 前 4 + 后 6 个字符的窗口, 不足时自动收缩.
 */
const snippetAround = (s: string, pos: number): string => {
	const start = Math.max(0, pos - 4);
	const end = Math.min(s.length, pos + 6);
	return s.slice(start, end);
};
