package main

import (
	"embed"
	_ "embed"
	"log"

	"github.com/wailsapp/wails/v3/pkg/application"
)

// Wails 使用 Go 的 `embed` 包将前端文件嵌入到二进制中。
// frontend/dist 目录下的所有文件会被嵌入并通过资源服务器对外暴露。
// 详见: https://pkg.go.dev/embed
//
//go:embed all:frontend/dist
var assets embed.FS

// main 应用入口
//
// 关键配置说明:
//   - Frameless: true 移除原生窗口边框 (无标题栏, 无原生最小化/最大化/关闭按钮)
//     由前端 src/components/layout/TitleBar.tsx 渲染自定义 titlebar
//   - 拖拽: 通过 CSS 属性 `--wails-draggable: drag` 标记可拖动区域
//     具体实现见 frontend/src/styles/globals.css 中的 .wails-drag 工具类
//   - Mac 使用 HiddenInset 风格保留原生交通灯按钮 (符合 macOS 习惯)
//     Windows / Linux 使用纯 frameless + 自绘 titlebar
//   - 初始尺寸 1280x820 与设计稿一致, 最小尺寸防止 UI 错位
func main() {
	app := application.New(application.Options{
		Name:        "ztool",
		Description: "ztool — 桌面工具集 (Wails3 + React + TypeScript)",
		Services: []application.Service{
			application.NewService(&GreetService{}),
			application.NewService(&SystemService{}),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Name:  "main",
		Title: "ztool",

		// 初始尺寸 — 与设计稿一致 (1280x820)
		Width:  1280,
		Height: 820,

		// 最小尺寸 — 保障侧边栏 + 主区 + 详情面板的最小可用宽度
		MinWidth:  960,
		MinHeight: 600,

		// frameless: 移除原生窗口装饰, 使用前端自绘 titlebar
		Frameless: true,

		// 初始位置 — 屏幕居中
		InitialPosition: application.WindowCentered,

		// 背景色 — 与 dark 主题 --bg-app (#0c0c0e) 对齐, 避免初始化时闪白
		BackgroundColour: application.NewRGB(12, 12, 14),

		// macOS 特定配置
		// HiddenInset 模式保留交通灯按钮但隐藏原生 titlebar 内容,
		// 与前端 titlebar 共存; InvisibleTitleBarHeight 给交通灯让出空间
		Mac: application.MacWindow{
			InvisibleTitleBarHeight: 36,
			Backdrop:                application.MacBackdropTranslucent,
			TitleBar:                application.MacTitleBarHiddenInset,
		},

		// Windows 特定配置
		// DisableFramelessWindowDecorations=false 保留 Aero Shadow 与圆角
		// (Windows 11 自动应用圆角, Windows 10 仅保留阴影)
		Windows: application.WindowsWindow{
			DisableFramelessWindowDecorations: false,
			DisableIcon:                       true,
		},

		URL: "/",
	})

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
