/**
 * eta/lib.ts — 进度 + 速率 → 剩余时间估算
 *
 * 设计要点:
 * - 输入: processed (已处理) / total (总量) / elapsedSec (已用秒数)
 * - 输出:
 *     ratePerSec — 平均速率 (processed / elapsedSec)
 *     remainingSec — 估算剩余秒数 ((total - processed) / rate)
 *     etaDate — 预计完成时刻
 *     percent — 已完成百分比 (0-100)
 * - formatDuration: "1d 2h 3m 4s", 省略 0 段, < 1s 显示 "Xms"
 * - 边界处理:
 *     elapsedSec ≤ 0 时无法估算速率, remainingSec = Infinity
 *     processed ≥ total 时 remainingSec = 0, etaDate = 现在
 *     processed = 0 但 elapsedSec > 0 时 rate = 0 → remainingSec = Infinity
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface EtaInput {
	/** 已处理数量 */
	processed: number;
	/** 总量 */
	total: number;
	/** 已用秒数 */
	elapsedSec: number;
}

export interface EtaResult {
	/** 估算剩余秒数 (总量 - 已处理) / 速率; 速率 0 时为 Infinity */
	remainingSec: number;
	/** 预计完成时刻 (Date) */
	etaDate: Date;
	/** 平均速率 (单位/秒) */
	ratePerSec: number;
	/** 已完成百分比 (0-100, 不裁剪) */
	percent: number;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 根据进度 + 速率推算 ETA
 *
 * @example
 *   calculateEta({ processed: 50, total: 100, elapsedSec: 10 })
 *   // → { ratePerSec: 5, remainingSec: 10, percent: 50, etaDate: ... }
 */
export const calculateEta = (input: EtaInput): EtaResult => {
	assertNum(input.processed, "processed");
	assertNum(input.total, "total");
	assertNum(input.elapsedSec, "elapsedSec");
	if (input.processed < 0) {
		throw new RangeError("processed 不能为负");
	}
	if (input.total < 0) {
		throw new RangeError("total 不能为负");
	}
	if (input.elapsedSec < 0) {
		throw new RangeError("elapsedSec 不能为负");
	}

	const { processed, total, elapsedSec } = input;
	const remainingItems = Math.max(0, total - processed);

	const ratePerSec = elapsedSec > 0 ? processed / elapsedSec : 0;

	let remainingSec: number;
	if (remainingItems === 0) {
		remainingSec = 0;
	} else if (ratePerSec <= 0) {
		// 速率 0 / elapsedSec 0, 无法估算
		remainingSec = Infinity;
	} else {
		remainingSec = remainingItems / ratePerSec;
	}

	const now = Date.now();
	const etaMs =
		Number.isFinite(remainingSec) && remainingSec >= 0
			? now + remainingSec * 1000
			: // 不可估算时 etaDate 用 now (UI 据 remainingSec=Infinity 自行显示 "—")
			  now;

	const percent = total === 0 ? 0 : (processed / total) * 100;

	return {
		remainingSec,
		etaDate: new Date(etaMs),
		ratePerSec,
		percent,
	};
};

/* ═══════════════════════════════════════════════════════════════
   时长格式化
   ═══════════════════════════════════════════════════════════════ */

/**
 * 友好显示秒数 — "1d 2h 3m 4s"
 *
 * - 省略 0 段 (例如 65s → "1m 5s", 不显示 "0d 0h 1m 5s")
 * - < 1s 时显示毫秒 ("450ms")
 * - 0 → "0s"
 * - Infinity → "∞"
 * - NaN → "—"
 *
 * @example
 *   formatDuration(0)        // "0s"
 *   formatDuration(0.45)     // "450ms"
 *   formatDuration(65)       // "1m 5s"
 *   formatDuration(3600)     // "1h"
 *   formatDuration(90061)    // "1d 1h 1m 1s"
 *   formatDuration(Infinity) // "∞"
 */
export const formatDuration = (sec: number): string => {
	if (typeof sec !== "number" || Number.isNaN(sec)) return "—";
	if (sec === Infinity || sec === -Infinity) return "∞";
	if (sec < 0) {
		return `-${formatDuration(-sec)}`;
	}
	if (sec === 0) return "0s";
	if (sec < 1) {
		// < 1s 显示毫秒
		const ms = Math.round(sec * 1000);
		if (ms === 0) return "0s";
		return `${ms}ms`;
	}
	// 取整到秒, 不再保留小数 (避免 3.7s → "3s 700ms" 这种过细的混合)
	let total = Math.floor(sec);
	const days = Math.floor(total / 86400);
	total -= days * 86400;
	const hours = Math.floor(total / 3600);
	total -= hours * 3600;
	const minutes = Math.floor(total / 60);
	total -= minutes * 60;
	const seconds = total;

	const parts: string[] = [];
	if (days > 0) parts.push(`${days}d`);
	if (hours > 0) parts.push(`${hours}h`);
	if (minutes > 0) parts.push(`${minutes}m`);
	if (seconds > 0) parts.push(`${seconds}s`);
	if (parts.length === 0) return "0s";
	return parts.join(" ");
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

const assertNum = (n: number, name: string): void => {
	if (typeof n !== "number") {
		throw new TypeError(`${name} 必须是数字, 收到 ${typeof n}`);
	}
	if (!Number.isFinite(n)) {
		throw new RangeError(`${name} 必须是有限数字, 收到 ${n}`);
	}
};
