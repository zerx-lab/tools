package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync"

	"github.com/wailsapp/wails/v3/pkg/application"
	"golang.design/x/hotkey"
)

// HotkeyConfig 全局快捷键配置
type HotkeyConfig struct {
	Modifiers []string `json:"modifiers"` // e.g. ["ctrl","shift"]
	Key       string   `json:"key"`       // e.g. "space"
	Display   string   `json:"display"`   // e.g. "Ctrl+Shift+Space"
}

var defaultHotkey = HotkeyConfig{
	Modifiers: []string{"ctrl", "shift"},
	Key:       "space",
}

// HotkeyService 管理全局快捷键注册与窗口显隐
// 导出方法（GetHotkey / SetHotkey / ResetHotkey）由 Wails 自动绑定到前端
type HotkeyService struct {
	mu     sync.Mutex
	config HotkeyConfig
	hk     *hotkey.Hotkey
	cancel context.CancelFunc
	win    *application.WebviewWindow
}

func newHotkeyService() *HotkeyService {
	cfg := defaultHotkey
	cfg.Display = buildHotkeyDisplay(cfg.Modifiers, cfg.Key)
	s := &HotkeyService{config: cfg}
	s.loadConfig()
	return s
}

func (s *HotkeyService) setWindow(w *application.WebviewWindow) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.win = w
}

func (s *HotkeyService) configPath() string {
	dir, _ := os.UserConfigDir()
	return filepath.Join(dir, "ztool", "hotkey.json")
}

func (s *HotkeyService) loadConfig() {
	data, err := os.ReadFile(s.configPath())
	if err != nil {
		return
	}
	var cfg HotkeyConfig
	if err := json.Unmarshal(data, &cfg); err != nil {
		return
	}
	if cfg.Display == "" {
		cfg.Display = buildHotkeyDisplay(cfg.Modifiers, cfg.Key)
	}
	s.config = cfg
}

func (s *HotkeyService) saveConfig() {
	path := s.configPath()
	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		slog.Warn("hotkey: mkdir failed", "err", err)
		return
	}
	data, _ := json.MarshalIndent(s.config, "", "  ")
	_ = os.WriteFile(path, data, 0644)
}

// GetHotkey 返回当前快捷键配置（Wails 绑定到前端）
func (s *HotkeyService) GetHotkey() HotkeyConfig {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.config
}

// SetHotkey 更新快捷键配置并重新注册（Wails 绑定到前端）
func (s *HotkeyService) SetHotkey(modifiers []string, key string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.config = HotkeyConfig{
		Modifiers: modifiers,
		Key:       key,
		Display:   buildHotkeyDisplay(modifiers, key),
	}
	s.saveConfig()
	return s.restart()
}

// ResetHotkey 恢复默认快捷键（Wails 绑定到前端）
func (s *HotkeyService) ResetHotkey() error {
	return s.SetHotkey(defaultHotkey.Modifiers, defaultHotkey.Key)
}

// start 注册快捷键并启动监听 goroutine（内部调用，不暴露给前端）
func (s *HotkeyService) start() {
	s.mu.Lock()
	defer s.mu.Unlock()
	if err := s.restart(); err != nil {
		slog.Warn("hotkey: register failed", "key", s.config.Display, "err", err)
	} else {
		slog.Info("hotkey: registered", "key", s.config.Display)
	}
}

// stop 停止监听（内部调用）
func (s *HotkeyService) stop() {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.stopLocked()
}

func (s *HotkeyService) stopLocked() {
	if s.cancel != nil {
		s.cancel()
		s.cancel = nil
	}
	if s.hk != nil {
		_ = s.hk.Unregister()
		s.hk = nil
	}
}

func (s *HotkeyService) restart() error {
	s.stopLocked()

	mods, err := parseHotkeyMods(s.config.Modifiers)
	if err != nil {
		return err
	}
	k, err := parseHotkeyKey(s.config.Key)
	if err != nil {
		return err
	}

	hk := hotkey.New(mods, k)
	if err := hk.Register(); err != nil {
		return fmt.Errorf("register %q: %w", s.config.Display, err)
	}
	s.hk = hk

	ctx, cancel := context.WithCancel(context.Background())
	s.cancel = cancel

	w := s.win
	go func() {
		for {
			select {
			case <-ctx.Done():
				return
			case <-hk.Keydown():
				if w == nil {
					continue
				}
				if w.IsVisible() {
					w.Hide()
				} else {
					w.Show()
				}
			}
		}
	}()
	return nil
}

