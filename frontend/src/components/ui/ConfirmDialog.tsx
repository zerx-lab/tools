import {
	useCallback,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from "react";
import { createRoot, type Root } from "react-dom/client";
import { AlertTriangle, Info } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../../lib/cn";

/**
 * ConfirmDialog — 确认对话框组件
 *
 * 设计要点:
 * - 替代浏览器原生 window.confirm / window.alert (Wails / 桌面应用中样式不统一, 且 Wails 会带 "wails.localhost 显示" 前缀)
 * - 提供两种用法:
 *   1. 受控组件: <ConfirmDialog open ... /> — 适用于已有 React 状态管理的场景
 *   2. 命令式 API: const ok = await confirmDialog({ title, message }) — 适用于事件回调中按需弹出
 * - variant: default (中性) / danger (危险操作, 用于结束进程 / 删除等)
 * - 命令式 API 内部通过动态 createRoot 挂载, 关闭后自动卸载并清理 DOM 节点
 * - 键盘交互:
 *   - Esc → 取消
 *   - Enter → 确认 (聚焦在确认按钮上)
 * - 点击遮罩层 → 取消 (与浏览器原生行为一致, 但可通过 dismissOnBackdrop=false 关闭)
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export type ConfirmVariant = "default" | "danger";

export interface ConfirmDialogOptions {
	/** 标题 (顶部加粗) */
	title?: ReactNode;
	/** 正文消息 (支持字符串或 ReactNode) */
	message: ReactNode;
	/** 确认按钮文案, 默认 "确认" */
	confirmText?: ReactNode;
	/** 取消按钮文案, 默认 "取消" */
	cancelText?: ReactNode;
	/** 视觉变体, danger 用红色确认按钮 + 警告图标 */
	variant?: ConfirmVariant;
	/** 是否允许点击遮罩或按 Esc 关闭, 默认 true */
	dismissOnBackdrop?: boolean;
}

export interface ConfirmDialogProps extends ConfirmDialogOptions {
	open: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}

/* ═══════════════════════════════════════════════════════════════
   受控组件
   ═══════════════════════════════════════════════════════════════ */

export const ConfirmDialog = ({
	open,
	title,
	message,
	confirmText = "确认",
	cancelText = "取消",
	variant = "default",
	dismissOnBackdrop = true,
	onConfirm,
	onCancel,
}: ConfirmDialogProps) => {
	const confirmBtnRef = useRef<HTMLButtonElement>(null);

	// 打开时聚焦到确认按钮, 支持 Enter 直接确认
	useEffect(() => {
		if (!open) return;
		// 等下一帧, 确保 DOM 已挂载
		const id = window.requestAnimationFrame(() => {
			confirmBtnRef.current?.focus();
		});
		return () => window.cancelAnimationFrame(id);
	}, [open]);

	// 全局键盘监听: Esc 取消, Enter 确认
	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				if (dismissOnBackdrop) onCancel();
			} else if (e.key === "Enter") {
				// 仅当焦点不在 textarea / input 上时才触发, 避免抢用户输入
				const tag = (document.activeElement?.tagName ?? "").toLowerCase();
				if (tag === "textarea" || tag === "input") return;
				e.preventDefault();
				onConfirm();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open, dismissOnBackdrop, onCancel, onConfirm]);

	const isDanger = variant === "danger";

	if (!open) return null;

	const handleBackdrop = () => {
		if (dismissOnBackdrop) onCancel();
	};

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby={title ? "confirm-dialog-title" : undefined}
			aria-describedby="confirm-dialog-message"
			className={cn(
				"fixed inset-0 z-[1000] flex items-center justify-center",
				"bg-black/40 backdrop-blur-[1px]",
			)}
			onMouseDown={(e) => {
				// 仅当 mousedown 起点为遮罩本身时才关闭, 避免拖拽内部文本时误触
				if (e.target === e.currentTarget) handleBackdrop();
			}}
		>
			<div
				className={cn(
					"min-w-[320px] max-w-[440px]",
					"rounded-md border border-border-strong bg-bg-surface shadow-2xl",
					"flex flex-col",
				)}
				// 阻止点击对话框本身冒泡到遮罩
				onMouseDown={(e) => e.stopPropagation()}
			>
				{/* ─── 头部 ─── */}
				<div className="flex items-start gap-3 px-4 pt-4">
					<span
						className={cn(
							"mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full",
							isDanger
								? "bg-err-soft text-err"
								: "bg-accent-soft text-accent",
						)}
					>
						{isDanger ? (
							<AlertTriangle size={16} strokeWidth={2} />
						) : (
							<Info size={16} strokeWidth={2} />
						)}
					</span>
					<div className="flex-1 min-w-0">
						{title && (
							<div
								id="confirm-dialog-title"
								className="text-[13px] font-semibold text-fg leading-5"
							>
								{title}
							</div>
						)}
						<div
							id="confirm-dialog-message"
							className={cn(
								"text-[12px] text-fg-muted leading-5 break-words",
								title ? "mt-1" : "",
							)}
						>
							{message}
						</div>
					</div>
				</div>

				{/* ─── 底部按钮区 ─── */}
				<div
					className={cn(
						"mt-4 flex items-center justify-end gap-2",
						"border-t border-border-soft bg-bg-raised/40 px-4 py-2.5",
						"rounded-b-md",
					)}
				>
					<Button variant="ghost" size="sm" onClick={onCancel}>
						{cancelText}
					</Button>
					<Button
						ref={confirmBtnRef}
						variant={isDanger ? "danger" : "primary"}
						size="sm"
						onClick={onConfirm}
					>
						{confirmText}
					</Button>
				</div>
			</div>
		</div>
	);
};

