/**
 * useSystemService — 进程与网络连接实时数据 hooks
 *
 * 设计要点:
 * - 通过 Wails3 绑定调用 Go 后端的 SystemService
 * - useProcesses / useConnections 分别封装轮询逻辑, 默认间隔 2s
 * - 首次挂载立即拉取, 后续按 intervalMs 周期刷新
 * - refresh() 可手动触发一次立即刷新
 * - 提供辅助函数 inferKind / formatCreateTime / getPortNote
 *
 * CPU% 说明:
 *   Go 端首次采样无基准, 所有进程 CPU% 为 0.
 *   第二次起 (≥2s 后) 数据反映实际近期占用.
 */

import { useCallback, useEffect, useRef, useState } from "react";
// @ts-ignore — Wails3 alpha 生成 .js 绑定 (JSDoc 类型), 运行时完全正确
import { GetConnections, GetProcesses, KillProcess as _KillProcess } from "../../bindings/changeme/systemservice.js";

/* ═══════════════════════════════════════════════════════════════
   类型定义 (与 Go 端 ProcessInfo / ConnectionInfo 字段对齐)
   ═══════════════════════════════════════════════════════════════ */

export interface ProcessInfo {
	pid: number;
	name: string;
	user: string;
	/** 近期 CPU 占用百分比; 首次调用均为 0, 第二次起准确 */
	cpu: number;
	/** RSS 物理内存 MB */
	mem: number;
	/** "running" | "sleeping" | "zombie" | "stopped" */
	status: string;
	/** 完整命令行; 系统进程可能为空 */
	cmd: string;
	/** 父进程 PID; 0 或 1 视为根进程 */
	ppid: number;
	/** 线程数 */
	threads: number;
	/** 进程创建时间 Unix ms; 0 表示不可用 */
	createMs: number;
}

export interface ConnectionInfo {
	/** "TCP" | "UDP" */
	proto: string;
	/** 本地地址 "ip:port" 或 "*:port" */
	local: string;
	/** 远端地址; 无连接时为 "—" */
	remote: string;
	/** "LISTENING" | "ESTABLISHED" | "TIME_WAIT" | "—" 等 */
	state: string;
	pid: number;
	/** 进程名; 无对应进程时为空 */
	proc: string;
}

/* ═══════════════════════════════════════════════════════════════
   进程 kind 推断
   ═══════════════════════════════════════════════════════════════ */

/** 已知系统级进程名 (小写, 跨平台) */
const SYSTEM_NAMES = new Set<string>([
	// Windows
	"system",
	"system idle process",
	"registry",
	"smss.exe",
	"csrss.exe",
	"wininit.exe",
	"winlogon.exe",
	"services.exe",
	"lsass.exe",
	"svchost.exe",
	"dwm.exe",
	"ntoskrnl.exe",
	// Linux
	"init",
	"systemd",
	"kthreadd",
	"kworker",
	"kswapd0",
	"ksoftirqd",
	"migration",
	"rcu_sched",
	// macOS
	"launchd",
	"kernel_task",
	"kextd",
	"loginwindow",
	"configd",
	"notifyd",
]);

/** 服务进程名模式 */
const SERVICE_PATTERNS: RegExp[] = [
	/svchost/i,
	/daemon/i,
	/\.service$/i,
	/agent$/i,
	/helper$/i,
	/server\.exe$/i,
	/mongod/i,
	/postgres/i,
	/redis/i,
	/nginx/i,
	/apache/i,
];

/** 进程 kind 分类 */
export type ProcessKind = "system" | "gui" | "child" | "service" | "proc";

/**
 * 根据进程信息和当前 PID 集合推断 kind.
 *
 * 规则 (优先级从高到低):
 * 1. 名称在 SYSTEM_NAMES → "system"
 * 2. ppid 在 pidSet 中 (且 ppid ≠ 0/1) → "child"
 * 3. 名称匹配 SERVICE_PATTERNS → "service"
 * 4. 其余 → "proc"
 */
export function inferKind(info: ProcessInfo, pidSet: Set<number>): ProcessKind {
	const name = info.name.toLowerCase();
	if (SYSTEM_NAMES.has(name)) return "system";
	// ppid > 1 且父进程存在于当前列表 → 子进程
	if (info.ppid > 1 && pidSet.has(info.ppid)) return "child";
	if (SERVICE_PATTERNS.some((r) => r.test(name))) return "service";
	return "proc";
}

/* ═══════════════════════════════════════════════════════════════
   端口备注查表
   ═══════════════════════════════════════════════════════════════ */

