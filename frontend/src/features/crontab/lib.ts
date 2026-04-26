/**
 * crontab/lib.ts — Cron 表达式解析 + 下次触发时间预测
 *
 * 设计要点:
 * - 标准 5 字段 cron: minute hour dayOfMonth month dayOfWeek
 * - 字段语法: 星号 / 步进 (星号斜杠 n) / a-b / a,b,c / 1-10 步进 2
 * - 命名别名: @hourly @daily @weekly @monthly @yearly @annually @reboot
 *     - @reboot 不可预测下次时间 → nextTriggerTimes 抛错
 * - dayOfWeek: 0 (日) - 6 (六), 兼容 7 = 0 (周日)
 * - month: 1 (一月) - 12 (十二月)
 * - dayOfMonth: 1 - 31 (按月份实际天数过滤)
 * - dayOfMonth 与 dayOfWeek 同时存在限制 (非 *) 时, 任一匹配即可触发 (Vixie cron 行为)
 * - 中文 describeCron 给出人类可读描述
 * - nextTriggerTimes: 从 from (默认现在) 起按分钟递增, 最多扫描 366 天 (跨闰年覆盖)
 *
 * 内部表达:
 * - 每个字段解析为"允许值的 Set<number>"
 * - 匹配时只需 set.has(currentValue)
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface CronParts {
	minute: string;
	hour: string;
	dayOfMonth: string;
	month: string;
	dayOfWeek: string;
}

/** 解析后内部使用的字段集合 */
interface ParsedCron {
	minute: Set<number>;
	hour: Set<number>;
	dayOfMonth: Set<number>;
	month: Set<number>;
	dayOfWeek: Set<number>;
	/** dayOfMonth 字段是否为 "*" (用于 Vixie 行为判断) */
	domAny: boolean;
	/** dayOfWeek 字段是否为 "*" */
	dowAny: boolean;
	/** 原始字段 (供 describeCron 使用) */
	parts: CronParts;
}

/* ═══════════════════════════════════════════════════════════════
   命名别名
   ═══════════════════════════════════════════════════════════════ */

/**
 * @ 别名映射表
 *
 * @reboot 不可预测下次时间 — 在 nextTriggerTimes 中特判抛错
 */
const ALIASES: Readonly<Record<string, string>> = {
	"@hourly": "0 * * * *",
	"@daily": "0 0 * * *",
	"@midnight": "0 0 * * *",
	"@weekly": "0 0 * * 0",
	"@monthly": "0 0 1 * *",
	"@yearly": "0 0 1 1 *",
	"@annually": "0 0 1 1 *",
};

const REBOOT = "@reboot";

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 cron 表达式为 5 段字符串 (规范化空白)
 *
 * - 自动展开 @ 别名
 * - @reboot 也会被原样保留 (5 段统一为 "@reboot" 占位字符串)
 *
 * 失败抛错.
 */
export const parseCron = (expr: string): CronParts => {
	if (typeof expr !== "string") {
		throw new TypeError("parseCron 输入必须是字符串");
	}
	const trimmed = expr.trim();
	if (trimmed.length === 0) {
		throw new Error("cron 表达式不能为空");
	}
	if (trimmed === REBOOT) {
		// @reboot 不能用 5 段表示, 但仍允许返回占位结构 (调用方据此提示)
		return {
			minute: "@reboot",
			hour: "@reboot",
			dayOfMonth: "@reboot",
			month: "@reboot",
			dayOfWeek: "@reboot",
		};
	}
	const expanded = ALIASES[trimmed.toLowerCase()] ?? trimmed;
	const segs = expanded.split(/\s+/);
	if (segs.length !== 5) {
		throw new Error(
			`cron 必须是 5 个字段 (minute hour dayOfMonth month dayOfWeek), 收到 ${segs.length} 段: "${expr}"`,
		);
	}
	const parts: CronParts = {
		minute: segs[0],
		hour: segs[1],
		dayOfMonth: segs[2],
		month: segs[3],
		dayOfWeek: segs[4],
	};
	// 立刻校验每段语法 (失败抛错), 避免使用方拿到一个语法非法的结构
	parseField(parts.minute, 0, 59, "minute");
	parseField(parts.hour, 0, 23, "hour");
	parseField(parts.dayOfMonth, 1, 31, "dayOfMonth");
	parseField(parts.month, 1, 12, "month");
	parseField(parts.dayOfWeek, 0, 7, "dayOfWeek");
	return parts;
};

/**
 * 生成中文人类可读描述
 *
 * @example
 *   describeCron("@daily")          // "每天 0 时 0 分"
 *   describeCron("0 9 * * 1-5")     // "每周 周一至周五 9 时 0 分"
 *   describeCron("[星]/5 * * * *")  // "每 5 分钟 每小时"
 */
