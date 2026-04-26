package main

import (
	"embed"
	_ "embed"
	"log"
	"runtime"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
	"github.com/wailsapp/wails/v3/pkg/icons"
)

//go:embed all:frontend/dist
var assets embed.FS

//go:embed build/appicon.png
var appIcon []byte

func main() {
	// 全局快捷键服务（先于 app 初始化，以便注册为 Wails Service）
	hs := newHotkeyService()

	app := application.New(application.Options{
		Name:        "ztool",
		Description: "ztool — 桌面工具集 (Wails3 + React + TypeScript)",
		Icon:        appIcon,
		Services: []application.Service{
			application.NewService(&GreetService{}),
			application.NewService(&SystemService{}),
			application.NewService(hs),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		Mac: application.MacOptions{
			// 关闭主窗口后不退出，改为驻留系统托盘
			ApplicationShouldTerminateAfterLastWindowClosed: false,
		},
	})

	// ─── 主窗口 ──────────────────────────────────────────────────────────────
	window := app.Window.NewWithOptions(application.WebviewWindowOptions{
		Name:  "main",
		Title: "ztool",

		Width:     1280,
		Height:    820,
		MinWidth:  960,
		MinHeight: 600,

		Frameless:        true,
		InitialPosition:  application.WindowCentered,
		BackgroundColour: application.NewRGB(12, 12, 14),

		Mac: application.MacWindow{
			InvisibleTitleBarHeight: 36,
			Backdrop:                application.MacBackdropTranslucent,
			TitleBar:                application.MacTitleBarHiddenInset,
		},
		Windows: application.WindowsWindow{
			DisableFramelessWindowDecorations: false,
			DisableIcon:                       true,
		},

		URL: "/",
	})

	// 关闭按钮 → 隐藏窗口而非退出（系统托盘驻留）
	window.RegisterHook(events.Common.WindowClosing, func(e *application.WindowEvent) {
		window.Hide()
		e.Cancel()
	})

	// 将窗口引用传入快捷键服务，并启动监听
	hs.setWindow(window)
	hs.start()

	// ─── 系统托盘 ─────────────────────────────────────────────────────────────
	tray := app.SystemTray.New()

	// 设置系统托盘图标
	if runtime.GOOS == "darwin" {
		tray.SetTemplateIcon(icons.SystrayMacTemplate)
	} else {
		tray.SetIcon(appIcon)
	}

	// 托盘菜单
	trayMenu := app.NewMenu()
	trayMenu.Add("Show ZTools").OnClick(func(ctx *application.Context) {
		window.Show()
	})
	trayMenu.AddSeparator()
	trayMenu.Add("Quit").OnClick(func(ctx *application.Context) {
		hs.stop()
		app.Quit()
	})
	tray.SetMenu(trayMenu)

	// 点击托盘图标切换窗口显隐
	tray.OnClick(func() {
		if window.IsVisible() {
			window.Hide()
		} else {
			window.Show()
		}
	})

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
