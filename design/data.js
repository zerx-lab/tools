// Shared mock data for ztools prototypes

window.TOOL_CATEGORIES = [
  {
    id: "data", label: "Data & Format", tools: [
      { id: "json",   name: "JSON Formatter",     desc: "Format · Validate · Minify · Path", icon: "Json",    pinned: true, hot: true },
      { id: "yaml",   name: "YAML ⇄ JSON",         desc: "Bidirectional conversion",          icon: "Yaml" },
      { id: "sql",    name: "SQL Beautifier",      desc: "Parse, format, explain",            icon: "Sql" },
      { id: "diff",   name: "Text Diff",           desc: "Side-by-side unified diff",         icon: "Diff" },
      { id: "regex",  name: "Regex Tester",        desc: "Live match · capture groups",       icon: "Regex" },
    ],
  },
  {
    id: "encode", label: "Encode & Hash", tools: [
      { id: "base64", name: "Base64 / URL",        desc: "Encode, decode, detect",            icon: "Base64" },
      { id: "hash",   name: "Hash Generator",      desc: "MD5 · SHA-1 · SHA-256 · SHA-512",   icon: "Hash" },
      { id: "jwt",    name: "JWT Inspector",       desc: "Decode, verify signature",          icon: "Jwt" },
      { id: "uuid",   name: "UUID Generator",      desc: "v1 · v4 · v7 · ULID",               icon: "Uuid" },
      { id: "time",   name: "Timestamp",           desc: "Unix ⇄ ISO 8601 · timezones",       icon: "Time" },
    ],
  },
  {
    id: "system", label: "System & Process", tools: [
      { id: "proc",   name: "Process Explorer",    desc: "CPU · memory · kill tree",          icon: "Process", pinned: true, hot: true, live: true },
      { id: "ports",  name: "Port Viewer",         desc: "Listening · ESTABLISHED · PID",     icon: "Port",    pinned: true, live: true },
      { id: "net",    name: "Network Monitor",     desc: "Interfaces · throughput · ping",    icon: "Net" },
      { id: "disk",   name: "Disk Usage",          desc: "Per-drive breakdown",               icon: "Disk" },
      { id: "ping",   name: "Ping · Traceroute",   desc: "ICMP · hop trace",                  icon: "Ping" },
    ],
  },
  {
    id: "devops", label: "DevOps", tools: [
      { id: "docker", name: "Docker Converter",    desc: "run → compose → k8s manifest",      icon: "Docker",  pinned: true, hot: true },
      { id: "term",   name: "Quick Terminal",      desc: "Scratch shell, no history",         icon: "Terminal" },
      { id: "qr",     name: "QR Generator",        desc: "WiFi · URL · vCard",                icon: "Qr" },
      { id: "color",  name: "Color Picker",        desc: "HEX · RGB · OKLCH · contrast",      icon: "Color" },
    ],
  },
];

window.FLAT_TOOLS = window.TOOL_CATEGORIES.flatMap(c => c.tools.map(t => ({ ...t, cat: c.id, catLabel: c.label })));

window.SAMPLE_JSON_INPUT = `{"name":"ztools","version":"0.3.1","authors":[{"name":"li","role":"core"},{"name":"chen","role":"ui"}],"features":{"theme":["light","dark"],"tools":24,"gpui":true},"settings":{"startup":"/home","telemetry":false,"hotkeys":{"launcher":"Ctrl+K","settings":"Ctrl+,"}}}`;

window.SAMPLE_JSON_OUTPUT = `{
  "name": "ztools",
  "version": "0.3.1",
  "authors": [
    { "name": "li", "role": "core" },
    { "name": "chen", "role": "ui" }
  ],
  "features": {
    "theme": ["light", "dark"],
    "tools": 24,
    "gpui": true
  },
  "settings": {
    "startup": "/home",
    "telemetry": false,
    "hotkeys": {
      "launcher": "Ctrl+K",
      "settings": "Ctrl+,"
    }
  }
}`;

window.JSON_TREE = [
  { k: "name",     v: '"ztools"',     t: "string", depth: 0 },
  { k: "version",  v: '"0.3.1"',      t: "string", depth: 0 },
  { k: "authors",  v: "Array(2)",     t: "array",  depth: 0, open: true },
  { k: "0",        v: "{…}",          t: "object", depth: 1, open: true },
  { k: "name",     v: '"li"',         t: "string", depth: 2 },
  { k: "role",     v: '"core"',       t: "string", depth: 2 },
  { k: "1",        v: "{…}",          t: "object", depth: 1 },
  { k: "features", v: "Object(3)",    t: "object", depth: 0, open: true },
  { k: "theme",    v: "Array(2)",     t: "array",  depth: 1 },
  { k: "tools",    v: "24",           t: "number", depth: 1 },
  { k: "gpui",     v: "true",         t: "bool",   depth: 1 },
  { k: "settings", v: "Object(3)",    t: "object", depth: 0 },
];