export const describeCron = (expr: string): string => {
	const trimmed = expr.trim();
	if (trimmed === REBOOT) {
		return "系统启动时触发 (无法预测下次时间)";
	}
	const parts = parseCron(expr);
	// 五段全部为 * 视作"每分钟", 不再附加"每小时"等冗余信息
	if (
		parts.minute === "*" &&
		parts.hour === "*" &&
		parts.dayOfMonth === "*" &&
		parts.month === "*" &&
		parts.dayOfWeek === "*"
	) {
		return "每分钟";
	}
	const minuteDesc = describeMinuteField(parts.minute);
	const hourDesc = describeHourField(parts.hour);
	const domDesc = describeDomField(parts.dayOfMonth);
	const monthDesc = describeMonthField(parts.month);
	const dowDesc = describeDowField(parts.dayOfWeek);
	// 拼接: [月份] [日期 / 周] [时] [分]
	const segs: string[] = [];
	if (monthDesc) segs.push(monthDesc);
	if (domDesc && dowDesc) {
		segs.push(`${domDesc} 或 ${dowDesc}`);
	} else if (domDesc) {
		segs.push(domDesc);
	} else if (dowDesc) {
		segs.push(dowDesc);
	}
	if (hourDesc) segs.push(hourDesc);
	if (minuteDesc) segs.push(minuteDesc);
	if (segs.length === 0) {
		// 五段都是 *, 即 "* * * * *"
		return "每分钟";
	}
	return segs.join(" ");
};

/**
 * 计算未来 count 次触发时刻
 *
 * 算法: 从 from + 1 分钟开始按分钟递增, 最多扫 366 * 24 * 60 分钟 (覆盖闰年).
 * 命中所有字段时 push, 凑够 count 个返回.
 *
 * @reboot 抛错 ("无法预测下次触发时间").
 */
