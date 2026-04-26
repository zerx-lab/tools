import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	Check,
	Copy,
	Regex,
	RefreshCw,
	Trash2,
	AlertCircle,
} from "lucide-react";
import {
	ToolLayout,
	Panel,
	Section,
	StatusBadge,
} from "../../components/layout";
import { Button, Chip, Input } from "../../components/ui";
import { copyToClipboard } from "../../lib/toolkit";
import { testRegex, type RegexMatch } from "./lib";

/**
 * RegexTester — 正则表达式实时测试页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 (校验 / 正则测试) + 工具栏按钮
 * - 主体单列:
 *     - pattern 输入 + flags 输入 (并排)
 *     - text 大输入区 (多行)
 *     - 高亮区: 把 text 按 match 区段切分, 命中段着色显示
 *     - 匹配列表: 序号 / 起始位置 / 匹配文本 / 命名 + 位置捕获组
 * - lib.testRegex 永不抛错, 内部已自动加 g flag + 防无限循环 (上限 1000 match)
 * - 错误处理: pattern 编译失败时给出友好错误信息, 不让组件崩溃
 */

const SAMPLE_PATTERN = "(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})";
const SAMPLE_FLAGS = "g";
const SAMPLE_TEXT =
	"今天是 2024-01-15, 明天是 2024-01-16. 上线日 2023-12-31, 收尾日 2024-12-31.";

/** 速查表预设 (点击载入 pattern + flags + text) */
const PRESETS: ReadonlyArray<{
	pattern: string;
	flags: string;
	text: string;
	hint: string;
}> = [
	{
		pattern: "\\d+",
		flags: "g",
		text: "abc 123 def 456 ghi 7890",
		hint: "连续数字",
	},
	{
		pattern: "[A-Z][a-z]+",
		flags: "g",
		text: "Hello World, foo Bar, baz QUX.",
		hint: "首字母大写词",
	},
	{
		pattern: "\\b\\w+@\\w+\\.\\w+\\b",
		flags: "gi",
		text: "联系我: alice@example.com 或 BOB@test.org",
		hint: "邮箱粗匹配",
	},
	{
		pattern: "(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})",
		flags: "g",
		text: "2024-01-15 / 2023-12-31 / 1999-07-04",
		hint: "命名捕获日期",
	},
	{
		pattern: "https?://[^\\s]+",
		flags: "g",
		text: "访问 https://example.com 或 http://foo.bar/baz",
		hint: "URL",
	},
];

