package main

import (
	"fmt"
	"math"
	"strings"
	"sync"

	psnet "github.com/shirou/gopsutil/v3/net"
	"github.com/shirou/gopsutil/v3/process"
)

// ProcessInfo 单个进程快照
//
// 字段说明:
//   - CPU      近期 CPU 占用百分比 (首次调用因无基准样本返回 0, 第二次起准确)
//   - Mem      RSS 物理内存占用 MB
//   - Status   已标准化: "running" | "sleeping" | "zombie" | "stopped"
//   - Cmd      进程命令行 (部分系统进程可能为空)
//   - Ppid     父进程 PID; 0 或 1 视为根进程
//   - Threads  线程数
//   - CreateMs 进程创建时间 Unix 毫秒 (0 表示不可用)
type ProcessInfo struct {
	Pid      int32   `json:"pid"`
	Name     string  `json:"name"`
	User     string  `json:"user"`
	CPU      float64 `json:"cpu"`
	Mem      float64 `json:"mem"`
	Status   string  `json:"status"`
	Cmd      string  `json:"cmd"`
	Ppid     int32   `json:"ppid"`
	Threads  int32   `json:"threads"`
	CreateMs int64   `json:"createMs"`
}

// ConnectionInfo 单个网络连接快照
//
// 字段说明:
//   - Proto  "TCP" 或 "UDP"
//   - Local  本地地址, 格式 "ip:port" 或 "*:port"
//   - Remote 远端地址; 无连接时为 "—"
//   - State  已标准化: "LISTENING" | "ESTABLISHED" | "TIME_WAIT" | "—" 等
//   - Proc   进程名 (查 PID 映射; 无对应进程时为空)
type ConnectionInfo struct {
	Proto  string `json:"proto"`
	Local  string `json:"local"`
	Remote string `json:"remote"`
	State  string `json:"state"`
	Pid    int32  `json:"pid"`
	Proc   string `json:"proc"`
}

// SystemService 系统信息服务, 通过 Wails3 暴露给前端
//
// CPU 追踪策略:
//
//	gopsutil 在 *process.Process 对象上记录上次采样的 CPU 时间点,
//	CPUPercent() 返回两次调用之间的 delta 百分比.
//	若每次 GetProcesses() 都新建对象, 则得到"自启动以来累计%"(通常偏低).
//	因此 procCache 跨调用复用对象: 首次返回 0%, 第二次起数据准确.
type SystemService struct {
	mu        sync.Mutex
	procCache map[int32]*process.Process
}

// GetProcesses 返回当前所有可见进程的快照切片.
//
// 跨平台注意:
//   - Windows: 系统进程 (PID 4, CSRSS 等) 的 Username/Cmdline 可能因权限返回错误, 已静默忽略.
//   - Linux:   读取 /proc/<pid>/* 文件, 普通用户无权访问其他用户进程的部分字段.
//   - macOS:   类似 Linux, SIP 限制部分系统进程信息.
func (s *SystemService) GetProcesses() []ProcessInfo {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.procCache == nil {
		s.procCache = make(map[int32]*process.Process)
	}

	procs, err := process.Processes()
	if err != nil {
		return []ProcessInfo{}
	}

	// ── 更新缓存: 登记新 PID ──────────────────────────────────────────
	livePids := make(map[int32]struct{}, len(procs))
	for _, p := range procs {
		livePids[p.Pid] = struct{}{}
		if _, exists := s.procCache[p.Pid]; !exists {
			s.procCache[p.Pid] = p
		}
	}

	// ── 驱逐已结束的进程 ──────────────────────────────────────────────
	for pid := range s.procCache {
		if _, alive := livePids[pid]; !alive {
			delete(s.procCache, pid)
		}
	}

	// ── 采集字段 ─────────────────────────────────────────────────────
	result := make([]ProcessInfo, 0, len(procs))
	for _, p := range procs {
		cached, ok := s.procCache[p.Pid]
		if !ok {
			cached = p
		}

		info := ProcessInfo{Pid: p.Pid}

		if name, err := cached.Name(); err == nil {
			info.Name = name
		}
		if user, err := cached.Username(); err == nil {
			// Windows 用户名格式 "DOMAIN\user" → 只保留 user 部分
			if idx := strings.LastIndexByte(user, '\\'); idx >= 0 {
				user = user[idx+1:]
			}
			info.User = user
		}
		if cpu, err := cached.CPUPercent(); err == nil {
			// 保留一位小数; 多核系统总和可超 100%, 此处不做归一
			info.CPU = math.Round(cpu*10) / 10
		}
		if mem, err := cached.MemoryInfo(); err == nil && mem != nil {
			info.Mem = math.Round(float64(mem.RSS)/1024/1024*10) / 10
		}
		if statuses, err := cached.Status(); err == nil && len(statuses) > 0 {
			info.Status = normalizeStatus(statuses[0])
		} else {
			info.Status = "running"
		}
		if cmd, err := cached.Cmdline(); err == nil {
			info.Cmd = cmd
		}
		if ppid, err := cached.Ppid(); err == nil {
			info.Ppid = ppid
		}
		if threads, err := cached.NumThreads(); err == nil {
			info.Threads = threads
		}
		if createMs, err := cached.CreateTime(); err == nil {
			info.CreateMs = createMs
		}

		result = append(result, info)
	}
	return result
}

