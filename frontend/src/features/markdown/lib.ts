/**
 * markdown/lib.ts — Markdown → HTML 转换与净化
 *
 * 设计要点:
 * - 使用 marked v18 同步 API 转换 Markdown 为 HTML
 * - 默认接口 markdownToHtml 经 DOMPurify 净化, 移除 <script> / on* 事件等危险内容
 * - markdownToHtmlUnsafe 仅做转换, 不做净化, 调用方需自行评估安全
 * - jsdom 测试环境下 DOMPurify 直接可用 (默认会读取全局 window)
 */

import { marked } from "marked";
import DOMPurify from "dompurify";

/* ═══════════════════════════════════════════════════════════════
   核心转换
   ═══════════════════════════════════════════════════════════════ */

/**
 * 内部: Markdown → HTML (同步)
 *
 * - 强制 async: false 让 marked.parse 返回 string 而非 Promise
 * - 任何抛错都向上传播, 由调用方决定如何展示
 */
const renderMarkdown = (input: string): string => {
	if (typeof input !== "string") {
		throw new TypeError("markdown 输入必须是字符串");
	}
	if (input.length === 0) return "";
	const result = marked.parse(input, { async: false });
	// async:false 时 marked 同步返回 string, 这里做一次类型守卫保险
	if (typeof result !== "string") {
		throw new Error("marked.parse 异步模式异常: 期望同步返回字符串");
	}
	return result;
};

/* ═══════════════════════════════════════════════════════════════
   公开接口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将 Markdown 转换为净化后的 HTML 字符串
 *
 * - 使用 DOMPurify 默认配置移除危险标签 / 属性
 * - 适合直接通过 dangerouslySetInnerHTML 渲染到 React 组件
 *
 * @example
 *   markdownToHtml("# hi")                                // "<h1>hi</h1>\n"
 *   markdownToHtml("<script>alert(1)</script>")           // 不含 <script>
 */
export const markdownToHtml = (input: string): string => {
	const raw = renderMarkdown(input);
	if (raw.length === 0) return "";
	return DOMPurify.sanitize(raw);
};

/**
 * 将 Markdown 转换为 HTML 字符串, 不做净化
 *
 * - 仅在调用方完全信任输入来源时使用
 * - 输出仍然遵循 marked 的默认转义规则 (例如 < 在文本中会被 &lt;)
 *
 * @example
 *   markdownToHtmlUnsafe("# hi")   // "<h1>hi</h1>\n"
 */
export const markdownToHtmlUnsafe = (input: string): string => {
	return renderMarkdown(input);
};
