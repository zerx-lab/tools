import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/globals.css";
// i18n 必须在任何使用 useTranslation 的组件渲染前初始化
import "./i18n";

/**
 * 应用入口
 *
 * 设计要点:
 * - 仅做最小化的初始化: 加载全局样式 + 挂载 App
 * - 主题初始化通过 src/stores/themeStore.ts 顶层副作用完成 (避免 FOUC)
 * - 暂不启用 React.StrictMode:
 *   - StrictMode 会在开发模式下双触发 useEffect, 与我们的轮询 / 定时器逻辑
 *     (TitleBar 的 isMaximised 轮询, StatusBar 的 mock 性能数据等) 不友好
 *   - 待全部副作用迁移到适当的清理逻辑后, 可以再启用
 */

const rootEl = document.getElementById("root");
if (!rootEl) {
	throw new Error("[main] 未找到 #root 容器, 请检查 index.html");
}

ReactDOM.createRoot(rootEl).render(<App />);
