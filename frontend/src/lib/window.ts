import { Window } from "@wailsio/runtime";

/**
 * Wails 窗口控制封装
 *
 * 用途: 自定义 titlebar 调用窗口控制 (最小化/最大化/关闭)
 * 底层依赖: @wailsio/runtime 的 Window 单例 (默认指向当前窗口)
 *
 * 注意:
 * - 所有方法都是异步的, 返回 Promise
 * - 失败时静默 console.error, 不抛出异常以避免 UI 卡死
 * - 在浏览器开发模式 (非 wails 环境) 下会自动 fallback 为 noop
 */

const isWailsEnv = (): boolean => {
	return typeof window !== "undefined" && "_wails" in window;
};

const safeCall = async (
	name: string,
	fn: () => Promise<unknown>,
): Promise<void> => {
	if (!isWailsEnv()) {
		console.warn(`[wails-window] ${name} 在非 wails 环境下被调用, 已忽略`);
		return;
	}
	try {
		await fn();
	} catch (err) {
		console.error(`[wails-window] ${name} 调用失败:`, err);
	}
};

/**
 * 最小化窗口
 */
export const minimiseWindow = (): Promise<void> => {
	return safeCall("minimise", () => Window.Minimise());
};

/**
 * 最大化窗口
 */
export const maximiseWindow = (): Promise<void> => {
	return safeCall("maximise", () => Window.Maximise());
};

/**
 * 取消最大化 (恢复)
 */
export const unmaximiseWindow = (): Promise<void> => {
	return safeCall("unmaximise", () => Window.UnMaximise());
};

/**
 * 切换最大化状态 (双击 titlebar / 点击最大化按钮)
 */
export const toggleMaximiseWindow = (): Promise<void> => {
	return safeCall("toggleMaximise", () => Window.ToggleMaximise());
};

/**
 * 关闭窗口
 */
export const closeWindow = (): Promise<void> => {
	return safeCall("close", () => Window.Close());
};

/**
 * 查询当前是否最大化 (用于切换最大化/还原图标)
 */
export const isMaximised = async (): Promise<boolean> => {
	if (!isWailsEnv()) return false;
	try {
		return await Window.IsMaximised();
	} catch (err) {
		console.error("[wails-window] isMaximised 调用失败:", err);
		return false;
	}
};

/**
 * 设置窗口标题
 */
export const setWindowTitle = (title: string): Promise<void> => {
	return safeCall("setTitle", () => Window.SetTitle(title));
};
