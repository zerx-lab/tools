import { useCallback, useEffect, useRef } from "react";
import { cn } from "../../lib/cn";

/**
 * ResizeHandle — 拖拽改变父容器宽度的手柄
 *
 * 设计要点:
 * - 视觉为父容器右边缘的 1px 边线 (始终可见, 取代父级 border-r),
 *   hover / 拖拽时变 accent 色
 * - hit area 横跨视觉边线前后各 4px (共 8px), 鼠标更容易抓取
 * - 通过 `right: -4px` 把 8px 容器横向居中在父容器右边缘
 *   (早期版本使用 translate-x-1/2 实现, 但 transform 在某些 webview 下
 *    会影响 pointer-events 的命中测试, 导致拖拽无法触发, 故改用纯 offset)
 *
 * 事件实现要点:
 * - 拖拽全程通过 document 级 mousemove / mouseup 监听
 *   (鼠标快速甩出 handle DOM 时 React 合成事件会丢失, document 监听不会)
 * - 关键修复: 把外部传入的回调 (onResize / onResizeStart / onResizeEnd) 都
 *   存进 ref, document 监听器内部只读 ref.current, 这样:
 *   1. 不必把 handler 加进 useCallback 的依赖数组, 避免回调引用频繁变化
 *   2. addEventListener / removeEventListener 用稳定引用, 不会出现"加上去的
 *      mousemove 是 V1, 移除时却传入 V2"导致监听器泄漏
 *   3. 父组件每次重渲染传入新箭头函数也不会破坏拖拽流程
 *
 * 点击 vs 拖拽区分 (DRAG_THRESHOLD):
 * - mousedown 不立即触发 onResizeStart, 而是进入"待拖拽"状态
 * - 仅当 mousemove 累计位移 |deltaX| >= DRAG_THRESHOLD (3px) 时,
 *   才真正调用 onResizeStart 并开始派发 onResize
 * - 若用户没有移动就 mouseup (即纯点击), 不触发任何 onResize* 回调
 * - 解决场景: 折叠态下用户只是点了一下边线, sidebar 不应该误展开后又秒收
 *   (该 bug 源于 onResizeStart 让父组件切到"实时跟随" 视觉态, 但 width
 *    仍为展开值, 导致 sidebar 瞬间展开; 松手时 commitWidth 又落回折叠)
 *
 * 与 wails 协作:
 * - 容器加 .wails-no-drag, 防止该区域被 wails 误识别为窗口拖拽热区
 * - mousedown 时 stopPropagation + preventDefault, 避免触发选区 / 原生 drag-image
 *
 * 性能取舍:
 * - 拖拽中 onResize 被高频调用 (~60fps), 由调用方决定是否做节流
 * - 当前实现里 onResize 通常直接写入 zustand store, 单一订阅 + 浅比较, 开销可接受
 */
export interface ResizeHandleProps {
	/**
	 * 拖拽中实时回调, 提供累计偏移量 (px, 相对于 mousedown 时刻)
	 *
	 * 使用偏移量而非绝对宽度, 让父组件保留计算逻辑 (例如自行 clamp 到范围)
	 */
	onResize: (deltaX: number) => void;

	/**
	 * 拖拽开始时回调
	 *
	 * 父组件应在此快照当前宽度, 后续通过 onResize 的 deltaX 计算新宽度
	 */
	onResizeStart?: () => void;

	/**
	 * 拖拽结束时回调 (mouseup 或鼠标离开窗口)
	 */
	onResizeEnd?: () => void;

	/**
	 * 双击回调, 通常用于重置宽度
	 */
	onReset?: () => void;

	/**
	 * 可选: 拖拽方向, 默认 horizontal
	 * 当前仅支持 horizontal, 预留 vertical 便于未来复用
	 */
	direction?: "horizontal";

	/**
	 * 是否禁用 (折叠态下不应被拖拽)
	 */
	disabled?: boolean;

	className?: string;
}