export const RegexTester = () => {
	const { t } = useTranslation();
	const [pattern, setPattern] = useState<string>(SAMPLE_PATTERN);
	const [flags, setFlags] = useState<string>(SAMPLE_FLAGS);
	const [text, setText] = useState<string>(SAMPLE_TEXT);
	const [copiedKey, setCopiedKey] = useState<string | null>(null);

	const result = useMemo(
		() => testRegex(pattern, flags, text),
		[pattern, flags, text],
	);

	const handleSample = () => {
		setPattern(SAMPLE_PATTERN);
		setFlags(SAMPLE_FLAGS);
		setText(SAMPLE_TEXT);
	};

	const handleClear = () => {
		setPattern("");
		setFlags("g");
		setText("");
	};

	const handleCopy = async (key: string, copied: string) => {
		if (!copied) return;
		const ok = await copyToClipboard(copied);
		if (ok) {
			setCopiedKey(key);
			window.setTimeout(() => setCopiedKey(null), 1200);
		}
	};

	const handleCopyAll = async () => {
		if (!result.ok || result.matches.length === 0) return;
		const lines = result.matches.map(
			(m, i) =>
				`#${String(i + 1).padStart(2, "0")}  @${m.index}  ${m.match}`,
		);
		await handleCopy("all", lines.join("\n"));
	};

	const matchCount = result.ok ? result.matches.length : 0;

	return (
		<ToolLayout
			title={t('tools.regex-tester.name')}
			category={t('groups.validator')}
			icon={<Regex size={13} strokeWidth={1.5} />}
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
						title={t('common.clear')}
					>
						{t('common.clear')}
					</Button>
					<Button
						variant="primary"
						size="sm"
						leftIcon={
							copiedKey === "all" ? (
								<Check size={11} strokeWidth={2} />
							) : (
								<Copy size={11} strokeWidth={1.5} />
							)
						}
						onClick={handleCopyAll}
						disabled={!result.ok || matchCount === 0}
					>
						{copiedKey === "all" ? t('common.copied') : t('regexTester.copyMatches', '复制匹配')}
					</Button>
				</>
			}
			footer={
				<span>
					使用原生 RegExp (V8) · 自动追加 g flag · 防无限循环上限 1000 个匹配
				</span>
			}
		>
			<Panel
				title="regex.tester"
				lang={result.ok ? `${matchCount} MATCH` : "ERR"}
				rightMeta={
					!result.ok ? (
						<StatusBadge state="err">{t('common.invalid', '编译错误')}</StatusBadge>
					) : matchCount > 0 ? (
						<StatusBadge state="ok">{t('regexTester.matchCount', { count: matchCount })}</StatusBadge>
					) : (
						<Chip variant="default" size="sm">
							{t('regexTester.noMatch')}
						</Chip>
					)
				}
			>
				<div className="scrollbar-thin h-full overflow-auto bg-bg-app px-4 py-4">
					{/* pattern + flags */}
					<div className="mb-3 flex flex-wrap items-end gap-2">
						<label className="flex flex-col gap-1 flex-1 min-w-[240px]">
							<span className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em]">
								{t('regexTester.patternLabel')}
							</span>
							<Input
								mono
								value={pattern}
								onChange={(e) => setPattern(e.target.value)}
								placeholder={t('regexTester.patternPlaceholder')}
								aria-label={t('regexTester.patternLabel')}
							/>
						</label>
						<label className="flex flex-col gap-1 w-32">
							<span className="text-[11px] font-medium text-fg-muted uppercase tracking-[0.06em]">
								{t('regexTester.flagsLabel')}
							</span>
							<Input
								mono
								value={flags}
								onChange={(e) => setFlags(e.target.value)}
								placeholder="g i m s u y"
								aria-label={t('regexTester.flagsLabel')}
							/>
						</label>
					</div>

					{/* 编译错误提示 */}
					{!result.ok && (
						<div className="mb-3 flex items-start gap-2 rounded-sm border border-err-line bg-err-soft px-3 py-2 text-err text-[11.5px]">
							<AlertCircle
								size={12}
								strokeWidth={1.5}
								className="mt-0.5 shrink-0"
							/>
							<span>{result.error}</span>
						</div>
					)}

					<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
						{/* 输入文本 */}
						<Section title={t('regexTester.textLabel')}>
							<textarea
								value={text}
								onChange={(e) => setText(e.target.value)}
								spellCheck={false}
								aria-label={t('regexTester.textLabel')}
								className="scrollbar-thin h-[260px] w-full resize-none bg-bg-code text-fg font-mono text-[12.5px] leading-[1.6] px-3 py-2 border border-border rounded-sm outline-none focus:outline-2 focus:outline focus:outline-accent-line focus:-outline-offset-1 placeholder:text-fg-faint"
								placeholder={t('regexTester.textPlaceholder')}
							/>
						</Section>

						{/* 高亮预览 */}
						<Section title={`${t('regexTester.resultsLabel')} (${matchCount})`}>
							<div className="scrollbar-thin h-[260px] w-full overflow-auto bg-bg-code rounded-sm border border-border px-3 py-2 font-mono text-[12.5px] leading-[1.6] whitespace-pre-wrap break-words">
								{result.ok ? (
									text.length === 0 ? (
										<span className="text-fg-faint">{t('common.waitingInput')}</span>
									) : matchCount === 0 ? (
										<span className="text-fg-muted">{text}</span>
									) : (
										<HighlightedText
											text={text}
											matches={result.matches}
										/>
									)
								) : (
									<span className="text-err">(pattern 编译失败)</span>
								)}
							</div>
						</Section>
					</div>

					{/* 匹配列表 */}
					{result.ok && matchCount > 0 && (
						<Section
							title={`${t('regexTester.matchesPanel')} (${matchCount})`}
							className="mt-3"
							bodyClassName="gap-0"
						>
							<div className="max-h-[360px] overflow-auto scrollbar-thin">
								{result.matches.map((m, i) => (
									<MatchRow
										key={`${m.index}-${i}`}
										index={i + 1}
										m={m}
										copied={copiedKey === `m-${i}`}
										onCopy={() => handleCopy(`m-${i}`, m.match)}
									/>
								))}
							</div>
						</Section>
					)}

					{/* 速查表 */}
					<Section title={t('regexTester.presetsTitle', '速查表 (点击载入)')} className="mt-3">
						<div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
							{PRESETS.map((p, i) => (
								<button
									key={`${p.pattern}-${i}`}
									type="button"
									onClick={() => {
										setPattern(p.pattern);
										setFlags(p.flags);
										setText(p.text);
									}}
									className="flex items-center gap-2 px-2 py-1.5 rounded-xs hover:bg-bg-hover text-left transition-colors duration-100"
									title={`载入 "${p.hint}"`}
								>
									<span className="font-mono text-[11.5px] text-fg flex-1 truncate">
										/{p.pattern}/{p.flags}
									</span>
									<span className="text-[10.5px] text-fg-muted shrink-0 hidden sm:inline">
										{p.hint}
									</span>
								</button>
							))}
						</div>
					</Section>
				</div>
			</Panel>
		</ToolLayout>
	);
};

