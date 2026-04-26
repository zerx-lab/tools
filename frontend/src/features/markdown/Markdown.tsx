import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	ScrollText,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip } from "../../components/ui";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { markdownToHtml } from "./lib";

/**
 * Markdown — Markdown → HTML 预览页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 操作按钮 (示例 / 清空 / 复制 HTML)
 * - 主体 IOSplit: 左输入 (CodeArea) / 右预览 (dangerouslySetInnerHTML 渲染净化后的 HTML)
 * - 输出区使用 prose 风格的 padding, 让标题 / 段落 / 列表显示更舒适
 * - 复制按钮复制净化后的 HTML 字符串, 可直接贴到其他页面
 * - 任何运行时异常都用 StatusBadge + ErrorPane 友好显示
 */
const SAMPLE_MD = `# Markdown 演示

支持 **粗体** 与 *斜体*, 以及 \`行内代码\`.

## 列表

- 第一项
- 第二项
- 第三项

## 代码块

\`\`\`
function hello() {
  console.log("hello, ztool");
}
\`\`\`

## 链接 & 引用

[ztool 主页](https://example.com)

> 引用块: 净化后的 HTML 可直接复制使用
`;

interface RenderResult {
	ok: boolean;
	html: string;
	error?: string;
}

/**
 * 把 Markdown 渲染为净化后的 HTML, 失败时返回错误信息
 */
const runRender = (input: string): RenderResult => {
	if (input.length === 0) return { ok: true, html: "" };
	try {
		return { ok: true, html: markdownToHtml(input) };
	} catch (err) {
		return {
			ok: false,
			html: "",
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const Markdown = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_MD);
	const [copied, setCopied] = useState(false);

	const result = useMemo(() => runRender(input), [input]);
	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(result.html), [result.html]);

	const handleCopy = async () => {
		if (!result.ok || !result.html) return;
		const ok = await copyToClipboard(result.html);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleSample = () => setInput(SAMPLE_MD);
	const handleClear = () => setInput("");

	return (
		<ToolLayout
			title={t('tools.markdown.name')}
			category={t('groups.dev')}
			icon={<ScrollText size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
					>
						{t('common.sample')}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
					>
						{t('common.clear')}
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
						disabled={!result.ok || !result.html}
					>
						{copied ? t('common.copied') : t('markdown.copyHtml', '复制 HTML')}
					</Button>
				</>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.md"
						lang="Markdown"
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{inputStats.bytes} B · {inputStats.lines} 行
							</span>
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							language="markdown"
							placeholder={t('markdown.inputPlaceholder')}
							aria-label={t('markdown.inputPlaceholder')}
						/>
					</Panel>
				}
				right={
					<Panel
						title="preview.html"
						lang="HTML"
						rightMeta={
							<div className="flex items-center gap-1.5">
								{result.ok ? (
									result.html ? (
										<StatusBadge state="ok">{t('markdown.sanitized', '已净化')}</StatusBadge>
									) : (
										<Chip variant="default" size="sm">
											{t('common.waitingInput')}
										</Chip>
									)
								) : (
									<StatusBadge state="err">渲染错误</StatusBadge>
								)}
								{result.ok && result.html && (
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B · {outputStats.lines} 行
									</span>
								)}
							</div>
						}
					>
						{result.ok ? (
							<div className="scrollbar-thin h-full overflow-auto bg-bg-code">
								{result.html ? (
									<div
										className="markdown-preview px-5 py-4 text-[13px] leading-[1.7] text-fg [&_h1]:text-[20px] [&_h1]:font-semibold [&_h1]:mt-3 [&_h1]:mb-2 [&_h2]:text-[16px] [&_h2]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-[14px] [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2 [&_li]:my-0.5 [&_a]:text-accent [&_a]:underline [&_strong]:font-semibold [&_em]:italic [&_code]:bg-bg-raised [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded-xs [&_code]:text-[12px] [&_code]:font-mono [&_pre]:bg-bg-raised [&_pre]:p-3 [&_pre]:rounded-sm [&_pre]:my-2 [&_pre>code]:bg-transparent [&_pre>code]:p-0 [&_blockquote]:border-l-2 [&_blockquote]:border-border-strong [&_blockquote]:pl-3 [&_blockquote]:text-fg-muted [&_blockquote]:my-2 [&_hr]:border-border [&_hr]:my-3 [&_table]:border-collapse [&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1"
										dangerouslySetInnerHTML={{ __html: result.html }}
									/>
								) : (
									<div className="flex h-full items-center justify-center text-fg-faint text-[12px]">
										{t('common.waitingInput')}
									</div>
								)}
							</div>
						) : (
							<div className="flex h-full flex-col gap-3 overflow-auto bg-bg-code px-4 py-4 font-mono text-[12px] leading-[1.6]">
								<div className="flex items-start gap-2 text-err">
									<AlertCircle
										size={14}
										strokeWidth={1.5}
										className="mt-0.5 shrink-0"
									/>
									<div className="flex flex-col gap-1">
										<span className="font-medium">Markdown 渲染失败</span>
										<span className="text-fg-muted whitespace-pre-wrap">
											{result.error}
										</span>
									</div>
								</div>
							</div>
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

Markdown.displayName = "Markdown";
