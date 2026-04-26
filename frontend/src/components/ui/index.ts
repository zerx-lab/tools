/**
 * UI 原子组件统一导出
 *
 * 用法:
 *   import { Button, Chip, Input, Kbd, Label, Sparkline, Bar, Stat } from "@/components/ui";
 */

export { Button } from "./Button";
export type { ButtonProps, ButtonVariant, ButtonSize } from "./Button";

export { Chip } from "./Chip";
export type { ChipProps, ChipVariant, ChipSize } from "./Chip";

export { Input } from "./Input";
export type { InputProps, InputSize } from "./Input";

export { Kbd } from "./Kbd";
export type { KbdProps } from "./Kbd";

export { CodeEditor } from "./CodeEditor";
export type { CodeEditorProps, CodeLang } from "./CodeEditor";

export { Label, Sparkline, Bar, Stat } from "./data-viz";
export type {
	LabelProps,
	SparklineProps,
	BarProps,
	StatProps,
} from "./data-viz";

export {
	ConfirmDialog,
	confirmDialog,
	useConfirmDialog,
} from "./ConfirmDialog";
export type {
	ConfirmDialogProps,
	ConfirmDialogOptions,
	ConfirmVariant,
} from "./ConfirmDialog";