// Processes — PID, name, user, cpu, mem, status, cmd
window.PROCESSES = [
  { pid:  412, name: "System",             user: "SYSTEM",   cpu:  0.8, mem:  240, status: "running", kind: "system", cmd: "ntoskrnl.exe" },
  { pid: 1280, name: "explorer.exe",       user: "li",       cpu:  1.2, mem:  186, status: "running", kind: "gui",    cmd: "C:\\Windows\\explorer.exe" },
  { pid: 2408, name: "Zed.exe",            user: "li",       cpu: 12.4, mem:  612, status: "running", kind: "gui",    cmd: "C:\\Program Files\\Zed\\Zed.exe" },
  { pid: 2410, name: "zed-gpui-render",    user: "li",       cpu:  8.1, mem:  188, status: "running", kind: "child",  cmd: "--render-subprocess", parent: 2408 },
  { pid: 3012, name: "chrome.exe",         user: "li",       cpu:  4.7, mem: 1240, status: "running", kind: "gui",    cmd: "--profile-directory=Default" },
  { pid: 3014, name: "chrome.exe",         user: "li",       cpu:  2.1, mem:  412, status: "running", kind: "child",  cmd: "--type=renderer", parent: 3012 },
  { pid: 3016, name: "chrome.exe",         user: "li",       cpu:  0.9, mem:  210, status: "running", kind: "child",  cmd: "--type=gpu-process", parent: 3012 },
  { pid: 4522, name: "docker-desktop",     user: "li",       cpu:  3.2, mem:  520, status: "running", kind: "service",cmd: "DockerDesktop.exe" },
  { pid: 4530, name: "com.docker.backend", user: "SYSTEM",   cpu:  6.5, mem:  340, status: "running", kind: "service",cmd: "backend --wsl2" },
  { pid: 5110, name: "node.exe",           user: "li",       cpu: 18.9, mem:  520, status: "running", kind: "proc",   cmd: "node server.js --port 3000" },
  { pid: 5112, name: "npm.exe",            user: "li",       cpu:  0.2, mem:   88, status: "sleeping", kind: "proc",  cmd: "npm run dev", parent: 5110 },
  { pid: 5640, name: "postgres.exe",       user: "postgres", cpu:  1.4, mem:  340, status: "running", kind: "service",cmd: "postgres -D C:\\data\\pg" },
  { pid: 5644, name: "postgres.exe",       user: "postgres", cpu:  0.1, mem:   62, status: "sleeping", kind: "child",  cmd: "checkpointer", parent: 5640 },
  { pid: 6001, name: "redis-server.exe",   user: "li",       cpu:  0.4, mem:   42, status: "running", kind: "service",cmd: "--port 6379" },
  { pid: 7220, name: "python.exe",         user: "li",       cpu: 22.1, mem:  940, status: "running", kind: "proc",   cmd: "python train.py --epochs 30" },
  { pid: 7224, name: "python.exe",         user: "li",       cpu:  0.5, mem:  120, status: "running", kind: "child",  cmd: "dataloader worker", parent: 7220 },
  { pid: 8412, name: "wsl.exe",            user: "li",       cpu:  0.1, mem:   14, status: "sleeping", kind: "service", cmd: "wsl.exe" },
  { pid: 9010, name: "OneDrive.exe",       user: "li",       cpu:  0.3, mem:  160, status: "running", kind: "service",cmd: "OneDrive.exe /background" },
  { pid: 9340, name: "Slack.exe",          user: "li",       cpu:  1.8, mem:  480, status: "running", kind: "gui",    cmd: "Slack.exe" },
];

