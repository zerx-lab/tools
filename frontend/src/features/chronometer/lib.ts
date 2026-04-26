/**
 * chronometer/lib.ts — 高精度秒表 + 圈速计算
 *
 * 设计要点:
 * - 与时钟解耦: 库函数只处理"checkpoint 时间戳数组 → 圈速列表",
 *   不直接依赖 performance.now() / Date.now(), 方便测试
 * - checkpoints 约定:
 *     [0] 是 start 时间戳 (毫秒, 单位是任意时钟基准, 通常用 performance.now())
 *     [1..n] 是依次 lap 的时间戳
 * - LapEntry:
 *     lap     — 圈编号 (1-based)
 *     cumMs   — 该圈结束时距 start 的累计耗时 (lapTime - startTime)
 *     lapMs   — 与上一个 checkpoint 的差 (即本圈的独立耗时)
 * - formatTime 输出 "HH:MM:SS.mmm" 或 "HH:MM:SS"
 *   小时位至少 2 位, 超过 99h 时正常进位 (例如 "100:00:00")
 */
/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface LapEntry {
	/** 圈编号 (1-based) */
	lap: number;
	/** 本圈结束时距 start 的累计耗时 (毫秒) */
	cumMs: number;
	/** 本圈独立耗时 = 本 checkpoint - 上一 checkpoint (毫秒) */
	lapMs: number;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把 checkpoint 时间戳序列转换为圈速列表
 *
 * 行为:
 * - checkpoints.length < 2 → 返回空数组 (没有完成任何一圈)
 * - checkpoints[0] 是 start, 不计为一圈
 * - 后续每个 checkpoint 视为一圈的"结束时间戳"
 * - 不要求 checkpoint 单调递增 (防御性), 但若出现倒退, lapMs/cumMs 可能为负,
 *   交由调用方决定是否过滤; 这里不抛错
 *
 * @example
 *   computeLaps([1000, 1500, 2300, 2800])
 *   // → [
 *   //   { lap: 1, cumMs: 500,  lapMs: 500 },
 *   //   { lap: 2, cumMs: 1300, lapMs: 800 },
 *   //   { lap: 3, cumMs: 1800, lapMs: 500 },
 *   // ]
 */
export const computeLaps = (checkpoints: number[]): LapEntry[] => {
	if (!Array.isArray(checkpoints)) {
		throw new TypeError("computeLaps 输入必须是数组");
	}
	if (checkpoints.length < 2) {
		return [];
	}
	for (let i = 0; i < checkpoints.length; i++) {
		const v = checkpoints[i];
		if (typeof v !== "number" || !Number.isFinite(v)) {
			throw new TypeError(
				`checkpoints[${i}] 必须是有限数字, 收到 ${String(v)}`,
			);
		}
	}
	const start = checkpoints[0];
	const out: LapEntry[] = [];
	for (let i = 1; i < checkpoints.length; i++) {
		const ts = checkpoints[i];
		const prev = checkpoints[i - 1];
		out.push({
			lap: i,
			cumMs: ts - start,
			lapMs: ts - prev,
		});
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   时间格式化
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把毫秒数格式化为 "HH:MM:SS" 或 "HH:MM:SS.mmm"
 *
 * - 小时位至少 2 位, 超过 99h 时不裁剪 (例如 "100:00:00")
 * - 分钟 / 秒固定 2 位
 * - 毫秒固定 3 位 (仅 withMs=true 时输出)
 * - 负数: 在前面加 "-", 其余按绝对值格式化 (用于 ETA 倒推等场景)
 * - NaN: 返回 "--:--:--" 或 "--:--:--.---"
 *
 * @example
 *   formatTime(0)               // "00:00:00"
 *   formatTime(0, true)         // "00:00:00.000"
 *   formatTime(83456, true)     // "00:01:23.456"
 *   formatTime(83456)           // "00:01:23"
 *   formatTime(3661000)         // "01:01:01"
 *   formatTime(NaN, true)       // "--:--:--.---"
 */
export const formatTime = (ms: number, withMs: boolean = true): string => {
	if (typeof ms !== "number" || Number.isNaN(ms)) {
		return withMs ? "--:--:--.---" : "--:--:--";
	}
	if (!Number.isFinite(ms)) {
		return withMs ? "∞" : "∞";
	}
	const negative = ms < 0;
	const abs = Math.abs(ms);
	// 整毫秒部分用 floor 保证向 0 截断 (与时钟显示直觉一致)
	const totalMs = Math.floor(abs);
	const hours = Math.floor(totalMs / 3_600_000);
	const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
	const seconds = Math.floor((totalMs % 60_000) / 1000);
	const millis = totalMs % 1000;

	const hh = hours.toString().padStart(2, "0");
	const mm = minutes.toString().padStart(2, "0");
	const ss = seconds.toString().padStart(2, "0");

	const head = `${hh}:${mm}:${ss}`;
	const body = withMs ? `${head}.${millis.toString().padStart(3, "0")}` : head;
	return negative ? `-${body}` : body;
};
