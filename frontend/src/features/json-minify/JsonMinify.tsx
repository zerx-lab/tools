import { useMemo, useState } from "react";
import {
	Check,
	Copy,
	FileJson,
	RefreshCw,
	Trash2,
} from "lucide-react";
import {
	ToolLayout,
	IOSplit,
	Panel,
	CodeArea,
	CodeView,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip } from "../../components/ui";
import { copyToClipboard, measure } from "../../lib/toolkit";
import { tryMinifyJson } from "./lib";
import { useTranslation } from "react-i18next";

/**
 * JsonMinify — JSON 压缩页面
 *
 * 设计要点:
 * - 单一方向工具: 输入 JSON → 输出去空白后的紧凑 JSON
 * - 解析失败时输出区显示错误状态 chip + 错误信息
 * - 头部右侧显示输入 / 输出的字节数与行数, 方便对比压缩效果
 */

const SAMPLE_JSON = `{
  "name": "ztool",
  "version": "0.1.0",
  "list": [
    { "id": 1, "tag": "a" },
    { "id": 2, "tag": "b" }
  ]
}`;

export const JsonMinify = () => {
	const { t } = useTranslation();
	const [input, setInput] = useState<string>(SAMPLE_JSON);
	const [copied, setCopied] = useState(false);

	const result = useMemo(() => tryMinifyJson(input), [input]);
	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(
		() => measure(result.output ?? ""),
		[result.output],
	);

	const handleCopy = async () => {
		if (!result.ok || !result.output) return;
		const ok = await copyToClipboard(result.output);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleSample = () => setInput(SAMPLE_JSON);
	const handleClear = () => setInput("");

	return (
		<ToolLayout
			title={t('tools.json-minify.name')}
			category={t('groups.data')}
			icon={<FileJson size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t('common.sample')}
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
						disabled={!result.ok || !result.output}
					>
						{copied ? t('common.copied') : t('common.copy')}
					</Button>
				</>
			}
		>
			<IOSplit
				left={
					<Panel
						title="input.json"
						lang="JSON"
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
							placeholder={t('jsonMinify.inputPlaceholder')}
							aria-label={t('jsonMinify.inputAriaLabel', 'JSON 输入')}
							language="json"
						/>
					</Panel>
				}
				right={
					<Panel
						title="output.min.json"
						lang="minified"
						rightMeta={
							<div className="flex items-center gap-1.5">
								{result.ok ? (
									result.output ? (
										<StatusBadge state="ok">{t('common.valid')}</StatusBadge>
									) : (
										<Chip variant="default" size="sm">
											{t('common.waitingInput')}
										</Chip>
									)
								) : (
									<StatusBadge state="err">{t('jsonFormatter.error.parse', '解析错误')}</StatusBadge>
								)}
								{result.ok && result.output && (
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B · {outputStats.lines} 行
									</span>
								)}
							</div>
						}
					>
						{result.ok ? (
							<CodeView
								value={result.output ?? ""}
								whitespace="pre-wrap"
								emptyText={t('common.waitingInput')}
								language="json"
							/>
						) : (
							<div className="flex h-full flex-col gap-2 overflow-auto bg-bg-code px-4 py-4 font-mono text-[12px] leading-[1.6] text-err">
								<span className="font-medium">{t('jsonFormatter.error.parse')}</span>
								<span className="text-fg-muted">{result.error}</span>
							</div>
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

JsonMinify.displayName = "JsonMinify";