export const ResizeHandle = ({
	onResize,
	onResizeStart,
	onResizeEnd,
	onReset,
	disabled = false,
	className,
}: ResizeHandleProps) => {
	/* ─── 拖拽状态 (用 ref 维护, 不触发重渲染) ─── */
	/** 是否处于"已激活"的拖拽 (即累计位移已超过阈值, 已调用 onResizeStart) */
	const draggingRef = useRef(false);
	/** 是否处于"待激活"状态 (mousedown 已发生, 但还未确认是拖拽还是点击) */
	const pendingRef = useRef(false);
	const startXRef = useRef(0);

	/**
	 * 拖拽激活阈值 (px)
	 *
	 * mousedown 后, 鼠标累计位移 |deltaX| 必须超过此值才算真正开始拖拽.
	 * 取 3px: 略大于人手抖动幅度, 又不至于让真实拖拽有明显延迟感.
	 */
	const DRAG_THRESHOLD = 3;

	/* ─── 回调 ref (避免闭包陈旧问题) ─── */
	const onResizeRef = useRef(onResize);
	const onResizeStartRef = useRef(onResizeStart);
	const onResizeEndRef = useRef(onResizeEnd);
	const onResetRef = useRef(onReset);

	useEffect(() => {
		onResizeRef.current = onResize;
	}, [onResize]);
	useEffect(() => {
		onResizeStartRef.current = onResizeStart;
	}, [onResizeStart]);
	useEffect(() => {
		onResizeEndRef.current = onResizeEnd;
	}, [onResizeEnd]);
	useEffect(() => {
		onResetRef.current = onReset;
	}, [onReset]);

	/**
	 * 在 ref 中保存稳定的 mousemove / mouseup handler
	 *
	 * 这两个 handler 全局只创建一次 (mount 时), 这样 addEventListener 与
	 * removeEventListener 用的是同一引用, 不会泄漏监听器
	 */
	const handlersRef = useRef<{
		move: (e: MouseEvent) => void;
		up: (e: MouseEvent) => void;
	} | null>(null);

	if (handlersRef.current === null) {
		const move = (e: MouseEvent) => {
			// 既未激活也不在 pending 中, 直接忽略 (理论上不应发生, 防御性判断)
			if (!draggingRef.current && !pendingRef.current) return;

			const deltaX = e.clientX - startXRef.current;

			// pending 阶段: 等待累计位移超过阈值才正式激活
			if (!draggingRef.current) {
				if (Math.abs(deltaX) < DRAG_THRESHOLD) return;
				// 跨过阈值, 正式进入拖拽态
				draggingRef.current = true;
				pendingRef.current = false;
				// 此时才锁定全局光标 / 禁用选区, 避免纯点击时也短暂改光标
				document.body.style.cursor = "col-resize";
				document.body.style.userSelect = "none";
				onResizeStartRef.current?.();
			}

			onResizeRef.current?.(deltaX);
		};
		const up = (_e: MouseEvent) => {
			const wasDragging = draggingRef.current;
			const wasPending = pendingRef.current;
			if (!wasDragging && !wasPending) return;

			draggingRef.current = false;
			pendingRef.current = false;

			document.removeEventListener("mousemove", move);
			document.removeEventListener("mouseup", up);

			// 仅在真正拖拽过 (跨过阈值) 时才清理光标 / 派发 onResizeEnd
			// 纯点击 (wasPending && !wasDragging) 不触发任何状态变更, sidebar
			// 视觉保持原样 (折叠仍折叠, 展开仍展开)
			if (wasDragging) {
				document.body.style.cursor = "";
				document.body.style.userSelect = "";
				onResizeEndRef.current?.();
			}
		};
		handlersRef.current = { move, up };
	}

	/**
	 * mousedown handler — 进入"待拖拽"状态 (尚未真正激活拖拽)
	 *
	 * 关键操作:
	 * 1. 记录起始 X 坐标, 设置 pendingRef = true
	 * 2. 注册 document 级 mousemove / mouseup 监听
	 * 3. preventDefault 防止触发原生 drag-image / 文字选区
	 *
	 * 注意: 这里 *不* 调用 onResizeStart, 也 *不* 修改 body 光标 / userSelect.
	 * 这些副作用都推迟到 mousemove 跨过 DRAG_THRESHOLD 的那一刻执行.
	 * 这样, 用户只是点击边线 (没有移动) 时, 父组件不会进入"拖拽视觉态",
	 * 也就不会触发"折叠态被点开瞬即收回"的闪烁 bug.
	 */
	const handleMouseDown = useCallback(
		(e: React.MouseEvent<HTMLDivElement>) => {
			if (disabled) return;
			/* 仅响应主键 (左键) */
			if (e.button !== 0) return;

			e.preventDefault();
			e.stopPropagation();

			const handlers = handlersRef.current;
			if (!handlers) return;

			pendingRef.current = true;
			draggingRef.current = false;
			startXRef.current = e.clientX;

			document.addEventListener("mousemove", handlers.move);
			document.addEventListener("mouseup", handlers.up);
		},
		[disabled],
	);

	/**
	 * 双击 → 重置 (常见 IDE 约定)
	 */
	const handleDoubleClick = useCallback(
		(e: React.MouseEvent<HTMLDivElement>) => {
			if (disabled) return;
			e.preventDefault();
			e.stopPropagation();
			onResetRef.current?.();
		},
		[disabled],
	);

	/**
	 * 卸载时强制清理 — 防止组件在拖拽 / pending 中被卸载导致光标 / 监听器泄漏
	 */
	useEffect(() => {
		return () => {
			const handlers = handlersRef.current;
			if (!handlers) return;
			if (draggingRef.current || pendingRef.current) {
				if (draggingRef.current) {
					document.body.style.cursor = "";
					document.body.style.userSelect = "";
				}
				document.removeEventListener("mousemove", handlers.move);
				document.removeEventListener("mouseup", handlers.up);
				draggingRef.current = false;
				pendingRef.current = false;
			}
		};
	}, []);

	if (disabled) {
		/* 禁用态: 完全不渲染, 不占据点击区域 */
		return null;
	}

	return (
		<div
			aria-hidden="true"
			className={cn(
				/*
				 * 定位:
				 * - absolute, 父级是 sidebar (relative)
				 * - top-0, h-full 撑满父容器高度
				 * - w-2 (8px) hit area, -right-1 (-4px) 让容器横向中心对齐父右边缘
				 *   即视觉上从父右边缘往左/右各延伸 4px
				 * - 不使用 translate-x, 避免 transform 在 webview 下影响 hit testing
				 */
				"wails-no-drag absolute top-0 -right-1 z-20 h-full w-2",
				/* 光标 + 防止文字选区 */
				"cursor-col-resize select-none",
				/* group 用于 hover 态控制内部边线颜色 */
				"group",
				className,
			)}
			onMouseDown={handleMouseDown}
			onDoubleClick={handleDoubleClick}
			title="拖动调整宽度 · 双击重置"
		>
			{/*
			 * 内部边线 — 居中, 1px 宽, 始终可见
			 *
			 * 设计:
			 * - 视觉上替代父 sidebar 的 border-r (展开态 sidebar 不再画自己的右边线)
			 * - 默认 border 颜色, hover/拖拽时变 accent 色
			 * - pointer-events-none 让所有鼠标事件落到外层 8px 容器上,
			 *   避免子元素吞掉事件
			 */}
			<div
				aria-hidden="true"
				className={cn(
					"pointer-events-none absolute left-1/2 top-0 h-full w-px -translate-x-1/2",
					/* 默认与 sidebar border 同色, 视觉上"取代" border-r */
					"bg-border",
					"transition-colors duration-150",
					"group-hover:bg-accent",
					"group-active:bg-accent",
				)}
			/>
		</div>
	);
};

ResizeHandle.displayName = "ResizeHandle";