export const nextTriggerTimes = (
	expr: string,
	count: number,
	from?: Date,
): Date[] => {
	if (typeof count !== "number" || !Number.isInteger(count) || count <= 0) {
		throw new RangeError("count 必须是 ≥ 1 的整数");
	}
	const trimmed = expr.trim();
	if (trimmed === REBOOT) {
		throw new Error("@reboot 无法预测下次触发时间");
	}
	const parsed = compile(expr);
	const start = from ? new Date(from.getTime()) : new Date();
	// 推进到下一分钟开头 (秒/毫秒清零)
	start.setSeconds(0, 0);
	start.setMinutes(start.getMinutes() + 1);

	const out: Date[] = [];
	const MAX_STEPS = 366 * 24 * 60; // 一年内必能匹配 (除非用户写了不可能的组合)
	let cursor = new Date(start.getTime());
	let steps = 0;
	while (out.length < count && steps < MAX_STEPS) {
		if (matches(cursor, parsed)) {
			out.push(new Date(cursor.getTime()));
		}
		cursor.setMinutes(cursor.getMinutes() + 1);
		steps++;
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   编译 — 解析后内部表达
   ═══════════════════════════════════════════════════════════════ */

const compile = (expr: string): ParsedCron => {
	const parts = parseCron(expr);
	const minute = parseField(parts.minute, 0, 59, "minute");
	const hour = parseField(parts.hour, 0, 23, "hour");
	const dayOfMonth = parseField(parts.dayOfMonth, 1, 31, "dayOfMonth");
	const month = parseField(parts.month, 1, 12, "month");
	let dayOfWeek = parseField(parts.dayOfWeek, 0, 7, "dayOfWeek");
	// 7 等价 0 (周日)
	if (dayOfWeek.has(7)) {
		dayOfWeek = new Set(dayOfWeek);
		dayOfWeek.delete(7);
		dayOfWeek.add(0);
	}
	return {
		minute,
		hour,
		dayOfMonth,
		month,
		dayOfWeek,
		domAny: parts.dayOfMonth === "*",
		dowAny: parts.dayOfWeek === "*",
		parts,
	};
};

/**
 * 解析单个字段为允许值集合
 *
 * 支持语法 (可用逗号组合多个):
 *   *           — 全范围
 *   N           — 单值
 *   A-B         — 区间 (含两端)
 *   *\/n        — 全范围 + 步进 n
 *   A-B/n       — 区间 + 步进 n
 *   A/n         — 从 A 到 max, 步进 n
 */
const parseField = (
	field: string,
	min: number,
	max: number,
	name: string,
): Set<number> => {
	const out = new Set<number>();
	const items = field.split(",");
	for (const item of items) {
		const trimmed = item.trim();
		if (trimmed.length === 0) {
			throw new Error(`字段 "${name}" 含空段: "${field}"`);
		}
		expandItem(trimmed, min, max, name, out);
	}
	return out;
};

const expandItem = (
	item: string,
	min: number,
	max: number,
	name: string,
	out: Set<number>,
): void => {
	let step = 1;
	let body = item;
	const slashIdx = item.indexOf("/");
	if (slashIdx >= 0) {
		body = item.slice(0, slashIdx);
		const stepStr = item.slice(slashIdx + 1);
		const sNum = Number(stepStr);
		if (
			!/^\d+$/.test(stepStr) ||
			!Number.isInteger(sNum) ||
			sNum <= 0
		) {
			throw new Error(`字段 "${name}" 步进非法: "${item}"`);
		}
		step = sNum;
	}
	let lo: number;
	let hi: number;
	if (body === "*") {
		lo = min;
		hi = max;
	} else if (body.includes("-")) {
		const dashIdx = body.indexOf("-");
		const a = body.slice(0, dashIdx);
		const b = body.slice(dashIdx + 1);
		const an = Number(a);
		const bn = Number(b);
		if (
			!/^\d+$/.test(a) ||
			!/^\d+$/.test(b) ||
			!Number.isInteger(an) ||
			!Number.isInteger(bn)
		) {
			throw new Error(`字段 "${name}" 区间非法: "${item}"`);
		}
		lo = an;
		hi = bn;
	} else {
		const n = Number(body);
		if (!/^\d+$/.test(body) || !Number.isInteger(n)) {
			throw new Error(`字段 "${name}" 数字非法: "${item}"`);
		}
		// 单值带步进 (例如 "5/10") 视为从 5 到 max, 步进 10
		lo = n;
		hi = slashIdx >= 0 ? max : n;
	}
	if (lo < min || hi > max || lo > hi) {
		throw new Error(
			`字段 "${name}" 越界或区间反向: "${item}", 允许范围 ${min}-${max}`,
		);
	}
	for (let v = lo; v <= hi; v += step) {
		out.add(v);
	}
};

/* ═══════════════════════════════════════════════════════════════
   匹配 — 给定 Date 是否命中
   ═══════════════════════════════════════════════════════════════ */

/**
 * 判断给定时刻是否命中 cron 表达式
 *
 * Vixie cron 行为: dayOfMonth 与 dayOfWeek 都非 * 时, 任一命中即可触发 (OR);
 * 任一为 * 时, 仅按另一个判定 (AND-like).
 */
const matches = (d: Date, p: ParsedCron): boolean => {
	if (!p.minute.has(d.getMinutes())) return false;
	if (!p.hour.has(d.getHours())) return false;
	if (!p.month.has(d.getMonth() + 1)) return false;
	const dom = d.getDate();
	const dow = d.getDay();
	const domHit = p.dayOfMonth.has(dom);
	const dowHit = p.dayOfWeek.has(dow);
	if (p.domAny && p.dowAny) return true;
	if (p.domAny) return dowHit;
	if (p.dowAny) return domHit;
	// 都受限 → 任一命中
	return domHit || dowHit;
};

/* ═══════════════════════════════════════════════════════════════
   中文描述 — 各字段
   ═══════════════════════════════════════════════════════════════ */

const describeMinuteField = (f: string): string => {
	if (f === "*") return "";
	const m = /^\*\/(\d+)$/.exec(f);
	if (m) return `每 ${m[1]} 分钟`;
	if (/^\d+$/.test(f)) return `${Number(f)} 分`;
	return `分钟 ${f}`;
};

const describeHourField = (f: string): string => {
	if (f === "*") return "每小时";
	const m = /^\*\/(\d+)$/.exec(f);
	if (m) return `每 ${m[1]} 小时`;
	if (/^\d+$/.test(f)) return `${Number(f)} 时`;
	if (/^\d+-\d+$/.test(f)) {
		const [a, b] = f.split("-");
		return `${a} 时至 ${b} 时`;
	}
	return `小时 ${f}`;
};

const describeDomField = (f: string): string => {
	if (f === "*") return "";
	if (/^\d+$/.test(f)) return `每月 ${Number(f)} 日`;
	const m = /^\*\/(\d+)$/.exec(f);
	if (m) return `每 ${m[1]} 日`;
	return `日 ${f}`;
};

const describeMonthField = (f: string): string => {
	if (f === "*") return "";
	const NAMES = [
		"一月",
		"二月",
		"三月",
		"四月",
		"五月",
		"六月",
		"七月",
		"八月",
		"九月",
		"十月",
		"十一月",
		"十二月",
	];
	if (/^\d+$/.test(f)) {
		const n = Number(f);
		if (n >= 1 && n <= 12) return NAMES[n - 1];
		return `月 ${f}`;
	}
	if (/^\d+-\d+$/.test(f)) {
		const [a, b] = f.split("-").map(Number);
		if (a >= 1 && a <= 12 && b >= 1 && b <= 12) {
			return `${NAMES[a - 1]}至${NAMES[b - 1]}`;
		}
	}
	return `月 ${f}`;
};

const describeDowField = (f: string): string => {
	if (f === "*") return "";
	const NAMES = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
	const norm = (n: number): string => {
		const idx = n === 7 ? 0 : n;
		return NAMES[idx] ?? `周?${n}`;
	};
	if (/^\d+$/.test(f)) {
		return `每${norm(Number(f))}`;
	}
	if (/^\d+-\d+$/.test(f)) {
		const [a, b] = f.split("-").map(Number);
		return `每周 ${norm(a)}至${norm(b)}`;
	}
	if (/^[\d,]+$/.test(f)) {
		const parts = f
			.split(",")
			.map((s) => norm(Number(s)))
			.join("、");
		return `每${parts}`;
	}
	return `周 ${f}`;
};
