/**
 * zh.ts — 简体中文翻译资源
 *
 * 覆盖范围:
 *   shell       — TitleBar / Sidebar / TabBar / StatusBar
 *   settings    — 设置页面所有区块
 *   home        — 首页欢迎区 / 工具网格
 *   groups      — 侧边栏分组标签
 *   tools       — 所有工具名称与描述 (70+)
 *   common      — 通用 UI 字符串 (按钮/状态/占位)
 *   工具专属 UI  — 各工具页面的特定字符串
 */

const zh = {
  /* ══════════════════════════════════════════════════════
     Shell — 窗口 / 导航框架
     ══════════════════════════════════════════════════════ */
  titlebar: {
    minimize: "最小化",
    maximize: "最大化",
    restore: "向下还原",
    close: "关闭",
    lightMode: "浅色模式",
    darkMode: "深色模式",
    switchToLight: "切换到浅色主题",
    switchToDark: "切换到深色主题",
  },

  sidebar: {
    aria: "侧边导航栏",
    collapse: "折叠侧边栏",
    expand: "展开侧边栏",
    settings: "设置",
    settingsShortcut: "设置 (Ctrl+,)",
    liveIndicator: "实时数据",
  },

  tabbar: {
    closeTab: "关闭 {{title}}",
    liveData: "实时数据",
  },

  /* ══════════════════════════════════════════════════════
     Settings — 设置页面
     ══════════════════════════════════════════════════════ */
  settings: {
    title: "设置",

    appearance: {
      title: "外观",
      theme: {
        label: "主题",
        desc: "选择界面的颜色主题",
        light: "浅色",
        dark: "深色",
        system: "跟随系统",
        systemCurrent: "跟随系统 (当前: {{current}})",
        currentLight: "浅色",
        currentDark: "深色",
        ariaLabel: "主题选择",
      },
    },

    language: {
      title: "语言",
      label: "界面语言",
      desc: "切换应用的显示语言",
      zh: "简体中文",
      en: "English",
      ariaLabel: "语言选择",
    },

    layout: {
      title: "布局",
      sidebar: {
        label: "侧边栏",
        desc: "当前宽度可通过拖拽右边缘调整，双击重置",
        collapsed: "已折叠",
        resetBtn: "重置",
        resetTitle: "重置为默认宽度",
        unit: "px",
      },
    },

    about: {
      title: "关于",
      description: "一个为开发者打造的工具集，集成 70+ 常用工具，开箱即用。",
      github: "GitHub 仓库",
      githubDesc: "查看源代码、提交 Issue 或 PR",
      report: "报告问题",
      reportDesc: "发现 Bug 或有功能建议？欢迎反馈",
    },
    hotkey: {
      title: "快捷启动",
      label: "全局快捷键",
      desc: "在任何地方按下此快捷键来显示/隐藏主窗口",
      current: "当前快捷键",
      change: "修改",
      recording: "正在录制...",
      recordingDesc: "请按下新的快捷键组合",
      cancel: "取消",
      save: "保存",
      reset: "恢复默认",
      resetTitle: "恢复为默认快捷键 Ctrl+Shift+Space",
      saved: "快捷键已保存",
      failed: "快捷键注册失败，请尝试其他组合",
      conflict: "该快捷键已被系统占用，请换一个",
      needModifier: "需要至少一个修饰键 (Ctrl / Shift / Alt)",
      pressEscToCancel: "按 Esc 取消录制",
    },
  },

  /* ══════════════════════════════════════════════════════
     Home — 首页
     ══════════════════════════════════════════════════════ */
  home: {
    welcome: "欢迎回来",
    toolsCount: "{{count}} 个工具 · 一次按键即达",
    description:
      "基于 Wails3 构建的桌面工具集。按 Ctrl+K 搜索任何工具，按 Ctrl+, 打开设置。所有工具单实例运行，切换零延迟。",
    descriptionShort:
      "按 {{search}} 搜索任何工具，按 {{settings}} 打开设置。所有工具单实例运行，切换零延迟。",
    openLauncher: "打开启动器",
    newDraft: "新建草稿",
    toolsSectionTitle: "工具",
    tip: "小提示",
    tipContent:
      "菜单项可以从左侧侧边栏点击，也可以从顶部 tab 切换。关闭 tab 后再次打开会保留之前的状态（后续接入持久化）。",
    liveChip: "实时",
    cpu: "CPU",
    memory: "内存",
    memoryUnit: "GB / {{total}}",
  },

  /* ══════════════════════════════════════════════════════
     Groups — 侧边栏分组
     ══════════════════════════════════════════════════════ */
  groups: {
    general: "概览",
    data: "数据 & 格式",
    text: "文本",
    crypto: "加密 & 哈希",
    generator: "生成器",
    converter: "转换器",
    web: "Web 工具",
    network: "网络 IT",
    math: "数学",
    measure: "时间 & 计量",
    validator: "校验",
    dev: "开发者",
    system: "系统 & 进程",
  },

  /* ══════════════════════════════════════════════════════
     Tools — 所有工具名称与描述
     ══════════════════════════════════════════════════════ */
  tools: {
    home: { name: "首页", desc: "工具启动器与最近使用" },

    /* 数据 & 格式 */
    json: { name: "JSON 格式化", desc: "格式化 · 校验 · 压缩 · 树状视图" },
    "json-minify": { name: "JSON 压缩", desc: "去空白 / 单行化 JSON" },
    "json-diff": { name: "JSON 对比", desc: "结构化 diff · 高亮差异" },
    "json-csv": { name: "JSON ↔ CSV", desc: "对象数组与 CSV 互转" },
    "json-xml": { name: "JSON ↔ XML", desc: "JSON 与 XML 互转" },
    "json-yaml": { name: "JSON ↔ YAML", desc: "JSON 与 YAML 互转" },
    "json-toml": { name: "JSON ↔ TOML", desc: "JSON 与 TOML 互转" },
    "yaml-toml": { name: "YAML ↔ TOML", desc: "YAML 与 TOML 互转" },
    "xml-formatter": { name: "XML 格式化", desc: "格式化 / 压缩 XML" },
    "sql-prettify": { name: "SQL 美化", desc: "格式化 SQL 语句" },

    /* 文本 */
    "case-converter": { name: "大小写转换", desc: "驼峰 / 蛇形 / 短横 / 标题" },
    slugify: { name: "Slugify", desc: "字符串 → URL slug" },
    "text-stats": { name: "文本统计", desc: "字符 / 单词 / 行数 / 字节" },
    "text-diff": { name: "文本对比", desc: "逐行 diff · 高亮变更" },
    lorem: { name: "Lorem Ipsum", desc: "占位文本生成器" },
    "string-obfuscator": { name: "字符串混淆", desc: "保留首尾，中间星号化" },
    numeronym: { name: "缩略词生成", desc: "Internationalization → i18n" },
    nato: { name: "NATO 字母表", desc: "文本 → NATO 拼读" },
    "ascii-art": { name: "ASCII 艺术字", desc: "文本 → 大字 ASCII 图" },

    /* 加密 & 哈希 */
    "hash-text": { name: "Hash 文本", desc: "MD5 / SHA-1 / SHA-256 / SHA-512" },
    hmac: { name: "HMAC 生成", desc: "HMAC-SHA1/256/512" },
    bcrypt: { name: "Bcrypt", desc: "Bcrypt 哈希 / 校验" },
    jwt: { name: "JWT 解析", desc: "解析 header / payload / 验证" },
    "token-generator": { name: "Token 生成器", desc: "随机 token（字母/数字/符号）" },
    "basic-auth": { name: "Basic Auth", desc: "用户名+密码 → Authorization 头" },
    "password-strength": { name: "密码强度", desc: "评估密码熵与破解时间" },
    encryption: { name: "对称加密", desc: "AES-GCM 加解密" },

    /* 生成器 */
    uuid: { name: "UUID 生成", desc: "v1 / v4 / v7 / NIL UUID" },
    ulid: { name: "ULID 生成", desc: "时序友好的 26 字符 ID" },
    "qr-code": { name: "QR 码生成", desc: "文本 / URL → 二维码" },
    "wifi-qr": { name: "WiFi QR", desc: "WiFi 配置 → 扫码连接" },
    "lorem-ipsum": { name: "占位文本", desc: "Lorem Ipsum 句段生成" },
    "svg-placeholder": { name: "SVG 占位图", desc: "尺寸 / 文字 / 颜色 SVG" },
    bip39: { name: "BIP39 助记词", desc: "生成 / 验证助记词" },
    "mac-address": { name: "MAC 地址", desc: "随机 MAC 地址生成" },
    "random-port": { name: "随机端口", desc: "随机非保留端口号" },

    /* 转换器 */
    "base64-string": { name: "Base64 字符串", desc: "Base64 编 / 解码" },
    "url-encode": { name: "URL 编码", desc: "URL encode / decode" },
    "html-entities": { name: "HTML 实体", desc: "HTML 实体编 / 解码" },
    "text-binary": { name: "文本 ↔ 二进制", desc: "文本与二进制串互转" },
    "text-unicode": { name: "文本 ↔ Unicode", desc: "文本与 \\uXXXX 互转" },
    "integer-base": { name: "整数进制", desc: "2 / 8 / 10 / 16 任意进制互转" },
    roman: { name: "罗马数字", desc: "罗马数字与阿拉伯数字互转" },
    temperature: { name: "温度转换", desc: "摄氏 / 华氏 / 开尔文" },
    "color-converter": { name: "颜色转换", desc: "HEX / RGB / HSL / HSV" },
    "date-time": { name: "日期时间", desc: "时间戳 · ISO · UTC · 本地" },
    "list-converter": { name: "列表转换", desc: "去重 / 排序 / 拼接 / 反转" },

    /* Web 工具 */
    "url-parser": { name: "URL 解析", desc: "解析 URL 各部分" },
    "user-agent": { name: "User-Agent 解析", desc: "浏览器 / 系统 / 设备识别" },
    "http-status": { name: "HTTP 状态码", desc: "状态码速查表" },
    "mime-types": { name: "MIME 类型", desc: "扩展名 ↔ MIME 互查" },
    "meta-tags": { name: "Meta 标签", desc: "Open Graph / Twitter Card 生成" },
    safelink: { name: "Safelink 解码", desc: "Outlook safelinks → 原始 URL" },

    /* 网络 IT */
    "ipv4-subnet": { name: "IPv4 子网计算", desc: "CIDR / 掩码 / 网段计算" },
    "ipv4-converter": { name: "IPv4 进制转换", desc: "点分 ↔ 十进制 ↔ 十六进制" },
    "ipv4-range": { name: "IPv4 范围扩展", desc: "起 → 止 IP 展开为列表" },
    chmod: { name: "Chmod 计算", desc: "可视化设置 Unix 权限" },

    /* 数学 */
    "math-eval": { name: "数学求值", desc: "支持函数 / 优先级 / 常量" },
    percentage: { name: "百分比计算", desc: "X 是 Y 的百分之多少" },
    eta: { name: "ETA 估算", desc: "进度 + 速率 → 剩余时间" },

    /* 时间 & 计量 */
    chronometer: { name: "秒表", desc: "高精度计时 · 圈速记录" },
    crontab: { name: "Crontab 解析", desc: "Cron 表达式 → 人类描述" },

    /* 校验 */
    iban: { name: "IBAN 校验", desc: "校验 / 解析 IBAN" },
    "email-normalize": { name: "邮箱归一化", desc: "去 + 标签 / 去点 (Gmail)" },
    phone: { name: "电话号码解析", desc: "格式化 / 国家识别" },
    "regex-tester": { name: "正则测试", desc: "实时匹配 / 高亮捕获组" },

    /* 开发者 */
    markdown: { name: "Markdown", desc: "Markdown → HTML 预览" },
    "git-memo": { name: "Git 命令速查", desc: "常用 Git 命令记忆" },

    /* 系统 & 进程 */
    process: { name: "进程查看器", desc: "CPU · 内存 · 进程树" },
    ports: { name: "端口查看器", desc: "监听端口 · 已建立连接 · PID" },

    /* 设置 */
    settings: { name: "设置", desc: "应用设置与偏好" },
  },

  /* ══════════════════════════════════════════════════════
     Common — 通用 UI 字符串
     ══════════════════════════════════════════════════════ */
  common: {
    copy: "复制",
    copied: "已复制",
    copyAll: "复制全部",
    clear: "清空",
    clearAll: "全部清空",
    sample: "示例",
    reset: "重置",
    swap: "互换",
    encode: "编码",
    decode: "解码",
    generate: "生成",
    validate: "校验",
    format: "格式化",
    compress: "压缩",
    empty: "(空)",
    waitingInput: "等待输入",
    waitingValidation: "等待校验",
    valid: "有效",
    invalid: "无效",
    error: "错误",
    ok: "正常",
    loading: "计算中…",
    checking: "校验中…",
    processing: "处理中…",
    input: "输入",
    output: "输出",
    bytes: "B",
    lines: "行",
    close: "关闭",
    cancel: "取消",
    confirm: "确认",
    search: "搜索",
    back: "返回",
    hash: "哈希",
    verify: "校验",
    open: "打开",
    save: "保存",
    run: "运行",
    stop: "停止",
    refresh: "刷新",
    add: "添加",
    remove: "移除",
    preview: "预览",
    download: "下载",
    upload: "上传",
    select: "选择",
    noData: "暂无数据",
    unknown: "未知",
    notFound: "未找到",
    result: "结果",
    results: "结果",
    matched: "匹配",
    noMatch: "无匹配",
    matched_count: "{{count}} 处匹配",
    linesCount: "{{count}} 行",
    bytesCount: "{{count}} B",
    charCount: "{{count}} 字符",
    wordCount: "{{count}} 单词",
  },

  /* ══════════════════════════════════════════════════════
     工具专属 UI 字符串
     ══════════════════════════════════════════════════════ */

  /* ─── JSON 格式化 ─── */
  jsonFormatter: {
    title: "JSON 格式化",
    category: "数据 & 格式",
    modes: {
      format: "格式化",
      minify: "压缩",
      tree: "树状",
    },
    indent: {
      label: "缩进",
      two: "2 空格",
      four: "4 空格",
      tab: "Tab",
    },
    inputPanel: "input.json",
    outputPanel: "output.json",
    inputPlaceholder: "在此粘贴 JSON…",
    status: {
      valid: "合法",
      invalid: "非法",
    },
    stats: {
      lines: "{{count}} 行",
      bytes: "{{count}} B",
    },
    error: {
      parse: "JSON 解析失败",
    },
  },

  /* ─── JSON 压缩 ─── */
  jsonMinify: {
    title: "JSON 压缩",
    category: "数据 & 格式",
    inputPlaceholder: "在此粘贴 JSON…",
  },

  /* ─── JSON 对比 ─── */
  jsonDiff: {
    title: "JSON 对比",
    category: "数据 & 格式",
    leftPanel: "JSON A",
    rightPanel: "JSON B",
    leftPlaceholder: "在此粘贴第一个 JSON…",
    rightPlaceholder: "在此粘贴第二个 JSON…",
    noDiff: "两个 JSON 完全一致",
    diffCount: "{{count}} 处差异",
  },

  /* ─── JSON ↔ CSV ─── */
  jsonCsv: {
    title: "JSON ↔ CSV",
    category: "数据 & 格式",
    toJson: "CSV → JSON",
    toCsv: "JSON → CSV",
    inputPlaceholder: "在此粘贴输入…",
    outputPlaceholder: "转换结果将在此显示…",
  },

  /* ─── JSON ↔ XML ─── */
  jsonXml: {
    title: "JSON ↔ XML",
    category: "数据 & 格式",
    toXml: "JSON → XML",
    toJson: "XML → JSON",
    inputPlaceholder: "在此粘贴输入…",
  },

  /* ─── JSON ↔ YAML ─── */
  jsonYaml: {
    title: "JSON ↔ YAML",
    category: "数据 & 格式",
    toYaml: "JSON → YAML",
    toJson: "YAML → JSON",
    inputPlaceholder: "在此粘贴输入…",
  },

  /* ─── JSON ↔ TOML ─── */
  jsonToml: {
    title: "JSON ↔ TOML",
    category: "数据 & 格式",
    toToml: "JSON → TOML",
    toJson: "TOML → JSON",
    inputPlaceholder: "在此粘贴输入…",
  },

  /* ─── YAML ↔ TOML ─── */
  yamlToml: {
    title: "YAML ↔ TOML",
    category: "数据 & 格式",
    toToml: "YAML → TOML",
    toYaml: "TOML → YAML",
    inputPlaceholder: "在此粘贴输入…",
  },

  /* ─── XML 格式化 ─── */
  xmlFormatter: {
    title: "XML 格式化",
    category: "数据 & 格式",
    inputPlaceholder: "在此粘贴 XML…",
    inputPanel: "input.xml",
    outputPanel: "output.xml",
  },

  /* ─── SQL 美化 ─── */
  sqlPrettify: {
    title: "SQL 美化",
    category: "数据 & 格式",
    inputPlaceholder: "在此粘贴 SQL…",
    inputPanel: "input.sql",
    outputPanel: "output.sql",
  },

  /* ─── 大小写转换 ─── */
  caseConverter: {
    title: "大小写转换",
    category: "文本",
    inputPlaceholder: "在此输入文本…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
    cases: {
      camel: "驼峰命名",
      pascal: "帕斯卡",
      snake: "蛇形命名",
      kebab: "短横线",
      upper: "全大写",
      lower: "全小写",
      title: "标题格式",
      sentence: "句子格式",
      constant: "常量格式",
    },
  },

  /* ─── Slugify ─── */
  slugify: {
    title: "Slugify",
    category: "文本",
    inputPlaceholder: "在此输入文本…",
    inputPanel: "input.txt",
    outputPanel: "slug",
    options: {
      lowercase: "全小写",
      separator: "分隔符",
    },
  },

  /* ─── 文本统计 ─── */
  textStats: {
    title: "文本统计",
    category: "文本",
    inputPlaceholder: "在此输入或粘贴文本…",
    stats: {
      characters: "字符",
      charactersNoSpace: "字符（不含空格）",
      words: "单词",
      sentences: "句子",
      paragraphs: "段落",
      lines: "行",
      bytes: "字节 (UTF-8)",
    },
  },

  /* ─── 文本对比 ─── */
  textDiff: {
    title: "文本对比",
    category: "文本",
    leftPanel: "原文",
    rightPanel: "新文",
    leftPlaceholder: "在此粘贴原始文本…",
    rightPlaceholder: "在此粘贴新版文本…",
    noDiff: "两段文本完全一致",
    diffCount: "{{count}} 处变更",
    added: "新增",
    removed: "删除",
    mode: {
      line: "逐行",
      word: "逐词",
      char: "逐字符",
    },
  },

  /* ─── Lorem Ipsum ─── */
  lorem: {
    title: "Lorem Ipsum",
    category: "文本",
    outputPanel: "lorem.txt",
    options: {
      paragraphs: "段落数",
      sentences: "句子数",
      words: "单词数",
      type: "类型",
      typeParagraph: "段落",
      typeSentence: "句子",
      typeWord: "单词",
    },
    generateBtn: "生成",
  },

  /* ─── 字符串混淆 ─── */
  stringObfuscator: {
    title: "字符串混淆",
    category: "文本",
    inputPlaceholder: "在此输入需要混淆的字符串…",
    options: {
      keepStart: "保留开头字符数",
      keepEnd: "保留结尾字符数",
      mask: "掩码字符",
    },
  },

  /* ─── 缩略词生成 ─── */
  numeronym: {
    title: "缩略词生成",
    category: "文本",
    inputPlaceholder: "在此输入单词，例如：Internationalization",
    outputPanel: "numeronym",
  },

  /* ─── NATO 字母表 ─── */
  nato: {
    title: "NATO 字母表",
    category: "文本",
    inputPlaceholder: "在此输入文本…",
    outputPanel: "nato.txt",
    spellBtn: "拼读",
  },

  /* ─── ASCII 艺术字 ─── */
  asciiArt: {
    title: "ASCII 艺术字",
    category: "文本",
    inputPlaceholder: "在此输入文字…",
    outputPanel: "ascii-art.txt",
    options: {
      font: "字体",
    },
  },

  /* ─── Hash 文本 ─── */
  hashText: {
    title: "Hash 文本",
    category: "加密 & 哈希",
    inputPlaceholder: "在此输入待哈希的文本…",
    inputPanel: "input.txt",
    hashesPanel: "hashes",
    inputAriaLabel: "待哈希文本",
    encodingAriaLabel: "输出编码",
    algosCount: "{{count}} 种算法",
    copyAlgo: "复制 {{algo}}",
    sampleTitle: "重置为示例文本",
    waitingInput: "等待输入",
  },

  /* ─── HMAC 生成 ─── */
  hmac: {
    title: "HMAC 生成",
    category: "加密 & 哈希",
    messagePlaceholder: "在此输入消息…",
    keyPlaceholder: "在此输入密钥…",
    messagePanel: "message.txt",
    resultPanel: "hmac-result",
    messageLabel: "消息",
    keyLabel: "密钥",
    algorithmLabel: "算法",
    encodingLabel: "编码",
  },

  /* ─── Bcrypt ─── */
  bcrypt: {
    title: "Bcrypt",
    category: "加密 & 哈希",
    mode: {
      hash: "哈希",
      verify: "校验",
    },
    modeAriaLabel: "bcrypt 模式",
    hashPanel: "bcrypt-hash",
    verifyPanel: "bcrypt-verify",
    passwordLabel: "密码",
    passwordPlaceholder: "待哈希的密码…",
    costLabel: "Cost（工作因子）",
    costHint: "cost 越大越安全，但耗时呈指数增长（10≈50ms，14≈1s）",
    costRange: "（{{min}}..{{max}}）",
    hashOutputLabel: "哈希输出",
    hashResultPlaceholder: '点击"生成哈希"后此处显示结果',
    verifyPasswordLabel: "待校验密码",
    verifyPasswordPlaceholder: "输入要校验的明文密码…",
    verifyHashLabel: "bcrypt 哈希",
    hashFormatValid: "格式合法",
    hashFormatInvalid: "格式非法",
    status: {
      generated: "已生成",
      waiting: "等待输入",
      matched: "匹配",
      notMatched: "不匹配",
      checking: "校验中",
      waitingVerify: "等待校验",
    },
    error: {
      emptyPassword: "请输入密码",
      emptyHash: "请输入待校验的 bcrypt 哈希",
      invalidFormat: "哈希格式不合法（需形如 $2b$10$...）",
    },
    result: {
      matched: "密码与哈希匹配",
      notMatched: "密码与哈希不匹配",
    },
    action: {
      generating: "计算中…",
      generate: "生成哈希",
      verifying: "校验中…",
      verify: "校验",
    },
    sampleHint: '先点击"哈希"生成一个哈希，复制到下方校验',
  },

  /* ─── JWT 解析 ─── */
  jwt: {
    title: "JWT 解析",
    category: "加密 & 哈希",
    inputPlaceholder: "在此粘贴 JWT…",
    inputPanel: "jwt-token",
    headerPanel: "header",
    payloadPanel: "payload",
    signaturePanel: "signature",
    secretLabel: "密钥（用于验证签名，可选）",
    secretPlaceholder: "输入 HMAC 密钥或 RSA/EC 公钥…",
    status: {
      valid: "签名有效",
      invalid: "签名无效",
      expired: "已过期",
      notVerified: "未验证",
    },
  },

  /* ─── Token 生成器 ─── */
  tokenGenerator: {
    title: "Token 生成器",
    category: "加密 & 哈希",
    outputPanel: "token",
    options: {
      length: "长度",
      uppercase: "大写字母",
      lowercase: "小写字母",
      numbers: "数字",
      symbols: "符号",
    },
    generateBtn: "重新生成",
  },

  /* ─── Basic Auth ─── */
  basicAuth: {
    title: "Basic Auth",
    category: "加密 & 哈希",
    usernameLabel: "用户名",
    passwordLabel: "密码",
    usernamePlaceholder: "username",
    passwordPlaceholder: "password",
    headerLabel: "Authorization 头",
    outputPanel: "authorization-header",
  },

  /* ─── 密码强度 ─── */
  passwordStrength: {
    title: "密码强度",
    category: "加密 & 哈希",
    inputPlaceholder: "在此输入密码…",
    inputLabel: "密码",
    strength: {
      veryWeak: "极弱",
      weak: "弱",
      fair: "一般",
      strong: "强",
      veryStrong: "非常强",
    },
    stats: {
      entropy: "熵",
      crackTime: "破解时间",
      length: "长度",
      score: "得分",
    },
  },

  /* ─── 对称加密 ─── */
  encryption: {
    title: "对称加密",
    category: "加密 & 哈希",
    mode: {
      encrypt: "加密",
      decrypt: "解密",
    },
    inputPlaceholder: "在此输入明文…",
    cipherPlaceholder: "在此粘贴密文（Base64）…",
    keyPlaceholder: "输入密钥（任意字符串，将被派生为 AES 密钥）…",
    inputPanel: "plaintext",
    outputPanel: "ciphertext",
    keyLabel: "密钥",
    algorithmLabel: "算法",
    status: {
      encrypted: "已加密",
      decrypted: "已解密",
      error: "操作失败",
    },
  },

  /* ─── UUID 生成 ─── */
  uuid: {
    title: "UUID 生成",
    category: "生成器",
    outputPanel: "uuids",
    options: {
      version: "版本",
      count: "数量",
      uppercase: "大写",
      hyphens: "连字符",
    },
    generateBtn: "重新生成",
    copyAll: "复制全部",
  },

  /* ─── ULID 生成 ─── */
  ulid: {
    title: "ULID 生成",
    category: "生成器",
    outputPanel: "ulids",
    options: {
      count: "数量",
      monotonic: "单调递增",
    },
    generateBtn: "重新生成",
  },

  /* ─── QR 码生成 ─── */
  qrCode: {
    title: "QR 码生成",
    category: "生成器",
    inputPlaceholder: "在此输入文本或 URL…",
    inputLabel: "内容",
    options: {
      errorLevel: "容错级别",
      size: "尺寸",
      format: "格式",
    },
    downloadBtn: "下载",
  },

  /* ─── WiFi QR ─── */
  wifiQr: {
    title: "WiFi QR",
    category: "生成器",
    ssidLabel: "网络名称（SSID）",
    passwordLabel: "密码",
    securityLabel: "安全类型",
    hiddenLabel: "隐藏网络",
    ssidPlaceholder: "WiFi 名称",
    passwordPlaceholder: "WiFi 密码",
  },

  /* ─── SVG 占位图 ─── */
  svgPlaceholder: {
    title: "SVG 占位图",
    category: "生成器",
    options: {
      width: "宽度",
      height: "高度",
      bgColor: "背景颜色",
      textColor: "文字颜色",
      text: "显示文字",
      fontSize: "字体大小",
    },
    copyBtn: "复制 SVG",
    preview: "预览",
  },

  /* ─── BIP39 助记词 ─── */
  bip39: {
    title: "BIP39 助记词",
    category: "生成器",
    options: {
      wordCount: "单词数量",
      language: "语言",
    },
    generateBtn: "生成新助记词",
    verifyMode: "验证模式",
    verifyPlaceholder: "输入助记词以验证…",
    status: {
      valid: "有效助记词",
      invalid: "无效助记词",
    },
  },

  /* ─── MAC 地址 ─── */
  macAddress: {
    title: "MAC 地址",
    category: "生成器",
    outputPanel: "mac-addresses",
    options: {
      count: "数量",
      separator: "分隔符",
      prefix: "前缀（OUI）",
    },
    generateBtn: "重新生成",
  },

  /* ─── 随机端口 ─── */
  randomPort: {
    title: "随机端口",
    category: "生成器",
    outputPanel: "ports",
    options: {
      count: "数量",
    },
    generateBtn: "重新生成",
    portRange: "范围：1024 – 65535",
  },

  /* ─── Base64 字符串 ─── */
  base64String: {
    title: "Base64 字符串",
    category: "转换器",
    direction: {
      encode: "编码",
      decode: "解码",
    },
    urlSafeLabel: "URL-safe",
    urlSafeTitle: "url-safe：使用 - _ 替换 + /，去除 padding",
    swapTitle: "切换方向（并把输出搬到输入侧）",
    sampleTitle: "加载示例数据",
    clearTitle: "清空输入",
    status: {
      valid: "有效",
      waitingInput: "等待输入",
      parseError: "解析错误",
    },
    error: {
      title: "Base64 解析失败",
      commonIssues: "常见问题",
      issue1: "检查是否含有非 Base64 字符（合法字符仅为 A-Z a-z 0-9 + / = -_）",
      issue2: "长度异常时尝试自动补 padding 仍不对齐，可能输入截断",
      issue3: "url-safe 与标准混用没问题，内部已自动归一化",
      unknown: "未知错误",
    },
    encode: {
      inputPlaceholder: "在此输入需要编码的文本…",
      outputPlaceholder: "(等待输入)",
    },
    decode: {
      inputPlaceholder: "在此粘贴 Base64 字符串（支持标准 / url-safe / 缺失 padding）…",
      outputPlaceholder: "(等待输入)",
    },
    statsLine: "{{bytes}} B · {{lines}} 行",
  },

  /* ─── URL 编码 ─── */
  urlEncode: {
    title: "URL 编码",
    category: "转换器",
    direction: {
      encode: "编码",
      decode: "解码",
    },
    inputPlaceholder: "在此输入文本…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
  },

  /* ─── HTML 实体 ─── */
  htmlEntities: {
    title: "HTML 实体",
    category: "转换器",
    direction: {
      encode: "编码",
      decode: "解码",
    },
    inputPlaceholder: "在此输入文本…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
  },

  /* ─── 文本 ↔ 二进制 ─── */
  textBinary: {
    title: "文本 ↔ 二进制",
    category: "转换器",
    direction: {
      encode: "文本 → 二进制",
      decode: "二进制 → 文本",
    },
    inputPlaceholder: "在此输入文本…",
    binaryPlaceholder: "在此输入二进制串（0 和 1，空格分隔）…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
    separator: "分隔符",
  },

  /* ─── 文本 ↔ Unicode ─── */
  textUnicode: {
    title: "文本 ↔ Unicode",
    category: "转换器",
    direction: {
      encode: "文本 → Unicode",
      decode: "Unicode → 文本",
    },
    inputPlaceholder: "在此输入文本…",
    unicodePlaceholder: "在此输入 Unicode 转义序列（如 \\u4e2d\\u6587）…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
  },

  /* ─── 整数进制 ─── */
  integerBase: {
    title: "整数进制",
    category: "转换器",
    inputPlaceholder: "在此输入整数…",
    labels: {
      decimal: "十进制",
      binary: "二进制",
      octal: "八进制",
      hex: "十六进制",
    },
    prefix: {
      binary: "0b",
      octal: "0o",
      hex: "0x",
    },
  },

  /* ─── 罗马数字 ─── */
  roman: {
    title: "罗马数字",
    category: "转换器",
    direction: {
      toRoman: "整数 → 罗马",
      fromRoman: "罗马 → 整数",
    },
    inputPlaceholder: "在此输入…",
    inputPanel: "input",
    outputPanel: "output",
  },

  /* ─── 温度转换 ─── */
  temperature: {
    title: "温度转换",
    category: "转换器",
    labels: {
      celsius: "摄氏度（°C）",
      fahrenheit: "华氏度（°F）",
      kelvin: "开尔文（K）",
      rankine: "兰金（°R）",
    },
    inputPlaceholder: "输入数值",
  },

  /* ─── 颜色转换 ─── */
  colorConverter: {
    title: "颜色转换",
    category: "转换器",
    labels: {
      hex: "HEX",
      rgb: "RGB",
      hsl: "HSL",
      hsv: "HSV",
      cmyk: "CMYK",
    },
    inputPlaceholder: "输入颜色值…",
    preview: "颜色预览",
    copyHex: "复制 HEX",
  },

  /* ─── 日期时间 ─── */
  dateTime: {
    title: "日期时间",
    category: "转换器",
    inputPlaceholder: "输入时间戳、ISO 8601、RFC2822 或任意日期字符串…",
    nowBtn: "现在",
    labels: {
      unixSec: "Unix 时间戳（秒）",
      unixMs: "Unix 时间戳（毫秒）",
      iso: "ISO 8601",
      utc: "UTC",
      local: "本地时间",
      rfc2822: "RFC 2822",
      relative: "相对时间",
    },
    status: {
      valid: "有效",
      invalid: "无效日期",
      empty: "等待输入",
    },
  },

  /* ─── 列表转换 ─── */
  listConverter: {
    title: "列表转换",
    category: "转换器",
    inputPlaceholder: "每行一项…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
    options: {
      unique: "去重",
      sort: "排序",
      reverse: "反转",
      trim: "去除首尾空白",
      filter: "过滤空行",
      join: "拼接输出",
      joinWith: "拼接符",
    },
  },

  /* ─── URL 解析 ─── */
  urlParser: {
    title: "URL 解析",
    category: "Web 工具",
    inputPlaceholder: "在此粘贴 URL…",
    inputPanel: "URL",
    outputPanel: "解析结果",
    labels: {
      protocol: "协议",
      host: "主机",
      port: "端口",
      pathname: "路径",
      search: "查询字符串",
      hash: "哈希",
      origin: "来源",
      params: "查询参数",
    },
  },

  /* ─── User-Agent 解析 ─── */
  userAgent: {
    title: "User-Agent 解析",
    category: "Web 工具",
    inputPlaceholder: "在此粘贴 User-Agent 字符串…",
    currentBtn: "使用当前浏览器 UA",
    labels: {
      browser: "浏览器",
      os: "操作系统",
      device: "设备",
      engine: "引擎",
      version: "版本",
    },
  },

  /* ─── HTTP 状态码 ─── */
  httpStatus: {
    title: "HTTP 状态码",
    category: "Web 工具",
    searchPlaceholder: "搜索状态码或描述…",
    categories: {
      "1xx": "1xx 信息",
      "2xx": "2xx 成功",
      "3xx": "3xx 重定向",
      "4xx": "4xx 客户端错误",
      "5xx": "5xx 服务器错误",
    },
  },

  /* ─── MIME 类型 ─── */
  mimeTypes: {
    title: "MIME 类型",
    category: "Web 工具",
    searchPlaceholder: "搜索扩展名或 MIME 类型…",
    extLabel: "扩展名",
    mimeLabel: "MIME 类型",
  },

  /* ─── Meta 标签 ─── */
  metaTags: {
    title: "Meta 标签",
    category: "Web 工具",
    preview: "预览",
    code: "代码",
    labels: {
      title: "标题",
      description: "描述",
      image: "图片 URL",
      url: "页面 URL",
      siteName: "网站名称",
      twitterCard: "Twitter 卡片类型",
    },
    placeholders: {
      title: "页面标题",
      description: "页面描述…",
      image: "https://example.com/image.jpg",
      url: "https://example.com",
      siteName: "My Site",
    },
  },

  /* ─── Safelink 解码 ─── */
  safelink: {
    title: "Safelink 解码",
    category: "Web 工具",
    inputPlaceholder: "在此粘贴 Outlook Safelink URL…",
    inputPanel: "safelink-url",
    outputPanel: "original-url",
  },

  /* ─── IPv4 子网计算 ─── */
  ipv4Subnet: {
    title: "IPv4 子网计算",
    category: "网络 IT",
    inputPlaceholder: "CIDR（如 192.168.1.0/24）或 IP + 掩码",
    labels: {
      network: "网络地址",
      broadcast: "广播地址",
      mask: "子网掩码",
      wildcardMask: "通配符掩码",
      firstHost: "第一个可用主机",
      lastHost: "最后一个可用主机",
      hosts: "可用主机数",
      prefix: "前缀长度",
      class: "IP 类别",
    },
  },

  /* ─── IPv4 进制转换 ─── */
  ipv4Converter: {
    title: "IPv4 进制转换",
    category: "网络 IT",
    labels: {
      dotted: "点分十进制",
      decimal: "十进制",
      hex: "十六进制",
      binary: "二进制",
    },
    inputPlaceholder: "在此输入 IP 地址…",
  },

  /* ─── IPv4 范围扩展 ─── */
  ipv4Range: {
    title: "IPv4 范围扩展",
    category: "网络 IT",
    startLabel: "起始 IP",
    endLabel: "结束 IP",
    startPlaceholder: "192.168.1.1",
    endPlaceholder: "192.168.1.254",
    outputPanel: "ip-list",
    totalCount: "共 {{count}} 个 IP",
    tooMany: "IP 过多，仅显示前 {{max}} 个",
  },

  /* ─── Chmod 计算 ─── */
  chmod: {
    title: "Chmod 计算",
    category: "网络 IT",
    labels: {
      owner: "所有者",
      group: "群组",
      others: "其他",
      read: "读取 (r)",
      write: "写入 (w)",
      execute: "执行 (x)",
      octal: "八进制",
      symbolic: "符号表示",
    },
  },

  /* ─── 数学求值 ─── */
  mathEval: {
    title: "数学求值",
    category: "数学",
    inputPlaceholder: "在此输入数学表达式，如 sin(π/2) + 1…",
    resultPanel: "result",
    error: {
      invalid: "无效表达式",
    },
  },

  /* ─── 百分比计算 ─── */
  percentage: {
    title: "百分比计算",
    category: "数学",
    modes: {
      whatPercent: "X 是 Y 的百分之多少？",
      percentOf: "Y 的 X% 是多少？",
      percentChange: "从 X 变为 Y 的变化百分比",
    },
    labels: {
      x: "X",
      y: "Y",
      result: "结果",
    },
    inputPlaceholder: "输入数值",
  },

  /* ─── ETA 估算 ─── */
  eta: {
    title: "ETA 估算",
    category: "数学",
    labels: {
      total: "总量",
      done: "已完成",
      rate: "速率",
      rateUnit: "单位/秒",
      elapsed: "已用时间",
      remaining: "剩余时间",
      eta: "预计完成时间",
      percent: "完成百分比",
    },
    inputPlaceholder: "输入数值",
  },

  /* ─── 秒表 ─── */
  chronometer: {
    title: "秒表",
    category: "时间 & 计量",
    startBtn: "开始",
    stopBtn: "暂停",
    resetBtn: "重置",
    lapBtn: "计圈",
    lapsTitle: "圈速记录",
    lapNumber: "第 {{n}} 圈",
    lapTime: "圈时",
    totalTime: "总时",
  },

  /* ─── Crontab 解析 ─── */
  crontab: {
    title: "Crontab 解析",
    category: "时间 & 计量",
    inputPlaceholder: "在此输入 Cron 表达式，如 0 9 * * 1-5",
    inputLabel: "Cron 表达式",
    descriptionLabel: "描述",
    nextRuns: "接下来的执行时间",
    fields: {
      minute: "分钟",
      hour: "小时",
      dayOfMonth: "日（月）",
      month: "月",
      dayOfWeek: "日（周）",
    },
    presets: "预设",
  },

  /* ─── IBAN 校验 ─── */
  iban: {
    title: "IBAN 校验",
    category: "校验",
    inputPlaceholder: "在此输入 IBAN，如 GB82 WEST 1234 5698 7654 32",
    inputLabel: "IBAN",
    labels: {
      country: "国家",
      bank: "银行代码",
      branch: "分行代码",
      account: "账号",
      valid: "校验结果",
    },
    status: {
      valid: "有效",
      invalid: "无效",
    },
  },

  /* ─── 邮箱归一化 ─── */
  emailNormalize: {
    title: "邮箱归一化",
    category: "校验",
    inputPlaceholder: "在此输入邮箱地址…",
    inputPanel: "email",
    outputPanel: "normalized",
    options: {
      removeSubaddress: "移除 + 子地址标签",
      removeDots: "移除点号（Gmail 规则）",
      toLowerCase: "转小写",
    },
  },

  /* ─── 电话号码解析 ─── */
  phone: {
    title: "电话号码解析",
    category: "校验",
    inputPlaceholder: "在此输入电话号码，如 +86 138 0000 0000",
    countryLabel: "默认国家",
    labels: {
      international: "国际格式",
      national: "本地格式",
      e164: "E.164 格式",
      country: "国家",
      type: "号码类型",
      valid: "是否有效",
    },
    status: {
      valid: "有效",
      invalid: "无效",
    },
  },

  /* ─── 正则测试 ─── */
  regexTester: {
    title: "正则测试",
    category: "校验",
    patternPlaceholder: "在此输入正则表达式…",
    textPlaceholder: "在此输入待测试的文本…",
    patternLabel: "正则表达式",
    flagsLabel: "标志位",
    textLabel: "测试文本",
    resultsLabel: "匹配结果",
    groups: "捕获组",
    noMatch: "无匹配",
    matchCount: "{{count}} 处匹配",
    matchesPanel: "matches",
    flags: {
      g: "g（全局）",
      i: "i（忽略大小写）",
      m: "m（多行）",
      s: "s（点匹配换行）",
    },
  },

  /* ─── Markdown ─── */
  markdown: {
    title: "Markdown",
    category: "开发者",
    inputPlaceholder: "在此输入 Markdown…",
    editorPanel: "markdown",
    previewPanel: "预览",
    mode: {
      split: "分栏",
      editor: "编辑",
      preview: "预览",
    },
  },

  /* ─── Git 命令速查 ─── */
  gitMemo: {
    title: "Git 命令速查",
    category: "开发者",
    searchPlaceholder: "搜索命令…",
    copyCommand: "复制命令",
    categories: {
      all: "全部",
      init: "初始化",
      staging: "暂存",
      commit: "提交",
      branch: "分支",
      remote: "远程",
      stash: "储藏",
      log: "日志",
      undo: "撤销",
    },
  },

  /* ─── 进程查看器 ─── */
  processExplorer: {
    title: "进程查看器",
    category: "系统 & 进程",
    searchPlaceholder: "按进程名或 PID 过滤…",
    columns: {
      pid: "PID",
      name: "名称",
      cpu: "CPU %",
      memory: "内存",
      status: "状态",
      user: "用户",
    },
    refreshInterval: "刷新间隔",
    killProcess: "结束进程",
    confirmKill: "确定要结束进程 {{name}}（PID: {{pid}}）吗？",
    confirmKillTitle: "结束进程",
  },

  /* ─── 端口查看器 ─── */
  portViewer: {
    title: "端口查看器",
    category: "系统 & 进程",
    searchPlaceholder: "按端口号或进程名过滤…",
    columns: {
      port: "端口",
      protocol: "协议",
      state: "状态",
      pid: "PID",
      process: "进程",
      address: "地址",
    },
    states: {
      listen: "监听",
      established: "已建立",
      closeWait: "关闭等待",
      timeWait: "等待超时",
    },
    refreshInterval: "刷新间隔",
    killProcess: "结束进程",
    confirmKill: "确定要结束端口 {{proc}}（PID: {{pid}}）的进程吗？",
    confirmKillTitle: "结束进程",
  },
} as const;

export default zh;
export type ZhTranslation = typeof zh;
