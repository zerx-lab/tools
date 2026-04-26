/**
 * random-port/lib — 随机可用端口生成
 *
 * 设计要点:
 * - 提供常见服务端口黑名单 COMMON_PORTS, 默认避开
 * - 端口区间默认 1024..65535 (跳过特权端口段, 与开发场景一致)
 * - 支持一次生成多个不重复端口, 受区间容量约束
 * - 随机源走 globalThis.crypto.getRandomValues, 避免 Math.random
 *   在某些场景下的可预测性
 *
 * 注意: 本库只做"在区间内挑端口", 并不真正探测端口是否被占用 —
 * 那需要后端能力 (Wails Go 服务). UI 上以"建议端口"展示即可.
 */

/* ═══════════════════════════════════════════════════════════════
   常用端口黑名单
   ═══════════════════════════════════════════════════════════════ */

/**
 * 常见服务端口集合 — 默认会被跳过
 *
 * 覆盖 Web / DB / Mail / 中间件 / 远程登录等高频端口,
 * 保证生成的"随机端口"不会撞上日常开发常用值.
 */
export const COMMON_PORTS: Set<number> = new Set<number>([
	/* Web / 反向代理 */
	80, 443, 8080, 8000, 8443, 8888, 9000, 3000, 5000, 4000, 4200, 5173,
	/* 远程登录 / 文件传输 */
	21, 22, 23, 25, 69, 115, 990,
	/* DNS / DHCP / NTP */
	53, 67, 68, 123,
	/* 邮件 */
	110, 143, 465, 587, 993, 995,
	/* 数据库 */
	1433, 1521, 3306, 5432, 5984, 6379, 27017, 9042, 7000, 7001,
	/* 消息队列 / 缓存 */
	5672, 15672, 4222, 9092, 11211,
	/* 搜索 */
	5601, 9200, 9300,
	/* 远程桌面 / 网络共享 */
	139, 445, 3389, 5900, 2049,
	/* 容器 / DevOps */
	2375, 2376, 2377, 6443, 10250,
]);

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

/** 端口生成选项 */
export interface PortOpts {
	/** 生成数量, 默认 1 */
	count?: number;
	/** 区间下界 (含), 默认 1024 */
	min?: number;
	/** 区间上界 (含), 默认 65535 */
	max?: number;
	/** 是否避开 COMMON_PORTS, 默认 true */
	avoidCommon?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   默认值
   ═══════════════════════════════════════════════════════════════ */

const DEFAULT_MIN = 1024;
const DEFAULT_MAX = 65535;
const DEFAULT_COUNT = 1;
/** 拒绝采样的最大尝试次数 — 防止区间几乎被填满时死循环 */
const MAX_ATTEMPTS_PER_PICK = 200;

/* ═══════════════════════════════════════════════════════════════
   随机源
   ═══════════════════════════════════════════════════════════════ */

/**
 * 在 [min, max] 闭区间内取随机整数 (使用 crypto 随机源)
 *
 * 通过拒绝采样消除模偏 (modulo bias), 保证均匀分布.
 */
const randomIntInclusive = (min: number, max: number): number => {
	if (min > max) {
		throw new Error(`无效区间 [${min}, ${max}]`);
	}
	const range = max - min + 1;
	if (range <= 0) return min;

	// 选用合适的字节数承载 range
	const bytesNeeded = Math.ceil(Math.log2(range) / 8) || 1;
	const maxValue = 256 ** bytesNeeded;
	const limit = maxValue - (maxValue % range); // 拒绝采样阈值

	const buf = new Uint8Array(bytesNeeded);
	for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_PICK; attempt++) {
		if (
			typeof globalThis.crypto !== "undefined" &&
			typeof globalThis.crypto.getRandomValues === "function"
		) {
			globalThis.crypto.getRandomValues(buf);
		} else {
			for (let i = 0; i < buf.length; i++) {
				buf[i] = Math.floor(Math.random() * 256);
			}
		}
		let v = 0;
		for (let i = 0; i < buf.length; i++) {
			v = v * 256 + buf[i];
		}
		if (v < limit) return min + (v % range);
	}
	// 极端兜底 — 几乎不可能命中
	return min + (Math.floor(Math.random() * range) | 0);
};

/* ═══════════════════════════════════════════════════════════════
   生成
   ═══════════════════════════════════════════════════════════════ */

/**
 * 生成一组不重复的随机端口
 *
 * 行为:
 * - count 默认 1; 必须 >= 1
 * - min/max 默认 1024..65535; 必须 1..65535 且 min<=max
 * - avoidCommon 默认 true, 会从可选集中剔除 COMMON_PORTS
 * - 当区间内可用端口 < count 时抛错, 防止无限循环
 *
 * @example
 *   generatePorts()                                   // [49128]
 *   generatePorts({ count: 3, min: 8000, max: 9000 }) // [8123, 8456, 8901]
 *   generatePorts({ avoidCommon: false })             // 也可能命中 8080
 */
export const generatePorts = (opts?: PortOpts): number[] => {
	const count = opts?.count ?? DEFAULT_COUNT;
	const min = opts?.min ?? DEFAULT_MIN;
	const max = opts?.max ?? DEFAULT_MAX;
	const avoidCommon = opts?.avoidCommon ?? true;

	if (!Number.isInteger(count) || count < 1) {
		throw new Error(`count 必须为正整数, 收到 ${count}`);
	}
	if (!Number.isInteger(min) || min < 1 || min > 65535) {
		throw new Error(`min 必须在 1..65535, 收到 ${min}`);
	}
	if (!Number.isInteger(max) || max < 1 || max > 65535) {
		throw new Error(`max 必须在 1..65535, 收到 ${max}`);
	}
	if (min > max) {
		throw new Error(`min (${min}) 不能大于 max (${max})`);
	}

	// 计算可用容量, 避免无限循环
	let capacity = max - min + 1;
	if (avoidCommon) {
		for (const p of COMMON_PORTS) {
			if (p >= min && p <= max) capacity--;
		}
	}
	if (capacity < count) {
		throw new Error(
			`区间 [${min}, ${max}] 内可用端口数 (${capacity}) 少于请求数量 (${count})`,
		);
	}

	const seen = new Set<number>();
	const out: number[] = [];
	while (out.length < count) {
		const p = randomIntInclusive(min, max);
		if (avoidCommon && COMMON_PORTS.has(p)) continue;
		if (seen.has(p)) continue;
		seen.add(p);
		out.push(p);
	}
	return out;
};
