import { useMemo, useState } from "react";
import {
	ArrowLeftRight,
	Check,
	Copy,
	FileCode2,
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
import { jsonToYaml, yamlToJson } from "./lib";
import { useTranslation } from "react-i18next";

/**
 * JsonYaml — JSON ↔ YAML 互转页面
 *
 * 设计要点:
 * - 顶部 ToolLayout: 面包屑 + 方向切换 + 操作按钮
 * - 主体 IOSplit: 左输入 / 右输出
 * - 方向切换: encode = JSON → YAML, decode = YAML → JSON
 * - 错误处理: 全部包在 try/catch 中, 用 StatusBadge + ErrorPane 友好显示
 */

type Direction = "encode" | "decode";

const SAMPLE_JSON = `{
  "name": "ztool",
  "version": "0.1.0",
  "users": [
    { "name": "li", "age": 20 },
    { "name": "chen", "age": 22 }
  ],
  "settings": {
    "theme": "dark",
    "lang": "zh"
  }
}`;

const SAMPLE_YAML = `name: ztool
version: 0.1.0
users:
  - name: li
    age: 20
  - name: chen
    age: 22
settings:
  theme: dark
  lang: zh
`;

interface ConvertResult {
	ok: boolean;
	output: string;
	error?: string;
}

/**
 * 根据方向计算输出
 *
 * - encode: JSON.parse → jsonToYaml
 * - decode: yamlToJson → JSON.stringify (缩进 2)
 */
const runConvert = (input: string, direction: Direction): ConvertResult => {
	if (input.trim().length === 0) return { ok: true, output: "" };
	try {
		if (direction === "encode") {
			const parsed: unknown = JSON.parse(input);
			return { ok: true, output: jsonToYaml(parsed) };
		}
		const parsed = yamlToJson(input);
		return { ok: true, output: JSON.stringify(parsed, null, 2) };
	} catch (err) {
		return {
			ok: false,
			output: "",
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

export const JsonYaml = () => {
	const { t } = useTranslation();
	const [direction, setDirection] = useState<Direction>("encode");
	const [input, setInput] = useState<string>(SAMPLE_JSON);
	const [copied, setCopied] = useState(false);

	const result = useMemo(
		() => runConvert(input, direction),
		[input, direction],
	);
	const inputStats = useMemo(() => measure(input), [input]);
	const outputStats = useMemo(() => measure(result.output), [result.output]);

	const handleCopy = async () => {
		if (!result.ok || !result.output) return;
		const ok = await copyToClipboard(result.output);
		if (ok) {
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		}
	};

	const handleSample = () => {
		setInput(direction === "encode" ? SAMPLE_JSON : SAMPLE_YAML);
	};
	const handleClear = () => setInput("");

	const handleSwap = () => {
		const next: Direction = direction === "encode" ? "decode" : "encode";
		if (result.ok && result.output) {
			setInput(result.output);
		}
		setDirection(next);
	};

	const inputTitle = direction === "encode" ? "input.json" : "input.yaml";
	const outputTitle = direction === "encode" ? "output.yaml" : "output.json";
	const inputLang = direction === "encode" ? "JSON" : "YAML";
	const outputLang = direction === "encode" ? "YAML" : "JSON";

	return (
		<ToolLayout
			title={t('tools.json-yaml.name')}
			category={t('groups.data')}
			icon={<FileCode2 size={13} strokeWidth={1.5} />}
			toolbar={
				<>
					<DirectionSwitch value={direction} onChange={setDirection} />
					<span className="h-3.5 w-px bg-border" aria-hidden="true" />
					<Button
						variant="default"
						size="sm"
						leftIcon={<ArrowLeftRight size={11} strokeWidth={1.5} />}
						onClick={handleSwap}
						title={t('common.swap')}
					>
						{t('common.swap')}
					</Button>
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
								{inputStats.bytes} B · {inputStats.lines} 行
							</span>
						}
					>
						<CodeArea
							value={input}
							onChange={setInput}
							language={direction === "encode" ? "json" : "yaml"}
							placeholder={t('jsonYaml.inputPlaceholder')}
							aria-label={t('common.input')}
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
								value={result.output}
								language={direction === "encode" ? "yaml" : "json"}
								whitespace="pre-wrap"
								emptyText={t('common.waitingInput')}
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

JsonYaml.displayName = "JsonYaml";

/* ═══════════════════════════════════════════════════════════════
   方向切换器
   ═══════════════════════════════════════════════════════════════ */

interface DirectionSwitchProps {
	value: Direction;
	onChange: (v: Direction) => void;
}

const DirectionSwitch = ({ value, onChange }: DirectionSwitchProps) => {
	const { t } = useTranslation();
	const options: { label: string; value: Direction }[] = [
		{ label: t('jsonYaml.toYaml'), value: "encode" },
		{ label: t('jsonYaml.toJson'), value: "decode" },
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
   错误展示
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
					<span className="font-medium">{t('jsonYaml.convertError', '转换失败')}</span>
					<span className="text-fg-muted whitespace-pre-wrap">{message}</span>
				</div>
			</div>
		</div>
	);
};