/** 常见端口 → 协议/服务名 */
const KNOWN_PORT_NOTES: Record<number, string> = {
	21: "FTP",
	22: "SSH",
	23: "Telnet",
	25: "SMTP",
	53: "DNS",
	67: "DHCP",
	68: "DHCP",
	69: "TFTP",
	80: "HTTP",
	110: "POP3",
	119: "NNTP",
	123: "NTP",
	139: "NetBIOS",
	143: "IMAP",
	161: "SNMP",
	194: "IRC",
	389: "LDAP",
	443: "HTTPS",
	445: "SMB",
	465: "SMTPS",
	514: "Syslog",
	587: "SMTP",
	636: "LDAPS",
	993: "IMAPS",
	995: "POP3S",
	1080: "SOCKS",
	1194: "OpenVPN",
	1433: "MSSQL",
	1521: "Oracle",
	1883: "MQTT",
	2049: "NFS",
	2181: "ZooKeeper",
	2375: "Docker",
	2376: "Docker TLS",
	2377: "Docker Swarm",
	3000: "Dev Server",
	3306: "MySQL",
	3389: "RDP",
	4200: "Angular",
	4222: "NATS",
	5000: "Dev Server",
	5173: "Vite",
	5432: "PostgreSQL",
	5601: "Kibana",
	5672: "AMQP",
	5900: "VNC",
	5984: "CouchDB",
	6379: "Redis",
	6443: "K8s API",
	7000: "Cassandra",
	7001: "Cassandra TLS",
	8080: "HTTP Alt",
	8443: "HTTPS Alt",
	8888: "Jupyter",
	9000: "PHP-FPM",
	9042: "Cassandra",
	9092: "Kafka",
	9200: "Elasticsearch",
	9300: "Elasticsearch",
	10250: "Kubelet",
	11211: "Memcached",
	15672: "RabbitMQ UI",
	27017: "MongoDB",
};

/**
 * 从 "ip:port" 格式地址中提取端口号并查找备注.
 *
 * @param local  本地地址字符串, 如 "0.0.0.0:3306" 或 ":::22"
 * @returns 对应服务名, 未知时返回空字符串
 */
export function getPortNote(local: string): string {
	const raw = local.split(":").pop() ?? "";
	const port = parseInt(raw, 10);
	if (Number.isNaN(port)) return "";
	return KNOWN_PORT_NOTES[port] ?? "";
}

/* ═══════════════════════════════════════════════════════════════
   进程启动时间格式化
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将进程创建时间 (Unix ms) 格式化为 "HH:mm (N 分钟前)" 形式.
 *
 * @param createMs  Unix 毫秒; 0 或负数返回 "—"
 */
export function formatCreateTime(createMs: number): string {
	if (!createMs || createMs <= 0) return "—";
	const d = new Date(createMs);
	const diffMs = Date.now() - createMs;
	if (diffMs < 0) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

	const mins = Math.floor(diffMs / 60_000);
	const hours = Math.floor(mins / 60);
	const days = Math.floor(hours / 24);

	const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

	if (days > 0) return `${timeStr} (${days} 天前)`;
	if (hours > 0) return `${timeStr} (${hours} 小时前)`;
	if (mins > 0) return `${timeStr} (${mins} 分钟前)`;
	return `${timeStr} (刚刚)`;
}

/* ═══════════════════════════════════════════════════════════════
   useProcesses — 进程列表轮询 hook
   ═══════════════════════════════════════════════════════════════ */

export interface UseProcessesResult {
	processes: ProcessInfo[];
	loading: boolean;
	error: string | null;
	refresh: () => void;
}

/**
 * useProcesses — 轮询调用 Go 端 GetProcesses().
 *
 * @param intervalMs  刷新间隔毫秒, 默认 2000
 */
export function useProcesses(intervalMs = 2000): UseProcessesResult {
	const [processes, setProcesses] = useState<ProcessInfo[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const mountedRef = useRef(true);

	const refresh = useCallback(async () => {
		try {
			const data: ProcessInfo[] = await GetProcesses();
			if (!mountedRef.current) return;
			setProcesses(Array.isArray(data) ? data : []);
			setError(null);
		} catch (e) {
			if (!mountedRef.current) return;
			setError(String(e));
		} finally {
			if (mountedRef.current) setLoading(false);
		}
	}, []);

	useEffect(() => {
		mountedRef.current = true;
		refresh();
		const timer = window.setInterval(refresh, intervalMs);
		return () => {
			mountedRef.current = false;
			window.clearInterval(timer);
		};
	}, [refresh, intervalMs]);

	return { processes, loading, error, refresh };
}

/* ═══════════════════════════════════════════════════════════════
   useConnections — 网络连接轮询 hook
   ═══════════════════════════════════════════════════════════════ */

export interface UseConnectionsResult {
	connections: ConnectionInfo[];
	loading: boolean;
	error: string | null;
	refresh: () => void;
}

/**
 * useConnections — 轮询调用 Go 端 GetConnections().
 *
 * @param intervalMs  刷新间隔毫秒, 默认 2000
 */
export function useConnections(intervalMs = 2000): UseConnectionsResult {
	const [connections, setConnections] = useState<ConnectionInfo[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const mountedRef = useRef(true);

	const refresh = useCallback(async () => {
		try {
			const data: ConnectionInfo[] = await GetConnections();
			if (!mountedRef.current) return;
			setConnections(Array.isArray(data) ? data : []);
			setError(null);
		} catch (e) {
			if (!mountedRef.current) return;
			setError(String(e));
		} finally {
			if (mountedRef.current) setLoading(false);
		}
	}, []);

	useEffect(() => {
		mountedRef.current = true;
		refresh();
		const timer = window.setInterval(refresh, intervalMs);
		return () => {
			mountedRef.current = false;
			window.clearInterval(timer);
		};
	}, [refresh, intervalMs]);

	return { connections, loading, error, refresh };
}

/* ═══════════════════════════════════════════════════════════════
   KillProcess — 结束进程 (直接 re-export)
   ═══════════════════════════════════════════════════════════════ */

/**
 * 终止指定 PID 的进程.
 *
 * 等效于 Windows TerminateProcess / Unix SIGKILL.
 * 成功返回 true, 进程不存在或权限不足返回 false.
 */
export async function killProcess(pid: number): Promise<boolean> {
	try {
		return await _KillProcess(pid);
	} catch {
		return false;
	}
}