// Ports — listening & established
window.PORTS = [
  { proto: "TCP", local: "0.0.0.0:80",       remote: "—",                 state: "LISTENING",   pid: 4522, proc: "docker-desktop",  note: "HTTP" },
  { proto: "TCP", local: "0.0.0.0:443",      remote: "—",                 state: "LISTENING",   pid: 4522, proc: "docker-desktop",  note: "HTTPS" },
  { proto: "TCP", local: "127.0.0.1:3000",   remote: "—",                 state: "LISTENING",   pid: 5110, proc: "node.exe",        note: "dev server" },
  { proto: "TCP", local: "127.0.0.1:5173",   remote: "—",                 state: "LISTENING",   pid: 5110, proc: "node.exe",        note: "vite hmr" },
  { proto: "TCP", local: "0.0.0.0:5432",     remote: "—",                 state: "LISTENING",   pid: 5640, proc: "postgres.exe",    note: "postgres" },
  { proto: "TCP", local: "127.0.0.1:6379",   remote: "—",                 state: "LISTENING",   pid: 6001, proc: "redis-server",    note: "redis" },
  { proto: "TCP", local: "0.0.0.0:7860",     remote: "—",                 state: "LISTENING",   pid: 7220, proc: "python.exe",      note: "gradio" },
  { proto: "TCP", local: "192.168.1.24:50412",remote: "140.82.113.26:443", state: "ESTABLISHED", pid: 3012, proc: "chrome.exe",      note: "github.com" },
  { proto: "TCP", local: "192.168.1.24:50418",remote: "151.101.1.69:443",  state: "ESTABLISHED", pid: 3012, proc: "chrome.exe",      note: "cdn" },
  { proto: "TCP", local: "192.168.1.24:50420",remote: "13.107.42.12:443",  state: "ESTABLISHED", pid: 9340, proc: "Slack.exe",       note: "slack.com" },
  { proto: "TCP", local: "127.0.0.1:50501",  remote: "127.0.0.1:3000",    state: "ESTABLISHED", pid: 2408, proc: "Zed.exe",         note: "local→dev" },
  { proto: "UDP", local: "0.0.0.0:5353",     remote: "*:*",               state: "—",           pid: 1280, proc: "explorer.exe",    note: "mDNS" },
  { proto: "UDP", local: "0.0.0.0:137",      remote: "*:*",               state: "—",           pid:  412, proc: "System",          note: "NetBIOS" },
  { proto: "TCP", local: "0.0.0.0:22",       remote: "—",                 state: "LISTENING",   pid: 8412, proc: "wsl.exe",         note: "sshd" },
];

window.DOCKER_RUN_INPUT = `docker run -d \\
  --name postgres-dev \\
  -p 5432:5432 \\
  -e POSTGRES_USER=ztools \\
  -e POSTGRES_PASSWORD=secret \\
  -e POSTGRES_DB=ztools_dev \\
  -v pgdata:/var/lib/postgresql/data \\
  -v ./init.sql:/docker-entrypoint-initdb.d/init.sql:ro \\
  --restart unless-stopped \\
  --network ztools-net \\
  postgres:16-alpine`;

window.DOCKER_COMPOSE_OUTPUT = `services:
  postgres-dev:
    image: postgres:16-alpine
    container_name: postgres-dev
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: ztools
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: ztools_dev
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    restart: unless-stopped
    networks:
      - ztools-net

volumes:
  pgdata:

networks:
  ztools-net:
    external: true`;

// For sparklines — 24 points each
window.MINI_SERIES = {
  cpu:    [12, 18, 22, 19, 28, 34, 41, 38, 32, 28, 24, 30, 38, 44, 52, 48, 41, 36, 33, 30, 36, 42, 38, 34],
  mem:    [48, 49, 49, 50, 51, 51, 52, 52, 53, 53, 54, 54, 55, 55, 56, 56, 57, 57, 58, 58, 59, 59, 60, 60],
  net:    [ 4,  8, 12, 18, 16, 14, 22, 28, 34, 31, 28, 24, 20, 18, 26, 32, 38, 42, 38, 34, 30, 28, 26, 24],
  disk:   [ 2,  3,  2,  1,  4,  6,  5,  4,  3,  2,  3,  4,  5,  4,  3,  2,  2,  3,  4,  3,  2,  1,  2,  3],
};

window.RECENT_TOOLS = ["proc", "json", "docker", "ports", "hash"];

window.COMMAND_PALETTE_ITEMS = [
  { kind: "tool", id: "json",   label: "JSON Formatter",   sub: "Data · used 14 min ago", shortcut: ["J"] },
  { kind: "tool", id: "docker", label: "Docker Converter", sub: "DevOps · used 1 h ago",  shortcut: ["D"] },
  { kind: "tool", id: "proc",   label: "Process Explorer", sub: "System · live",          shortcut: ["P"] },
  { kind: "tool", id: "ports",  label: "Port Viewer",      sub: "System · live",          shortcut: ["O"] },
  { kind: "action", id: "theme",   label: "Toggle theme",      sub: "Switch light / dark",    shortcut: ["Ctrl", "T"] },
  { kind: "action", id: "layout",  label: "Switch layout",     sub: "Grid / Three-pane / Tabs", shortcut: ["Ctrl","L"] },
  { kind: "action", id: "settings",label: "Open settings",     sub: "Preferences",            shortcut: ["Ctrl", ","] },
  { kind: "action", id: "killall", label: "Kill all dev ports",sub: "3000, 5173, 8080",       shortcut: [] },
];