RegexTester.displayName = "RegexTester";

/* ═══════════════════════════════════════════════════════════════
   高亮渲染 — 把 text 按 match 区段切片, 命中段着色
   ═══════════════════════════════════════════════════════════════ */

interface HighlightedTextProps {
	text: string;
	matches: RegexMatch[];
}

const HighlightedText = ({ text, matches }: HighlightedTextProps) => {
	// 按 index 升序处理 (lib 已保证, 这里再排一遍以防万一)
	const sorted = [...matches].sort((a, b) => a.index - b.index);
	const segments: Array<{ text: string; matched: boolean; key: string }> = [];
	let cursor = 0;
	sorted.forEach((m, i) => {
		if (m.index > cursor) {
			segments.push({
				text: text.slice(cursor, m.index),
				matched: false,
				key: `pre-${i}`,
			});
		}
		const end = m.index + m.match.length;
		// 零宽匹配 (end === m.index) 时跳过, 避免空 span
		if (end > m.index) {
			segments.push({
				text: text.slice(m.index, end),
				matched: true,
				key: `m-${i}`,
			});
			cursor = end;
		} else {
			cursor = m.index;
		}
	});
	if (cursor < text.length) {
		segments.push({
			text: text.slice(cursor),
			matched: false,
			key: "tail",
		});
	}
	return (
		<>
			{segments.map((s) =>
				s.matched ? (
					<mark
						key={s.key}
						className="bg-accent-soft text-accent rounded-xs px-0.5"
					>
						{s.text}
					</mark>
				) : (
					<span key={s.key}>{s.text}</span>
				),
			)}
		</>
	);
};

/* ═══════════════════════════════════════════════════════════════
   单条匹配
   ═══════════════════════════════════════════════════════════════ */

interface MatchRowProps {
	index: number;
	m: RegexMatch;
	copied: boolean;
	onCopy: () => void;
}

const MatchRow = ({ index, m, copied, onCopy }: MatchRowProps) => {
	const { t } = useTranslation();
	const named = Object.entries(m.namedGroups);
	return (
		<div className="flex flex-col gap-1 border-b border-border-soft py-1.5 px-1 last:border-b-0">
			<div className="flex items-center gap-2">
				<span className="text-[10.5px] text-fg-faint font-mono w-8 shrink-0 text-right">
					#{index}
				</span>
				<span className="text-[10.5px] text-fg-muted font-mono shrink-0">
					@{m.index}
				</span>
				<span className="flex-1 font-mono text-[12.5px] text-fg break-all">
					{m.match || <span className="text-fg-faint">(零宽匹配)</span>}
				</span>
				<button
					type="button"
					onClick={onCopy}
					disabled={!m.match}
					className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-xs text-fg-muted hover:text-fg hover:bg-bg-hover text-[10.5px] disabled:opacity-50 disabled:pointer-events-none transition-colors duration-100"
					title="复制匹配"
				>
					{copied ? (
						<Check size={10} strokeWidth={2} />
					) : (
						<Copy size={10} strokeWidth={1.5} />
					)}
				</button>
			</div>
			{(m.groups.length > 0 || named.length > 0) && (
				<div className="flex flex-wrap items-center gap-1.5 pl-10">
					{m.groups.map((g, gi) => (
						<Chip key={`g-${gi}`} variant="default" size="sm">
							<span className="font-mono">${gi + 1}=</span>
							<span className="font-mono">{g || t('common.empty')}</span>
						</Chip>
					))}
					{named.map(([k, v]) => (
						<Chip key={`n-${k}`} variant="accent" size="sm">
							<span className="font-mono">{k}=</span>
							<span className="font-mono">{v || t('common.empty')}</span>
						</Chip>
					))}
				</div>
			)}
		</div>
	);
};
