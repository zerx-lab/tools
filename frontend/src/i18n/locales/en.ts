/**
 * en.ts — English translation resources
 *
 * Coverage:
 *   shell       — TitleBar / Sidebar / TabBar / StatusBar
 *   settings    — All settings page sections
 *   home        — Home welcome area / tool grid
 *   groups      — Sidebar group labels
 *   tools       — All tool names and descriptions (70+)
 *   common      — Common UI strings (buttons/status/placeholders)
 *   Tool-specific UI — Specific strings for each tool page
 */

const en = {
  /* ══════════════════════════════════════════════════════
     Shell — Window / Navigation Frame
     ══════════════════════════════════════════════════════ */
  titlebar: {
    minimize: "Minimize",
    maximize: "Maximize",
    restore: "Restore Down",
    close: "Close",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
    switchToLight: "Switch to Light Theme",
    switchToDark: "Switch to Dark Theme",
  },

  sidebar: {
    aria: "Side Navigation",
    collapse: "Collapse Sidebar",
    expand: "Expand Sidebar",
    settings: "Settings",
    settingsShortcut: "Settings (Ctrl+,)",
    liveIndicator: "Live data",
  },

  tabbar: {
    closeTab: "Close {{title}}",
    liveData: "Live data",
  },

  /* ══════════════════════════════════════════════════════
     Settings — Settings Page
     ══════════════════════════════════════════════════════ */
  settings: {
    title: "Settings",

    appearance: {
      title: "Appearance",
      theme: {
        label: "Theme",
        desc: "Choose the color theme for the interface",
        light: "Light",
        dark: "Dark",
        system: "System",
        systemCurrent: "System (current: {{current}})",
        currentLight: "Light",
        currentDark: "Dark",
        ariaLabel: "Theme selection",
      },
    },

    language: {
      title: "Language",
      label: "Display Language",
      desc: "Change the application display language",
      zh: "简体中文",
      en: "English",
      ariaLabel: "Language selection",
    },

    layout: {
      title: "Layout",
      sidebar: {
        label: "Sidebar",
        desc: "Drag the right edge to resize, double-click to reset",
        collapsed: "Collapsed",
        resetBtn: "Reset",
        resetTitle: "Reset to default width",
        unit: "px",
      },
    },

    about: {
      title: "About",
      description: "A developer toolbox with 70+ tools, ready out of the box.",
      github: "GitHub Repository",
      githubDesc: "View source code, submit Issues or PRs",
      report: "Report an Issue",
      reportDesc: "Found a bug or have a feature request? Feedback welcome",
    },
    hotkey: {
      title: "Quick Launch",
      label: "Global Shortcut",
      desc: "Press this shortcut anywhere to show/hide the main window",
      current: "Current shortcut",
      change: "Change",
      recording: "Recording...",
      recordingDesc: "Press the new key combination",
      cancel: "Cancel",
      save: "Save",
      reset: "Reset to Default",
      resetTitle: "Reset to default Ctrl+Shift+Space",
      saved: "Shortcut saved",
      failed: "Shortcut registration failed, please try another combination",
      conflict: "This shortcut is already used by the system",
      needModifier: "At least one modifier key is required (Ctrl / Shift / Alt)",
      pressEscToCancel: "Press Esc to cancel recording",
    },
  },

  /* ══════════════════════════════════════════════════════
     Home — Home Page
     ══════════════════════════════════════════════════════ */
  home: {
    welcome: "Welcome back",
    toolsCount: "{{count}} tools · one keystroke away",
    description:
      "A desktop toolbox built with Wails3. Press Ctrl+K to search any tool, Ctrl+, to open settings. All tools run as single instances with zero-latency switching.",
    descriptionShort:
      "Press {{search}} to search any tool, {{settings}} to open settings. All tools run as single instances with zero-latency switching.",
    openLauncher: "Open Launcher",
    newDraft: "New Draft",
    toolsSectionTitle: "Tools",
    tip: "Tips",
    tipContent:
      "Tools can be opened from the left sidebar or by switching tabs at the top. Reopening a closed tab restores its previous state (persistence coming soon).",
    liveChip: "Live",
    cpu: "CPU",
    memory: "Memory",
    memoryUnit: "GB / {{total}}",
  },

  /* ══════════════════════════════════════════════════════
     Groups — Sidebar Groups
     ══════════════════════════════════════════════════════ */
  groups: {
    general: "Overview",
    data: "Data & Format",
    text: "Text",
    crypto: "Crypto & Hash",
    generator: "Generator",
    converter: "Converter",
    web: "Web Tools",
    network: "Network IT",
    math: "Math",
    measure: "Time & Measure",
    validator: "Validator",
    dev: "Developer",
    system: "System & Process",
  },

  /* ══════════════════════════════════════════════════════
     Tools — All Tool Names and Descriptions
     ══════════════════════════════════════════════════════ */
  tools: {
    home: { name: "Home", desc: "Tool launcher and recent tools" },

    /* Data & Format */
    json: { name: "JSON Formatter", desc: "Format · Validate · Minify · Tree View" },
    "json-minify": { name: "JSON Minify", desc: "Remove whitespace / single-line JSON" },
    "json-diff": { name: "JSON Diff", desc: "Structured diff · Highlight differences" },
    "json-csv": { name: "JSON ↔ CSV", desc: "Convert between object arrays and CSV" },
    "json-xml": { name: "JSON ↔ XML", desc: "Convert between JSON and XML" },
    "json-yaml": { name: "JSON ↔ YAML", desc: "Convert between JSON and YAML" },
    "json-toml": { name: "JSON ↔ TOML", desc: "Convert between JSON and TOML" },
    "yaml-toml": { name: "YAML ↔ TOML", desc: "Convert between YAML and TOML" },
    "xml-formatter": { name: "XML Formatter", desc: "Format / Minify XML" },
    "sql-prettify": { name: "SQL Prettify", desc: "Format SQL statements" },

    /* Text */
    "case-converter": { name: "Case Converter", desc: "camelCase / snake_case / kebab-case / Title" },
    slugify: { name: "Slugify", desc: "String → URL slug" },
    "text-stats": { name: "Text Stats", desc: "Chars / Words / Lines / Bytes" },
    "text-diff": { name: "Text Diff", desc: "Line-by-line diff · Highlight changes" },
    lorem: { name: "Lorem Ipsum", desc: "Placeholder text generator" },
    "string-obfuscator": { name: "String Obfuscator", desc: "Keep first/last, mask middle with asterisks" },
    numeronym: { name: "Numeronym Generator", desc: "Internationalization → i18n" },
    nato: { name: "NATO Alphabet", desc: "Text → NATO phonetic spelling" },
    "ascii-art": { name: "ASCII Art", desc: "Text → Large ASCII art" },

    /* Crypto & Hash */
    "hash-text": { name: "Hash Text", desc: "MD5 / SHA-1 / SHA-256 / SHA-512" },
    hmac: { name: "HMAC Generator", desc: "HMAC-SHA1/256/512" },
    bcrypt: { name: "Bcrypt", desc: "Bcrypt hash / verify" },
    jwt: { name: "JWT Parser", desc: "Parse header / payload / verify signature" },
    "token-generator": { name: "Token Generator", desc: "Random token (letters/digits/symbols)" },
    "basic-auth": { name: "Basic Auth", desc: "Username+password → Authorization header" },
    "password-strength": { name: "Password Strength", desc: "Evaluate password entropy and crack time" },
    encryption: { name: "Symmetric Encryption", desc: "AES-GCM encrypt/decrypt" },

    /* Generator */
    uuid: { name: "UUID Generator", desc: "v1 / v4 / v7 / NIL UUID" },
    ulid: { name: "ULID Generator", desc: "Time-ordered 26-character ID" },
    "qr-code": { name: "QR Code Generator", desc: "Text / URL → QR Code" },
    "wifi-qr": { name: "WiFi QR", desc: "WiFi config → Scan to connect" },
    "lorem-ipsum": { name: "Placeholder Text", desc: "Lorem Ipsum paragraph generator" },
    "svg-placeholder": { name: "SVG Placeholder", desc: "Size / Text / Color SVG" },
    bip39: { name: "BIP39 Mnemonic", desc: "Generate / validate mnemonic phrases" },
    "mac-address": { name: "MAC Address", desc: "Random MAC address generator" },
    "random-port": { name: "Random Port", desc: "Random non-reserved port number" },

    /* Converter */
    "base64-string": { name: "Base64 String", desc: "Base64 encode / decode" },
    "url-encode": { name: "URL Encode", desc: "URL encode / decode" },
    "html-entities": { name: "HTML Entities", desc: "HTML entity encode / decode" },
    "text-binary": { name: "Text ↔ Binary", desc: "Convert between text and binary string" },
    "text-unicode": { name: "Text ↔ Unicode", desc: "Convert between text and \\uXXXX escapes" },
    "integer-base": { name: "Integer Base", desc: "Convert between base 2 / 8 / 10 / 16" },
    roman: { name: "Roman Numerals", desc: "Convert between Roman and Arabic numerals" },
    temperature: { name: "Temperature Converter", desc: "Celsius / Fahrenheit / Kelvin" },
    "color-converter": { name: "Color Converter", desc: "HEX / RGB / HSL / HSV" },
    "date-time": { name: "Date & Time", desc: "Timestamp · ISO · UTC · Local" },
    "list-converter": { name: "List Converter", desc: "Deduplicate / Sort / Join / Reverse" },

    /* Web Tools */
    "url-parser": { name: "URL Parser", desc: "Parse URL components" },
    "user-agent": { name: "User-Agent Parser", desc: "Browser / OS / Device detection" },
    "http-status": { name: "HTTP Status Codes", desc: "Status code reference table" },
    "mime-types": { name: "MIME Types", desc: "Extension ↔ MIME lookup" },
    "meta-tags": { name: "Meta Tags", desc: "Open Graph / Twitter Card generator" },
    safelink: { name: "Safelink Decoder", desc: "Outlook safelinks → original URL" },

    /* Network IT */
    "ipv4-subnet": { name: "IPv4 Subnet Calculator", desc: "CIDR / Mask / Network calculation" },
    "ipv4-converter": { name: "IPv4 Base Converter", desc: "Dotted ↔ Decimal ↔ Hex" },
    "ipv4-range": { name: "IPv4 Range Expander", desc: "Start → End IP expanded to list" },
    chmod: { name: "Chmod Calculator", desc: "Visually configure Unix permissions" },

    /* Math */
    "math-eval": { name: "Math Evaluator", desc: "Supports functions / precedence / constants" },
    percentage: { name: "Percentage Calculator", desc: "What percent is X of Y?" },
    eta: { name: "ETA Calculator", desc: "Progress + rate → remaining time" },

    /* Time & Measure */
    chronometer: { name: "Stopwatch", desc: "High-precision timing · Lap records" },
    crontab: { name: "Crontab Parser", desc: "Cron expression → human description" },

    /* Validator */
    iban: { name: "IBAN Validator", desc: "Validate / parse IBAN" },
    "email-normalize": { name: "Email Normalizer", desc: "Remove + tags / dots (Gmail)" },
    phone: { name: "Phone Number Parser", desc: "Format / country detection" },
    "regex-tester": { name: "Regex Tester", desc: "Live match / highlight capture groups" },

    /* Developer */
    markdown: { name: "Markdown", desc: "Markdown → HTML preview" },
    "git-memo": { name: "Git Cheatsheet", desc: "Common Git command reference" },

    /* System & Process */
    process: { name: "Process Explorer", desc: "CPU · Memory · Process tree" },
    ports: { name: "Port Viewer", desc: "Listening ports · Established connections · PID" },

    /* Settings */
    settings: { name: "Settings", desc: "Application settings and preferences" },
  },

  /* ══════════════════════════════════════════════════════
     Common — Common UI Strings
     ══════════════════════════════════════════════════════ */
  common: {
    copy: "Copy",
    copied: "Copied",
    copyAll: "Copy All",
    clear: "Clear",
    clearAll: "Clear All",
    sample: "Sample",
    reset: "Reset",
    swap: "Swap",
    encode: "Encode",
    decode: "Decode",
    generate: "Generate",
    validate: "Validate",
    format: "Format",
    compress: "Compress",
    empty: "(empty)",
    waitingInput: "Waiting for input",
    waitingValidation: "Waiting for validation",
    valid: "Valid",
    invalid: "Invalid",
    error: "Error",
    ok: "OK",
    loading: "Computing…",
    checking: "Checking…",
    processing: "Processing…",
    input: "Input",
    output: "Output",
    bytes: "B",
    lines: "lines",
    close: "Close",
    cancel: "Cancel",
    confirm: "Confirm",
    search: "Search",
    back: "Back",
    hash: "Hash",
    verify: "Verify",
    open: "Open",
    save: "Save",
    run: "Run",
    stop: "Stop",
    refresh: "Refresh",
    add: "Add",
    remove: "Remove",
    preview: "Preview",
    download: "Download",
    upload: "Upload",
    select: "Select",
    noData: "No data",
    unknown: "Unknown",
    notFound: "Not found",
    result: "Result",
    results: "Results",
    matched: "Matched",
    noMatch: "No match",
    matched_count: "{{count}} match(es)",
    linesCount: "{{count}} lines",
    bytesCount: "{{count}} B",
    charCount: "{{count}} chars",
    wordCount: "{{count}} words",
  },

  /* ══════════════════════════════════════════════════════
     Tool-Specific UI Strings
     ══════════════════════════════════════════════════════ */

  /* ─── JSON Formatter ─── */
  jsonFormatter: {
    title: "JSON Formatter",
    category: "Data & Format",
    modes: {
      format: "Format",
      minify: "Minify",
      tree: "Tree",
    },
    indent: {
      label: "Indent",
      two: "2 spaces",
      four: "4 spaces",
      tab: "Tab",
    },
    inputPanel: "input.json",
    outputPanel: "output.json",
    inputPlaceholder: "Paste JSON here…",
    status: {
      valid: "Valid",
      invalid: "Invalid",
    },
    stats: {
      lines: "{{count}} lines",
      bytes: "{{count}} B",
    },
    error: {
      parse: "JSON parse failed",
    },
  },

  /* ─── JSON Minify ─── */
  jsonMinify: {
    title: "JSON Minify",
    category: "Data & Format",
    inputPlaceholder: "Paste JSON here…",
  },

  /* ─── JSON Diff ─── */
  jsonDiff: {
    title: "JSON Diff",
    category: "Data & Format",
    leftPanel: "JSON A",
    rightPanel: "JSON B",
    leftPlaceholder: "Paste the first JSON here…",
    rightPlaceholder: "Paste the second JSON here…",
    noDiff: "Both JSONs are identical",
    diffCount: "{{count}} difference(s)",
  },

  /* ─── JSON ↔ CSV ─── */
  jsonCsv: {
    title: "JSON ↔ CSV",
    category: "Data & Format",
    toJson: "CSV → JSON",
    toCsv: "JSON → CSV",
    inputPlaceholder: "Paste input here…",
    outputPlaceholder: "Converted result will appear here…",
  },

  /* ─── JSON ↔ XML ─── */
  jsonXml: {
    title: "JSON ↔ XML",
    category: "Data & Format",
    toXml: "JSON → XML",
    toJson: "XML → JSON",
    inputPlaceholder: "Paste input here…",
  },

  /* ─── JSON ↔ YAML ─── */
  jsonYaml: {
    title: "JSON ↔ YAML",
    category: "Data & Format",
    toYaml: "JSON → YAML",
    toJson: "YAML → JSON",
    inputPlaceholder: "Paste input here…",
  },

  /* ─── JSON ↔ TOML ─── */
  jsonToml: {
    title: "JSON ↔ TOML",
    category: "Data & Format",
    toToml: "JSON → TOML",
    toJson: "TOML → JSON",
    inputPlaceholder: "Paste input here…",
  },

  /* ─── YAML ↔ TOML ─── */
  yamlToml: {
    title: "YAML ↔ TOML",
    category: "Data & Format",
    toToml: "YAML → TOML",
    toYaml: "TOML → YAML",
    inputPlaceholder: "Paste input here…",
  },

  /* ─── XML Formatter ─── */
  xmlFormatter: {
    title: "XML Formatter",
    category: "Data & Format",
    inputPlaceholder: "Paste XML here…",
    inputPanel: "input.xml",
    outputPanel: "output.xml",
  },

  /* ─── SQL Prettify ─── */
  sqlPrettify: {
    title: "SQL Prettify",
    category: "Data & Format",
    inputPlaceholder: "Paste SQL here…",
    inputPanel: "input.sql",
    outputPanel: "output.sql",
  },

  /* ─── Case Converter ─── */
  caseConverter: {
    title: "Case Converter",
    category: "Text",
    inputPlaceholder: "Enter text here…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
    cases: {
      camel: "camelCase",
      pascal: "PascalCase",
      snake: "snake_case",
      kebab: "kebab-case",
      upper: "UPPER CASE",
      lower: "lower case",
      title: "Title Case",
      sentence: "Sentence case",
      constant: "CONSTANT_CASE",
    },
  },

  /* ─── Slugify ─── */
  slugify: {
    title: "Slugify",
    category: "Text",
    inputPlaceholder: "Enter text here…",
    inputPanel: "input.txt",
    outputPanel: "slug",
    options: {
      lowercase: "Lowercase",
      separator: "Separator",
    },
  },

  /* ─── Text Stats ─── */
  textStats: {
    title: "Text Stats",
    category: "Text",
    inputPlaceholder: "Enter or paste text here…",
    stats: {
      characters: "Characters",
      charactersNoSpace: "Characters (no spaces)",
      words: "Words",
      sentences: "Sentences",
      paragraphs: "Paragraphs",
      lines: "Lines",
      bytes: "Bytes (UTF-8)",
    },
  },

  /* ─── Text Diff ─── */
  textDiff: {
    title: "Text Diff",
    category: "Text",
    leftPanel: "Original",
    rightPanel: "Modified",
    leftPlaceholder: "Paste the original text here…",
    rightPlaceholder: "Paste the modified text here…",
    noDiff: "Both texts are identical",
    diffCount: "{{count}} change(s)",
    added: "Added",
    removed: "Removed",
    mode: {
      line: "Line",
      word: "Word",
      char: "Character",
    },
  },

  /* ─── Lorem Ipsum ─── */
  lorem: {
    title: "Lorem Ipsum",
    category: "Text",
    outputPanel: "lorem.txt",
    options: {
      paragraphs: "Paragraphs",
      sentences: "Sentences",
      words: "Words",
      type: "Type",
      typeParagraph: "Paragraphs",
      typeSentence: "Sentences",
      typeWord: "Words",
    },
    generateBtn: "Generate",
  },

  /* ─── String Obfuscator ─── */
  stringObfuscator: {
    title: "String Obfuscator",
    category: "Text",
    inputPlaceholder: "Enter the string to obfuscate…",
    options: {
      keepStart: "Keep first N chars",
      keepEnd: "Keep last N chars",
      mask: "Mask character",
    },
  },

  /* ─── Numeronym Generator ─── */
  numeronym: {
    title: "Numeronym Generator",
    category: "Text",
    inputPlaceholder: "Enter a word, e.g.: Internationalization",
    outputPanel: "numeronym",
  },

  /* ─── NATO Alphabet ─── */
  nato: {
    title: "NATO Alphabet",
    category: "Text",
    inputPlaceholder: "Enter text here…",
    outputPanel: "nato.txt",
    spellBtn: "Spell Out",
  },

  /* ─── ASCII Art ─── */
  asciiArt: {
    title: "ASCII Art",
    category: "Text",
    inputPlaceholder: "Enter text here…",
    outputPanel: "ascii-art.txt",
    options: {
      font: "Font",
    },
  },

  /* ─── Hash Text ─── */
  hashText: {
    title: "Hash Text",
    category: "Crypto & Hash",
    inputPlaceholder: "Enter text to hash here…",
    inputPanel: "input.txt",
    hashesPanel: "hashes",
    inputAriaLabel: "Text to hash",
    encodingAriaLabel: "Output encoding",
    algosCount: "{{count}} algorithms",
    copyAlgo: "Copy {{algo}}",
    sampleTitle: "Load sample text",
    waitingInput: "Waiting for input",
  },

  /* ─── HMAC Generator ─── */
  hmac: {
    title: "HMAC Generator",
    category: "Crypto & Hash",
    messagePlaceholder: "Enter message here…",
    keyPlaceholder: "Enter secret key here…",
    messagePanel: "message.txt",
    resultPanel: "hmac-result",
    messageLabel: "Message",
    keyLabel: "Secret Key",
    algorithmLabel: "Algorithm",
    encodingLabel: "Encoding",
  },

  /* ─── Bcrypt ─── */
  bcrypt: {
    title: "Bcrypt",
    category: "Crypto & Hash",
    mode: {
      hash: "Hash",
      verify: "Verify",
    },
    modeAriaLabel: "Bcrypt mode",
    hashPanel: "bcrypt-hash",
    verifyPanel: "bcrypt-verify",
    passwordLabel: "Password",
    passwordPlaceholder: "Password to hash…",
    costLabel: "Cost (Work Factor)",
    costHint: "Higher cost = more secure, but exponentially slower (10≈50ms, 14≈1s)",
    costRange: "({{min}}..{{max}})",
    hashOutputLabel: "Hash Output",
    hashResultPlaceholder: "Click \"Generate Hash\" to see the result here",
    verifyPasswordLabel: "Password to Verify",
    verifyPasswordPlaceholder: "Enter the plaintext password to verify…",
    verifyHashLabel: "bcrypt Hash",
    hashFormatValid: "Valid format",
    hashFormatInvalid: "Invalid format",
    status: {
      generated: "Generated",
      waiting: "Waiting for input",
      matched: "Matched",
      notMatched: "Not Matched",
      checking: "Checking",
      waitingVerify: "Waiting for verification",
    },
    error: {
      emptyPassword: "Please enter a password",
      emptyHash: "Please enter a bcrypt hash to verify",
      invalidFormat: "Invalid hash format (expected $2b$10$...)",
    },
    result: {
      matched: "Password matches the hash",
      notMatched: "Password does not match the hash",
    },
    action: {
      generating: "Computing…",
      generate: "Generate Hash",
      verifying: "Verifying…",
      verify: "Verify",
    },
    sampleHint: "Click \"Hash\" to generate a hash, then copy it to the verify field",
  },

  /* ─── JWT Parser ─── */
  jwt: {
    title: "JWT Parser",
    category: "Crypto & Hash",
    inputPlaceholder: "Paste JWT here…",
    inputPanel: "jwt-token",
    headerPanel: "header",
    payloadPanel: "payload",
    signaturePanel: "signature",
    secretLabel: "Secret key (for signature verification, optional)",
    secretPlaceholder: "Enter HMAC secret or RSA/EC public key…",
    status: {
      valid: "Signature Valid",
      invalid: "Signature Invalid",
      expired: "Expired",
      notVerified: "Not Verified",
    },
  },

  /* ─── Token Generator ─── */
  tokenGenerator: {
    title: "Token Generator",
    category: "Crypto & Hash",
    outputPanel: "token",
    options: {
      length: "Length",
      uppercase: "Uppercase letters",
      lowercase: "Lowercase letters",
      numbers: "Numbers",
      symbols: "Symbols",
    },
    generateBtn: "Regenerate",
  },

  /* ─── Basic Auth ─── */
  basicAuth: {
    title: "Basic Auth",
    category: "Crypto & Hash",
    usernameLabel: "Username",
    passwordLabel: "Password",
    usernamePlaceholder: "username",
    passwordPlaceholder: "password",
    headerLabel: "Authorization Header",
    outputPanel: "authorization-header",
  },

  /* ─── Password Strength ─── */
  passwordStrength: {
    title: "Password Strength",
    category: "Crypto & Hash",
    inputPlaceholder: "Enter password here…",
    inputLabel: "Password",
    strength: {
      veryWeak: "Very Weak",
      weak: "Weak",
      fair: "Fair",
      strong: "Strong",
      veryStrong: "Very Strong",
    },
    stats: {
      entropy: "Entropy",
      crackTime: "Crack Time",
      length: "Length",
      score: "Score",
    },
  },

  /* ─── Symmetric Encryption ─── */
  encryption: {
    title: "Symmetric Encryption",
    category: "Crypto & Hash",
    mode: {
      encrypt: "Encrypt",
      decrypt: "Decrypt",
    },
    inputPlaceholder: "Enter plaintext here…",
    cipherPlaceholder: "Paste ciphertext (Base64) here…",
    keyPlaceholder: "Enter key (any string, will be derived into an AES key)…",
    inputPanel: "plaintext",
    outputPanel: "ciphertext",
    keyLabel: "Key",
    algorithmLabel: "Algorithm",
    status: {
      encrypted: "Encrypted",
      decrypted: "Decrypted",
      error: "Operation failed",
    },
  },

  /* ─── UUID Generator ─── */
  uuid: {
    title: "UUID Generator",
    category: "Generator",
    outputPanel: "uuids",
    options: {
      version: "Version",
      count: "Count",
      uppercase: "Uppercase",
      hyphens: "Hyphens",
    },
    generateBtn: "Regenerate",
    copyAll: "Copy All",
  },

  /* ─── ULID Generator ─── */
  ulid: {
    title: "ULID Generator",
    category: "Generator",
    outputPanel: "ulids",
    options: {
      count: "Count",
      monotonic: "Monotonic",
    },
    generateBtn: "Regenerate",
  },

  /* ─── QR Code Generator ─── */
  qrCode: {
    title: "QR Code Generator",
    category: "Generator",
    inputPlaceholder: "Enter text or URL here…",
    inputLabel: "Content",
    options: {
      errorLevel: "Error Correction",
      size: "Size",
      format: "Format",
    },
    downloadBtn: "Download",
  },

  /* ─── WiFi QR ─── */
  wifiQr: {
    title: "WiFi QR",
    category: "Generator",
    ssidLabel: "Network Name (SSID)",
    passwordLabel: "Password",
    securityLabel: "Security Type",
    hiddenLabel: "Hidden Network",
    ssidPlaceholder: "WiFi network name",
    passwordPlaceholder: "WiFi password",
  },

  /* ─── SVG Placeholder ─── */
  svgPlaceholder: {
    title: "SVG Placeholder",
    category: "Generator",
    options: {
      width: "Width",
      height: "Height",
      bgColor: "Background Color",
      textColor: "Text Color",
      text: "Display Text",
      fontSize: "Font Size",
    },
    copyBtn: "Copy SVG",
    preview: "Preview",
  },

  /* ─── BIP39 Mnemonic ─── */
  bip39: {
    title: "BIP39 Mnemonic",
    category: "Generator",
    options: {
      wordCount: "Word Count",
      language: "Language",
    },
    generateBtn: "Generate New Mnemonic",
    verifyMode: "Verify Mode",
    verifyPlaceholder: "Enter mnemonic to verify…",
    status: {
      valid: "Valid mnemonic",
      invalid: "Invalid mnemonic",
    },
  },

  /* ─── MAC Address ─── */
  macAddress: {
    title: "MAC Address",
    category: "Generator",
    outputPanel: "mac-addresses",
    options: {
      count: "Count",
      separator: "Separator",
      prefix: "Prefix (OUI)",
    },
    generateBtn: "Regenerate",
  },

  /* ─── Random Port ─── */
  randomPort: {
    title: "Random Port",
    category: "Generator",
    outputPanel: "ports",
    options: {
      count: "Count",
    },
    generateBtn: "Regenerate",
    portRange: "Range: 1024 – 65535",
  },

  /* ─── Base64 String ─── */
  base64String: {
    title: "Base64 String",
    category: "Converter",
    direction: {
      encode: "Encode",
      decode: "Decode",
    },
    urlSafeLabel: "URL-safe",
    urlSafeTitle: "url-safe: use - _ instead of + /, remove padding",
    swapTitle: "Swap direction (move output to input)",
    sampleTitle: "Load sample data",
    clearTitle: "Clear input",
    status: {
      valid: "Valid",
      waitingInput: "Waiting for input",
      parseError: "Parse error",
    },
    error: {
      title: "Base64 parse failed",
      commonIssues: "Common Issues",
      issue1: "Check for non-Base64 characters (valid chars: A-Z a-z 0-9 + / = - _)",
      issue2: "Abnormal length — padding auto-correction failed, input may be truncated",
      issue3: "url-safe and standard formats can be mixed; normalized internally",
      unknown: "Unknown error",
    },
    encode: {
      inputPlaceholder: "Enter text to encode here…",
      outputPlaceholder: "(waiting for input)",
    },
    decode: {
      inputPlaceholder: "Paste Base64 string here (standard / url-safe / missing padding supported)…",
      outputPlaceholder: "(waiting for input)",
    },
    statsLine: "{{bytes}} B · {{lines}} lines",
  },

  /* ─── URL Encode ─── */
  urlEncode: {
    title: "URL Encode",
    category: "Converter",
    direction: {
      encode: "Encode",
      decode: "Decode",
    },
    inputPlaceholder: "Enter text here…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
  },

  /* ─── HTML Entities ─── */
  htmlEntities: {
    title: "HTML Entities",
    category: "Converter",
    direction: {
      encode: "Encode",
      decode: "Decode",
    },
    inputPlaceholder: "Enter text here…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
  },

  /* ─── Text ↔ Binary ─── */
  textBinary: {
    title: "Text ↔ Binary",
    category: "Converter",
    direction: {
      encode: "Text → Binary",
      decode: "Binary → Text",
    },
    inputPlaceholder: "Enter text here…",
    binaryPlaceholder: "Enter binary string (0s and 1s, space-separated)…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
    separator: "Separator",
  },

  /* ─── Text ↔ Unicode ─── */
  textUnicode: {
    title: "Text ↔ Unicode",
    category: "Converter",
    direction: {
      encode: "Text → Unicode",
      decode: "Unicode → Text",
    },
    inputPlaceholder: "Enter text here…",
    unicodePlaceholder: "Enter Unicode escape sequences (e.g. \\u4e2d\\u6587)…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
  },

  /* ─── Integer Base ─── */
  integerBase: {
    title: "Integer Base",
    category: "Converter",
    inputPlaceholder: "Enter an integer here…",
    labels: {
      decimal: "Decimal",
      binary: "Binary",
      octal: "Octal",
      hex: "Hexadecimal",
    },
    prefix: {
      binary: "0b",
      octal: "0o",
      hex: "0x",
    },
  },

  /* ─── Roman Numerals ─── */
  roman: {
    title: "Roman Numerals",
    category: "Converter",
    direction: {
      toRoman: "Integer → Roman",
      fromRoman: "Roman → Integer",
    },
    inputPlaceholder: "Enter value here…",
    inputPanel: "input",
    outputPanel: "output",
  },

  /* ─── Temperature Converter ─── */
  temperature: {
    title: "Temperature Converter",
    category: "Converter",
    labels: {
      celsius: "Celsius (°C)",
      fahrenheit: "Fahrenheit (°F)",
      kelvin: "Kelvin (K)",
      rankine: "Rankine (°R)",
    },
    inputPlaceholder: "Enter value",
  },

  /* ─── Color Converter ─── */
  colorConverter: {
    title: "Color Converter",
    category: "Converter",
    labels: {
      hex: "HEX",
      rgb: "RGB",
      hsl: "HSL",
      hsv: "HSV",
      cmyk: "CMYK",
    },
    inputPlaceholder: "Enter color value…",
    preview: "Color Preview",
    copyHex: "Copy HEX",
  },

  /* ─── Date & Time ─── */
  dateTime: {
    title: "Date & Time",
    category: "Converter",
    inputPlaceholder: "Enter timestamp, ISO 8601, RFC2822 or any date string…",
    nowBtn: "Now",
    labels: {
      unixSec: "Unix Timestamp (seconds)",
      unixMs: "Unix Timestamp (milliseconds)",
      iso: "ISO 8601",
      utc: "UTC",
      local: "Local Time",
      rfc2822: "RFC 2822",
      relative: "Relative Time",
    },
    status: {
      valid: "Valid",
      invalid: "Invalid date",
      empty: "Waiting for input",
    },
  },

  /* ─── List Converter ─── */
  listConverter: {
    title: "List Converter",
    category: "Converter",
    inputPlaceholder: "One item per line…",
    inputPanel: "input.txt",
    outputPanel: "output.txt",
    options: {
      unique: "Deduplicate",
      sort: "Sort",
      reverse: "Reverse",
      trim: "Trim whitespace",
      filter: "Remove empty lines",
      join: "Join output",
      joinWith: "Join separator",
    },
  },

  /* ─── URL Parser ─── */
  urlParser: {
    title: "URL Parser",
    category: "Web Tools",
    inputPlaceholder: "Paste a URL here…",
    inputPanel: "URL",
    outputPanel: "Parsed Result",
    labels: {
      protocol: "Protocol",
      host: "Host",
      port: "Port",
      pathname: "Path",
      search: "Query String",
      hash: "Hash",
      origin: "Origin",
      params: "Query Parameters",
    },
  },

  /* ─── User-Agent Parser ─── */
  userAgent: {
    title: "User-Agent Parser",
    category: "Web Tools",
    inputPlaceholder: "Paste User-Agent string here…",
    currentBtn: "Use Current Browser UA",
    labels: {
      browser: "Browser",
      os: "Operating System",
      device: "Device",
      engine: "Engine",
      version: "Version",
    },
  },

  /* ─── HTTP Status Codes ─── */
  httpStatus: {
    title: "HTTP Status Codes",
    category: "Web Tools",
    searchPlaceholder: "Search by code or description…",
    categories: {
      "1xx": "1xx Informational",
      "2xx": "2xx Success",
      "3xx": "3xx Redirection",
      "4xx": "4xx Client Error",
      "5xx": "5xx Server Error",
    },
  },

  /* ─── MIME Types ─── */
  mimeTypes: {
    title: "MIME Types",
    category: "Web Tools",
    searchPlaceholder: "Search by extension or MIME type…",
    extLabel: "Extension",
    mimeLabel: "MIME Type",
  },

  /* ─── Meta Tags ─── */
  metaTags: {
    title: "Meta Tags",
    category: "Web Tools",
    preview: "Preview",
    code: "Code",
    labels: {
      title: "Title",
      description: "Description",
      image: "Image URL",
      url: "Page URL",
      siteName: "Site Name",
      twitterCard: "Twitter Card Type",
    },
    placeholders: {
      title: "Page title",
      description: "Page description…",
      image: "https://example.com/image.jpg",
      url: "https://example.com",
      siteName: "My Site",
    },
  },

  /* ─── Safelink Decoder ─── */
  safelink: {
    title: "Safelink Decoder",
    category: "Web Tools",
    inputPlaceholder: "Paste Outlook Safelink URL here…",
    inputPanel: "safelink-url",
    outputPanel: "original-url",
  },

  /* ─── IPv4 Subnet Calculator ─── */
  ipv4Subnet: {
    title: "IPv4 Subnet Calculator",
    category: "Network IT",
    inputPlaceholder: "CIDR (e.g. 192.168.1.0/24) or IP + mask",
    labels: {
      network: "Network Address",
      broadcast: "Broadcast Address",
      mask: "Subnet Mask",
      wildcardMask: "Wildcard Mask",
      firstHost: "First Usable Host",
      lastHost: "Last Usable Host",
      hosts: "Usable Hosts",
      prefix: "Prefix Length",
      class: "IP Class",
    },
  },

  /* ─── IPv4 Base Converter ─── */
  ipv4Converter: {
    title: "IPv4 Base Converter",
    category: "Network IT",
    labels: {
      dotted: "Dotted Decimal",
      decimal: "Decimal",
      hex: "Hexadecimal",
      binary: "Binary",
    },
    inputPlaceholder: "Enter an IP address here…",
  },

  /* ─── IPv4 Range Expander ─── */
  ipv4Range: {
    title: "IPv4 Range Expander",
    category: "Network IT",
    startLabel: "Start IP",
    endLabel: "End IP",
    startPlaceholder: "192.168.1.1",
    endPlaceholder: "192.168.1.254",
    outputPanel: "ip-list",
    totalCount: "{{count}} IPs total",
    tooMany: "Too many IPs, showing first {{max}}",
  },

  /* ─── Chmod Calculator ─── */
  chmod: {
    title: "Chmod Calculator",
    category: "Network IT",
    labels: {
      owner: "Owner",
      group: "Group",
      others: "Others",
      read: "Read (r)",
      write: "Write (w)",
      execute: "Execute (x)",
      octal: "Octal",
      symbolic: "Symbolic",
    },
  },

  /* ─── Math Evaluator ─── */
  mathEval: {
    title: "Math Evaluator",
    category: "Math",
    inputPlaceholder: "Enter a math expression, e.g. sin(π/2) + 1…",
    resultPanel: "result",
    error: {
      invalid: "Invalid expression",
    },
  },

  /* ─── Percentage Calculator ─── */
  percentage: {
    title: "Percentage Calculator",
    category: "Math",
    modes: {
      whatPercent: "What percent is X of Y?",
      percentOf: "What is X% of Y?",
      percentChange: "Percent change from X to Y",
    },
    labels: {
      x: "X",
      y: "Y",
      result: "Result",
    },
    inputPlaceholder: "Enter value",
  },

  /* ─── ETA Calculator ─── */
  eta: {
    title: "ETA Calculator",
    category: "Math",
    labels: {
      total: "Total",
      done: "Done",
      rate: "Rate",
      rateUnit: "units/sec",
      elapsed: "Elapsed Time",
      remaining: "Remaining Time",
      eta: "Estimated Finish Time",
      percent: "Completion %",
    },
    inputPlaceholder: "Enter value",
  },

  /* ─── Stopwatch ─── */
  chronometer: {
    title: "Stopwatch",
    category: "Time & Measure",
    startBtn: "Start",
    stopBtn: "Pause",
    resetBtn: "Reset",
    lapBtn: "Lap",
    lapsTitle: "Lap Records",
    lapNumber: "Lap {{n}}",
    lapTime: "Lap Time",
    totalTime: "Total Time",
  },

  /* ─── Crontab Parser ─── */
  crontab: {
    title: "Crontab Parser",
    category: "Time & Measure",
    inputPlaceholder: "Enter a Cron expression, e.g. 0 9 * * 1-5",
    inputLabel: "Cron Expression",
    descriptionLabel: "Description",
    nextRuns: "Next Scheduled Runs",
    fields: {
      minute: "Minute",
      hour: "Hour",
      dayOfMonth: "Day (Month)",
      month: "Month",
      dayOfWeek: "Day (Week)",
    },
    presets: "Presets",
  },

  /* ─── IBAN Validator ─── */
  iban: {
    title: "IBAN Validator",
    category: "Validator",
    inputPlaceholder: "Enter IBAN, e.g. GB82 WEST 1234 5698 7654 32",
    inputLabel: "IBAN",
    labels: {
      country: "Country",
      bank: "Bank Code",
      branch: "Branch Code",
      account: "Account Number",
      valid: "Validation Result",
    },
    status: {
      valid: "Valid",
      invalid: "Invalid",
    },
  },

  /* ─── Email Normalizer ─── */
  emailNormalize: {
    title: "Email Normalizer",
    category: "Validator",
    inputPlaceholder: "Enter email address here…",
    inputPanel: "email",
    outputPanel: "normalized",
    options: {
      removeSubaddress: "Remove + subaddress tags",
      removeDots: "Remove dots (Gmail rule)",
      toLowerCase: "Convert to lowercase",
    },
  },

  /* ─── Phone Number Parser ─── */
  phone: {
    title: "Phone Number Parser",
    category: "Validator",
    inputPlaceholder: "Enter phone number, e.g. +1 415 555 2671",
    countryLabel: "Default Country",
    labels: {
      international: "International Format",
      national: "National Format",
      e164: "E.164 Format",
      country: "Country",
      type: "Number Type",
      valid: "Is Valid",
    },
    status: {
      valid: "Valid",
      invalid: "Invalid",
    },
  },

  /* ─── Regex Tester ─── */
  regexTester: {
    title: "Regex Tester",
    category: "Validator",
    patternPlaceholder: "Enter regular expression here…",
    textPlaceholder: "Enter text to test here…",
    patternLabel: "Regular Expression",
    flagsLabel: "Flags",
    textLabel: "Test Text",
    resultsLabel: "Match Results",
    groups: "Capture Groups",
    noMatch: "No match",
    matchCount: "{{count}} match(es)",
    matchesPanel: "matches",
    flags: {
      g: "g (global)",
      i: "i (case-insensitive)",
      m: "m (multiline)",
      s: "s (dot matches newline)",
    },
  },

  /* ─── Markdown ─── */
  markdown: {
    title: "Markdown",
    category: "Developer",
    inputPlaceholder: "Enter Markdown here…",
    editorPanel: "markdown",
    previewPanel: "Preview",
    mode: {
      split: "Split",
      editor: "Editor",
      preview: "Preview",
    },
  },

  /* ─── Git Cheatsheet ─── */
  gitMemo: {
    title: "Git Cheatsheet",
    category: "Developer",
    searchPlaceholder: "Search commands…",
    copyCommand: "Copy command",
    categories: {
      all: "All",
      init: "Init",
      staging: "Staging",
      commit: "Commit",
      branch: "Branch",
      remote: "Remote",
      stash: "Stash",
      log: "Log",
      undo: "Undo",
    },
  },

  /* ─── Process Explorer ─── */
  processExplorer: {
    title: "Process Explorer",
    category: "System & Process",
    searchPlaceholder: "Filter by name or PID…",
    columns: {
      pid: "PID",
      name: "Name",
      cpu: "CPU %",
      memory: "Memory",
      status: "Status",
      user: "User",
    },
    refreshInterval: "Refresh Interval",
    killProcess: "Kill Process",
    confirmKill: "Are you sure you want to kill {{name}} (PID: {{pid}})?",
    confirmKillTitle: "Kill Process",
  },

  /* ─── Port Viewer ─── */
  portViewer: {
    title: "Port Viewer",
    category: "System & Process",
    searchPlaceholder: "Filter by port or process name…",
    columns: {
      port: "Port",
      protocol: "Protocol",
      state: "State",
      pid: "PID",
      process: "Process",
      address: "Address",
    },
    states: {
      listen: "LISTEN",
      established: "ESTABLISHED",
      closeWait: "CLOSE_WAIT",
      timeWait: "TIME_WAIT",
    },
    refreshInterval: "Refresh Interval",
    killProcess: "Kill Process",
    confirmKill: "Are you sure you want to kill the process on {{proc}} (PID: {{pid}})?",
    confirmKillTitle: "Kill Process",
  },
} as const;

export default en;
export type EnTranslation = typeof en;
