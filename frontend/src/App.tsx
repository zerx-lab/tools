import { AppShell } from "./components/layout";
// 确保 settingsStore 在应用启动时立即初始化,
// 使 themePreference="system" 能在首帧正确解析系统主题并覆盖 themeStore 的初始值.
import "./stores/settingsStore";

/**
 * App 根组件
 *
 * 仅作为 AppShell 的薄包装层, 便于后续在此处:
 * - 注入全局 Provider (例如 Toast / Modal / Theme Provider)
 * - 处理全局快捷键 (例如 Ctrl+K 命令面板)
 * - 处理全局错误边界 (ErrorBoundary)
 *
 * 当前阶段保持精简, 直接渲染 AppShell.
 * 主题初始化在 src/stores/themeStore.ts 顶层完成 (避免 FOUC).
 * settingsStore 的 side-effect import 确保 themePreference="system" 能在启动时覆盖.
 */
function App() {
	return <AppShell />;
}

export default App;
