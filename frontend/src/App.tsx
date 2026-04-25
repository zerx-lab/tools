import { AppShell } from "./components/layout";

/**
 * App 根组件
 *
 * 仅作为 AppShell 的薄包装层, 便于后续在此处:
 * - 注入全局 Provider (例如 Toast / Modal / Theme Provider)
 * - 处理全局快捷键 (例如 Ctrl+K 命令面板)
 * - 处理全局错误边界 (ErrorBoundary)
 *
 * 当前阶段保持精简, 直接渲染 AppShell.
 * 主题初始化在 src/stores/themeStore.ts 顶层完成 (避免 FOUC),
 * 不需要在这里再次同步.
 */
function App() {
	return <AppShell />;
}

export default App;