// GetConnections 返回当前所有 TCP/UDP 网络连接快照.
//
// 跨平台注意:
//   - Windows: 无需提权即可枚举当前用户连接; SYSTEM 级连接可能不可见.
//   - Linux:   读取 /proc/net/tcp 等; IPv6 连接通过 tcp6/udp6 单独获取.
//   - macOS:   通过 netstat 或 lsof 解析, 部分字段由 gopsutil 归一化.
func (s *SystemService) GetConnections() []ConnectionInfo {
	tcpConns, _ := psnet.Connections("tcp")
	udpConns, _ := psnet.Connections("udp")

	// 构建 PID → 进程名 快速查表
	procs, _ := process.Processes()
	pidName := make(map[int32]string, len(procs))
	for _, p := range procs {
		if name, err := p.Name(); err == nil {
			pidName[p.Pid] = name
		}
	}

	result := make([]ConnectionInfo, 0, len(tcpConns)+len(udpConns))
	for _, c := range tcpConns {
		result = append(result, buildConnInfo(c, "TCP", pidName))
	}
	for _, c := range udpConns {
		result = append(result, buildConnInfo(c, "UDP", pidName))
	}
	return result
}

// KillProcess 向指定 PID 发送终止信号.
//
// 等效于 Windows 的 TerminateProcess / Unix 的 SIGKILL.
// 返回 false 表示进程不存在或权限不足.
func (s *SystemService) KillProcess(pid int32) bool {
	p, err := process.NewProcess(pid)
	if err != nil {
		return false
	}
	return p.Kill() == nil
}

/* ── 内部辅助 ──────────────────────────────────────────────────────── */

// buildConnInfo 将 gopsutil ConnectionStat 转换为 ConnectionInfo.
func buildConnInfo(c psnet.ConnectionStat, proto string, pidName map[int32]string) ConnectionInfo {
	ci := ConnectionInfo{
		Proto: proto,
		Pid:   c.Pid,
		Proc:  pidName[c.Pid],
	}

	// 本地地址
	if c.Laddr.IP != "" {
		ci.Local = fmt.Sprintf("%s:%d", c.Laddr.IP, c.Laddr.Port)
	} else {
		ci.Local = fmt.Sprintf("*:%d", c.Laddr.Port)
	}

	// 远端地址: 空 IP 或端口 0 表示无连接
	if c.Raddr.IP != "" && c.Raddr.Port != 0 {
		ci.Remote = fmt.Sprintf("%s:%d", c.Raddr.IP, c.Raddr.Port)
	} else {
		ci.Remote = "—"
	}

	ci.State = normalizeNetState(c.Status, proto)
	return ci
}

// normalizeStatus 将 gopsutil 跨平台状态字符串归一化.
//
// gopsutil v3 的 Status() 在不同平台返回格式不同:
//   - Linux/macOS: 单字母 "R" "S" "D" "Z" "T" 等
//   - Windows:     "running" "sleep" 等英文字符串
func normalizeStatus(s string) string {
	switch strings.ToLower(strings.TrimSpace(s)) {
	case "r", "run", "running":
		return "running"
	case "s", "sleep", "sleeping", "interruptiblesleep", "i", "idle":
		return "sleeping"
	case "z", "zombie":
		return "zombie"
	case "t", "stop", "stopped", "tracing stop":
		return "stopped"
	case "d", "disk sleep", "uninterruptiblesleep":
		return "sleeping" // D 状态对用户来说等同于"休眠中"
	default:
		if s == "" {
			return "running"
		}
		return strings.ToLower(s)
	}
}

// normalizeNetState 将 gopsutil 网络连接状态归一化.
//
// UDP 无状态机, Status 通常为空或 "NONE", 统一返回 "—".
// TCP 状态与 RFC 793 状态机对齐.
func normalizeNetState(status string, proto string) string {
	if proto == "UDP" {
		return "—"
	}
	switch strings.ToUpper(strings.TrimSpace(status)) {
	case "LISTEN", "LISTENING":
		return "LISTENING"
	case "ESTABLISHED":
		return "ESTABLISHED"
	case "TIME_WAIT":
		return "TIME_WAIT"
	case "CLOSE_WAIT":
		return "CLOSE_WAIT"
	case "SYN_SENT":
		return "SYN_SENT"
	case "SYN_RECV", "SYN_RECEIVED":
		return "SYN_RECV"
	case "FIN_WAIT1", "FIN_WAIT_1":
		return "FIN_WAIT1"
	case "FIN_WAIT2", "FIN_WAIT_2":
		return "FIN_WAIT2"
	case "LAST_ACK":
		return "LAST_ACK"
	case "CLOSING":
		return "CLOSING"
	case "CLOSE", "CLOSED":
		return "CLOSED"
	case "NONE", "":
		return "—"
	default:
		return strings.ToUpper(status)
	}
}
