import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	ArrowLeftRight,
	Check,
	Copy,
	Code2,
	RefreshCw,
	Trash2,
	AlertCircle,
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
import { encodeHtml, decodeHtml } from "./lib";

/**
 * HtmlEntities — HTML 实体编/解码页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (转换器 / HTML 实体) + 工具栏按钮
 * - 主体 IOSplit: 左输入 (CodeArea) / 右输出 (CodeView)
 * - 方向切换: encode / decode
 * - 错误处理: 全部包在 try/catch 中, 友好显示错误信息, 不让组件崩溃
 *
 * 关于 encode 行为:
 * - 仅编码 5 个 HTML 关键字符 (< > & " '), 中文/emoji 等不需要转义的字符原样保留
 * - decode 时支持命名实体 / 十进制 / 十六进制三类形式
 */

/** 转换方向: encode = 文本→实体, decode = 实体→文本 */
type Direction = "encode" | "decode";

/** 示例: 含 HTML 标签 / 特殊字符 / 命名实体 */
const SAMPLE_TEXT = `<a href="https://example.com" data-id='1'>点我 & 来 "看看"</a>`;
const SAMPLE_ENCODED =
	"&lt;a href=&quot;https://example.com&quot; data-id=&#39;1&#39;&gt;点我 &amp;copy; 来 &quot;看看&quot;&lt;/a&gt;";

interface ConvertResult {
	ok: boolean;
	output: string;
	error?: string;
}

/**
 * 根据方向计算输出
 *
 * 把所有可能抛错的逻辑集中在这里, 由调用方根据 result.ok 分支渲染.
 */
const runConvert = (
	input: string,
	direction: Direction,
): ConvertResult => {
	if (input.length === 0) {
		return { ok: true, output: "" };
	}
	try {
		const output =
			direction === "encode" ? encodeHtml(input) : decodeHtml(input);
		return { ok: true, output };
	} catch (err) {
		return {
			ok: false,
			output: "",
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const HtmlEntities = () => {
	const { t } = useTranslation();
	const [direction, setDirection] = useState<Direction>("encode");
	const [input, setInput] = useState<string>(SAMPLE_TEXT);
	const [copied, setCopied] = useState(false);

	const result = useMemo(
		() => runConvert(input, direction),
		[input, direction],
	);

	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(result.output), [result.output]);

	/* ─── 工具栏动作 ─── */

	const handleClear = () => setInput("");

	const handleSample = () => {
		setInput(direction === "encode" ? SAMPLE_TEXT : SAMPLE_ENCODED);
	};

	const handleCopy = async () => {
		if (!result.ok || !result.output) return;
		const ok = await copyToClipboard(result.output);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	/**
	 * 切换方向 — 同时把当前输出搬到输入侧, 实现链式 encode → decode
	 */
	const handleSwap = () => {
		const next: Direction = direction === "encode" ? "decode" : "encode";
		if (result.ok && result.output) {
			setInput(result.output);
		}
		setDirection(next);
	};

	/* ─── 渲染辅助 ─── */

	const inputTitle = direction === "encode" ? "input.txt" : "input.html";
	const outputTitle = direction === "encode" ? "output.html" : "output.txt";
	const inputLang = direction === "encode" ? "TEXT" : "HTML";
	const outputLang = direction === "encode" ? "HTML" : "TEXT";

	return (
		<ToolLayout
			title={t('tools.html-entities.name')}
			category={t('groups.converter')}
			icon={<Code2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<DirectionSwitch value={direction} onChange={setDirection} />

					<span className="h-3.5 w-px bg-border" aria-hidden="true" />

					<Button
						variant="default"
						size="sm"
						leftIcon={<ArrowLeftRight size={11} strokeWidth={1.5} />}
						onClick={handleSwap}
						title={t('htmlEntities.swapTitle', '切换方向（并把输出搬到输入侧）')}
					>
						{t('common.swap')}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<RefreshCw size={11} strokeWidth={1.5} />}
						onClick={handleSample}
						title={t('htmlEntities.sampleTitle', '加载示例数据')}
					>
						{t('common.sample')}
					</Button>
					<Button
						variant="default"
						size="sm"
						leftIcon={<Trash2 size={11} strokeWidth={1.5} />}
						onClick={handleClear}
						title={t('htmlEntities.clearTitle', '清空输入')}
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
						title={inputTitle}
						lang={inputLang}
						className="border-r border-border"
						rightMeta={
							<span className="font-mono text-[10.5px] text-fg-muted">
								{inputStats.bytes} B · {inputStats.lines} {t('common.lines')}
							</span>
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							language={direction === "decode" ? "html" : undefined}
							placeholder={
								direction === "encode"
									? t('htmlEntities.encodePlaceholder', '在此输入需要转义的 HTML 文本…')
									: t('htmlEntities.decodePlaceholder', '在此粘贴含 HTML 实体的字符串（支持 &amp; &#NN; &#xNN;）…')
							}
							aria-label={t('htmlEntities.inputAriaLabel', 'HTML 实体输入')}
						/>
					</Panel>
				}
				right={
					<Panel
						title={outputTitle}
						lang={outputLang}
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
									<StatusBadge state="err">{t('common.error')}</StatusBadge>
								)}
								{result.ok && result.output && (
									<span className="font-mono text-[10.5px] text-fg-muted">
										{outputStats.bytes} B · {outputStats.lines} {t('common.lines')}
									</span>
								)}
							</div>
						}
					>
						{result.ok ? (
							<CodeView
								value={result.output}
								language={direction === "encode" ? "html" : undefined}
								whitespace="pre-wrap"
								emptyText={t('common.empty')}
							/>
						) : (
							<ErrorPane message={result.error ?? t('common.unknown')} />
						)}
					</Panel>
				}
			/>
		</ToolLayout>
	);
};