ConfirmDialog.displayName = "ConfirmDialog";

/* ═══════════════════════════════════════════════════════════════
   命令式 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 命令式确认对话框
 *
 * @example
 *   const ok = await confirmDialog({
 *     title: "结束进程",
 *     message: `确定要结束进程 ${name} (PID: ${pid}) 吗?`,
 *     variant: "danger",
 *     confirmText: "结束",
 *   });
 *   if (!ok) return;
 *
 * @returns 用户确认返回 true, 取消 / Esc / 点击遮罩返回 false
 */
export function confirmDialog(options: ConfirmDialogOptions): Promise<boolean> {
	return new Promise((resolve) => {
		// 创建独立挂载点, 避免污染主应用 DOM 树
		const container = document.createElement("div");
		container.setAttribute("data-confirm-dialog-host", "");
		document.body.appendChild(container);

		let root: Root | null = createRoot(container);
		let settled = false;

		const cleanup = () => {
			// 延迟卸载, 等动画播放结束 (后续若加 fade-out, 这里改为 setTimeout)
			if (root) {
				root.unmount();
				root = null;
			}
			if (container.parentNode) {
				container.parentNode.removeChild(container);
			}
		};

		const close = (result: boolean) => {
			if (settled) return;
			settled = true;
			resolve(result);
			// 重新渲染为 open=false 后立即卸载
			// (这里为简化直接卸载, 不做退出动画)
			cleanup();
		};

		const handleConfirm = () => close(true);
		const handleCancel = () => close(false);

		root.render(
			<ConfirmDialog
				open
				title={options.title}
				message={options.message}
				confirmText={options.confirmText}
				cancelText={options.cancelText}
				variant={options.variant}
				dismissOnBackdrop={options.dismissOnBackdrop}
				onConfirm={handleConfirm}
				onCancel={handleCancel}
			/>,
		);
	});
}

/* ═══════════════════════════════════════════════════════════════
   useConfirmDialog — Hook 形式 (受控)
   ═══════════════════════════════════════════════════════════════
   适用于希望与组件状态共存的场景:
     const { confirm, dialog } = useConfirmDialog();
     <>
       <button onClick={async () => {
         if (await confirm({ message: "继续?" })) doSomething();
       }} />
       {dialog}
     </>
*/
export function useConfirmDialog() {
	const [state, setState] = useState<{
		options: ConfirmDialogOptions;
		resolver: (v: boolean) => void;
	} | null>(null);

	const confirm = useCallback(
		(options: ConfirmDialogOptions): Promise<boolean> =>
			new Promise<boolean>((resolve) => {
				setState({ options, resolver: resolve });
			}),
		[],
	);

	const handleConfirm = useCallback(() => {
		state?.resolver(true);
		setState(null);
	}, [state]);

	const handleCancel = useCallback(() => {
		state?.resolver(false);
		setState(null);
	}, [state]);

	const dialog = state ? (
		<ConfirmDialog
			open
			title={state.options.title}
			message={state.options.message}
			confirmText={state.options.confirmText}
			cancelText={state.options.cancelText}
			variant={state.options.variant}
			dismissOnBackdrop={state.options.dismissOnBackdrop}
			onConfirm={handleConfirm}
			onCancel={handleCancel}
		/>
	) : null;

	return { confirm, dialog };
}
