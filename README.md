# ZTools

一个跨平台桌面工具集，基于 Wails3 + React + TypeScript 构建，移植并扩展自 [it-tools](https://github.com/CorentinTh/it-tools)，提供约 70 个开发常用的离线工具。

## 特性

- 🛠️ **70+ 工具**：覆盖编码转换、加密哈希、文本处理、数据格式、网络计算、时间日期、生成器等
- 🖥️ **系统工具**：进程查看器、端口查看器（基于 gopsutil 的真实系统数据）
- 🌍 **多语言**：内置简体中文 / English 切换
- ⌨️ **全局快捷键**：默认 `Ctrl+Shift+Space` 唤出/隐藏窗口（可自定义）
- 📌 **系统托盘**：关闭即最小化驻留，随时可呼出
- 🎨 **代码高亮**：CodeMirror 6 提供 JSON/XML/SQL/YAML/HTML/Markdown 高亮
- 🔒 **完全离线**：所有工具本地运行，无需联网

## 技术栈

- **后端**：Go 1.25 + Wails v3 (alpha.78)
- **前端**：React 18 + TypeScript + Vite + Tailwind CSS + Zustand
- **测试**：Vitest（67 个测试文件，1340+ 用例）
- **国际化**：i18next + react-i18next

## 开发

依赖 [Task](https://taskfile.dev/) 与 [Wails3 CLI](https://v3alpha.wails.io/)。

```bash
# 开发模式（前端热更新）
task dev

# 生产构建
task build

# 打包为安装包
task package

# 前端测试
cd frontend && npm test
```

## 目录结构

```
ztool/
├── main.go                # Wails 应用入口（窗口、托盘、热键）
├── greetservice.go        # 示例服务
├── hotkeyservice.go       # 全局快捷键服务
├── systemservice.go       # 进程 / 网络连接查询服务
├── build/                 # 平台构建配置与图标资源
├── design/                # 设计稿与图标源文件
└── frontend/
    ├── src/
    │   ├── features/      # 各工具页面（每个工具一目录：lib.ts + lib.test.ts + *.tsx）
    │   ├── components/    # 通用 UI 组件 与 布局
    │   ├── data/          # 工具注册表
    │   ├── i18n/          # 中英文翻译
    │   └── lib/           # 工具函数与 CodeMirror 主题
    └── bindings/          # Wails 自动生成的 Go ↔ TS 绑定
```

## 许可

MIT