HtmlEntities.displayName = "HtmlEntities";

/* ═══════════════════════════════════════════════════════════════
   方向切换器 (encode / decode)
   ═══════════════════════════════════════════════════════════════ */

interface DirectionSwitchProps {
	value: Direction;
	onChange: (v: Direction) => void;
}

const DirectionSwitch = ({ value, onChange }: DirectionSwitchProps) => {
	const { t } = useTranslation();
	const options: { label: string; value: Direction }[] = [
		{ label: t('htmlEntities.direction.encode'), value: "encode" },
		{ label: t('htmlEntities.direction.decode'), value: "decode" },
	];
	return (
		<div
			className="inline-flex items-center gap-0 rounded-sm border border-border bg-bg-hover p-0.5"
			role="tablist"
		>
			{options.map((opt) => {
				const active = opt.value === value;
				return (
					<button
						key={opt.value}
						type="button"
						role="tab"
						aria-selected={active}
						onClick={() => onChange(opt.value)}
						className={
							active
								? "px-2.5 py-0.5 text-[11px] font-medium rounded-xs bg-bg-raised text-fg shadow-sm transition-colors duration-100"
								: "px-2.5 py-0.5 text-[11px] font-medium rounded-xs text-fg-muted hover:text-fg transition-colors duration-100"
						}
					>
						{opt.label}
					</button>
				);
			})}
		</div>
	);
};

/* ═══════════════════════════════════════════════════════════════
   错误展示面板
   ═══════════════════════════════════════════════════════════════ */

interface ErrorPaneProps {
	message: string;
}

const ErrorPane = ({ message }: ErrorPaneProps) => {
	const { t } = useTranslation();
	return (
		<div className="flex h-full flex-col gap-3 overflow-auto bg-bg-code px-4 py-4 font-mono text-[12px] leading-[1.6]">
			<div className="flex items-start gap-2 text-err">
				<AlertCircle
					size={14}
					strokeWidth={1.5}
					className="mt-0.5 shrink-0"
				/>
				<div className="flex flex-col gap-1">
					<span className="font-medium">
						{t('htmlEntities.parseErrorTitle', 'HTML 实体解析失败')}
					</span>
					<span className="text-fg-muted">{message}</span>
				</div>
			</div>
			<div className="mt-2 rounded-sm border border-border bg-bg-surface px-3 py-2 text-fg-muted text-[11.5px]">
				<div className="mb-1 font-sans text-fg-subtle text-[10px] uppercase tracking-[0.08em]">
					{t('htmlEntities.supportedFormats', '支持的实体形式')}
				</div>
				<ul className="list-disc pl-4 space-y-0.5">
					<li>
						{t(
							'htmlEntities.formatNamed',
							'命名实体：&amp;amp; &amp;lt; &amp;gt; &amp;quot; &amp;apos; &amp;nbsp; &amp;copy; &amp;reg; &amp;trade; &amp;hellip; &amp;mdash; &amp;ndash; &amp;lsquo; &amp;rsquo; &amp;ldquo; &amp;rdquo;',
						)}
					</li>
					<li>{t('htmlEntities.formatDecimal', '十进制数字实体：&#65; → A')}</li>
					<li>{t('htmlEntities.formatHex', '十六进制数字实体：&#x4E2D; → 中')}</li>
					<li>
						{t(
							'htmlEntities.formatUnknown',
							'未知 / 非法实体保持原样，不会破坏其它部分',
						)}
					</li>
				</ul>
			</div>
		</div>
	);
};