// ─── helper functions ────────────────────────────────────────────────────────

func parseHotkeyMods(mods []string) ([]hotkey.Modifier, error) {
	var result []hotkey.Modifier
	for _, m := range mods {
		switch strings.ToLower(m) {
		case "ctrl", "control":
			result = append(result, hotkey.ModCtrl)
		case "shift":
			result = append(result, hotkey.ModShift)
		case "alt", "option":
			result = append(result, hotkey.ModAlt)
		case "super", "win", "cmd", "command", "meta":
			result = append(result, hotkey.ModWin)
		default:
			return nil, fmt.Errorf("unknown modifier: %q", m)
		}
	}
	return result, nil
}

func parseHotkeyKey(k string) (hotkey.Key, error) {
	switch strings.ToLower(k) {
	case "space", " ":
		return hotkey.KeySpace, nil
	case "return", "enter":
		return hotkey.KeyReturn, nil
	case "escape", "esc":
		return hotkey.KeyEscape, nil
	case "tab":
		return hotkey.KeyTab, nil
	case "delete", "backspace":
		return hotkey.KeyDelete, nil
	case "left":
		return hotkey.KeyLeft, nil
	case "right":
		return hotkey.KeyRight, nil
	case "up":
		return hotkey.KeyUp, nil
	case "down":
		return hotkey.KeyDown, nil
	case "f1":
		return hotkey.KeyF1, nil
	case "f2":
		return hotkey.KeyF2, nil
	case "f3":
		return hotkey.KeyF3, nil
	case "f4":
		return hotkey.KeyF4, nil
	case "f5":
		return hotkey.KeyF5, nil
	case "f6":
		return hotkey.KeyF6, nil
	case "f7":
		return hotkey.KeyF7, nil
	case "f8":
		return hotkey.KeyF8, nil
	case "f9":
		return hotkey.KeyF9, nil
	case "f10":
		return hotkey.KeyF10, nil
	case "f11":
		return hotkey.KeyF11, nil
	case "f12":
		return hotkey.KeyF12, nil
	}
	// 单个字母 a-z
	lower := strings.ToLower(k)
	if len(lower) == 1 && lower[0] >= 'a' && lower[0] <= 'z' {
		return hotkey.Key(lower[0]), nil // hotkey.KeyA = 0x0061 = 'a'
	}
	return 0, fmt.Errorf("unsupported key: %q", k)
}

// buildHotkeyDisplay 构建用于展示的字符串，如 "Ctrl+Shift+Space"
func buildHotkeyDisplay(modifiers []string, key string) string {
	parts := make([]string, 0, len(modifiers)+1)
	for _, m := range modifiers {
		switch strings.ToLower(m) {
		case "ctrl", "control":
			if runtime.GOOS == "darwin" {
				parts = append(parts, "⌃")
			} else {
				parts = append(parts, "Ctrl")
			}
		case "shift":
			if runtime.GOOS == "darwin" {
				parts = append(parts, "⇧")
			} else {
				parts = append(parts, "Shift")
			}
		case "alt", "option":
			if runtime.GOOS == "darwin" {
				parts = append(parts, "⌥")
			} else {
				parts = append(parts, "Alt")
			}
		case "super", "win", "cmd", "command", "meta":
			if runtime.GOOS == "darwin" {
				parts = append(parts, "⌘")
			} else {
				parts = append(parts, "Win")
			}
		}
	}
	// 规范化 key 名称
	switch strings.ToLower(key) {
	case "space", " ":
		parts = append(parts, "Space")
	case "return", "enter":
		parts = append(parts, "Enter")
	case "escape", "esc":
		parts = append(parts, "Esc")
	case "tab":
		parts = append(parts, "Tab")
	case "delete", "backspace":
		parts = append(parts, "Del")
	default:
		parts = append(parts, strings.ToUpper(key))
	}
	return strings.Join(parts, "+")
}
