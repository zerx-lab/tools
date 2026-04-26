/**
 * i18n/index.ts — i18next 初始化
 *
 * 设计要点:
 * - 使用 react-i18next 集成 i18next
 * - 语言从 settingsStore 中读取 (持久化到 localStorage)
 * - 默认语言: zh (简体中文)
 * - 备用语言: zh (确保中文始终可用)
 * - interpolation.escapeValue = false (React 已做 XSS 转义)
 *
 * 使用方式:
 *   在 main.tsx 中 import './i18n'  (副作用 import, 确保早于任何 useTranslation 调用)
 *
 * 语言切换:
 *   import i18n from './i18n'
 *   i18n.changeLanguage('en')
 *   i18n.changeLanguage('zh')
 */

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import zh from "./locales/zh";
import en from "./locales/en";

export type Language = "zh" | "en";

/** 从 localStorage 读取持久化的语言偏好, 默认 'zh' */
const getStoredLanguage = (): Language => {
  if (typeof window === "undefined") return "zh";
  try {
    const raw = window.localStorage.getItem("ztool.settings.v1");
    if (raw) {
      const data = JSON.parse(raw) as { language?: string };
      if (data.language === "zh" || data.language === "en") {
        return data.language;
      }
    }
  } catch {
    // ignore
  }
  return "zh";
};

i18n
  .use(initReactI18next)
  .init({
    resources: {
      zh: { translation: zh },
      en: { translation: en },
    },
    lng: getStoredLanguage(),
    fallbackLng: "zh",
    interpolation: {
      escapeValue: false,
    },
    // 禁用 i18next 的调试输出 (生产环境)
    debug: false,
    // 找不到 key 时不打印警告 (用 defaultValue 兜底的场景)
    missingKeyNoValueFallbackToKey: true,
  });

export default i18n;
