/**
 * phone/lib.ts — 简易电话号码解析 (自实现, 不依赖 libphonenumber)
 *
 * 设计要点:
 * - 支持 6 个国家: CN / US / JP / GB / DE / FR
 * - 输入识别策略:
 *     1. 若以 "+" 开头 → 按全球前缀匹配国家
 *     2. 若以 "00" 开头 → 视为国际前缀 ("00" + 国家码)
 *     3. 否则使用 defaultCountry (默认 "CN")
 * - 输出 PhoneInfo:
 *     raw       — 原始输入
 *     e164      — 规范化 E.164 形式 ("+86138...")
 *     country   — ISO 国家码 (CN / US / ...)
 *     areaCode  — 区号 (若适用)
 *     valid     — 是否通过本国校验
 *     formatted — 国别习惯的可读分组形式
 *
 * 各国规则简述:
 *   CN: +86, 11 位手机 1[3-9]xxxxxxxxx, 格式化 "138 1234 5678"
 *   US: +1,  10 位 NXX-NXX-XXXX (N=2-9), 格式化 "(415) 555-1234"
 *   JP: +81, 10-11 位, 格式化 "0X0-XXXX-XXXX" 风格 (本地号以 0 开头)
 *   GB: +44, 10-11 位, 简化格式化 "07911 123456" (移动) / "020 1234 5678" (伦敦)
 *   DE: +49, 10-13 位, 简化格式化 "030 12345678"
 *   FR: +33, 9 位 (国际形式) 或 10 位本地形式, 格式化 "01 23 45 67 89"
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export type CountryCode = "CN" | "US" | "JP" | "GB" | "DE" | "FR";

export interface PhoneInfo {
	/** 原始输入 (trim 后) */
	raw: string;
	/** E.164 形式 ("+86..."); 解析失败时为空 */
	e164: string;
	/** ISO 国家码; 解析失败时为空 */
	country: string;
	/** 区号 (适用国别才有) */
	areaCode?: string;
	/** 是否通过本国位数 / 字符集校验 */
	valid: boolean;
	/** 国别习惯的可读分组形式 */
	formatted: string;
}

/** 国家配置: 拨号前缀 + 主体位数范围 */
interface CountryMeta {
	/** 国家码 (用于 ISO) */
	code: CountryCode;
	/** 拨号前缀 (例如 "86") */
	dial: string;
	/** 国家码长度 (用于剥离 "+86" 后取主体) */
	dialLen: number;
	/** 主体位数允许范围 [min, max] */
	bodyLen: [number, number];
	/** 主体校验 (位数已通过后再做内容校验) */
	validateBody: (body: string) => boolean;
	/** 主体格式化 → 国别可读形式 */
	formatBody: (body: string) => string;
	/** 区号提取 (可选) */
	areaCode?: (body: string) => string | undefined;
}

/* ═══════════════════════════════════════════════════════════════
   各国配置
   ═══════════════════════════════════════════════════════════════ */

const COUNTRIES: ReadonlyArray<CountryMeta> = [
	/* ─── 中国 +86 ─── */
	{
		code: "CN",
		dial: "86",
		dialLen: 2,
		bodyLen: [11, 11],
		validateBody: (b) => /^1[3-9]\d{9}$/.test(b),
		formatBody: (b) => `${b.slice(0, 3)} ${b.slice(3, 7)} ${b.slice(7)}`,
		areaCode: () => undefined,
	},
	/* ─── 美国 / 加拿大 +1 ─── */
	{
		code: "US",
		dial: "1",
		dialLen: 1,
		bodyLen: [10, 10],
		validateBody: (b) => /^[2-9]\d{2}[2-9]\d{6}$/.test(b),
		formatBody: (b) =>
			`(${b.slice(0, 3)}) ${b.slice(3, 6)}-${b.slice(6)}`,
		areaCode: (b) => b.slice(0, 3),
	},
	/* ─── 日本 +81 ─── */
	{
		code: "JP",
		dial: "81",
		dialLen: 2,
		bodyLen: [9, 10],
		validateBody: (b) => /^\d{9,10}$/.test(b),
		formatBody: (b) => {
			// 国内形式以 "0" 开头, 国际形式去掉了首位 "0"; 这里统一加回 "0"
			const local = `0${b}`;
			// 移动 (070/080/090) 与 IP 电话 (050) 用 3-4-4
			if (/^0(?:50|60|70|80|90)/.test(local)) {
				return `${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
			}
			// 东京 03 / 大阪 06 用 2-4-4
			if (/^0(?:3|6)/.test(local)) {
				return `${local.slice(0, 2)}-${local.slice(2, 6)}-${local.slice(6)}`;
			}
			// 其它本地号默认 3-3-4
			return `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`;
		},
		areaCode: (b) => {
			const local = `0${b}`;
			if (/^0(?:3|6)/.test(local)) return local.slice(0, 2);
			return local.slice(0, 3);
		},
	},
	/* ─── 英国 +44 ─── */
	{
		code: "GB",
		dial: "44",
		dialLen: 2,
		bodyLen: [9, 10],
		validateBody: (b) => /^\d{9,10}$/.test(b),
		formatBody: (b) => {
			// 国际形式没有首位 "0", 本地形式加回 "0"
			const local = `0${b}`;
			// 移动号 07xxx (11 位本地)
			if (/^07\d{9}$/.test(local)) {
				return `${local.slice(0, 5)} ${local.slice(5)}`;
			}
			// 伦敦 020 (11 位本地)
			if (/^020\d{8}$/.test(local)) {
				return `${local.slice(0, 3)} ${local.slice(3, 7)} ${local.slice(7)}`;
			}
			// 默认 3-3-4
			if (local.length === 11) {
				return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
			}
			return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
		},
		areaCode: (b) => {
			const local = `0${b}`;
			if (/^020/.test(local)) return "020";
			if (/^07/.test(local)) return local.slice(0, 5);
			return local.slice(0, 4);
		},
	},
	/* ─── 德国 +49 ─── */
	{
		code: "DE",
		dial: "49",
		dialLen: 2,
		bodyLen: [9, 12],
		validateBody: (b) => /^\d{9,12}$/.test(b),
		formatBody: (b) => {
			const local = `0${b}`;
			// 移动 (015x / 016x / 017x) 用 4-7
			if (/^01[567]/.test(local)) {
				return `${local.slice(0, 4)} ${local.slice(4)}`;
			}
			// 大城市 (030 / 040 / 089 等) 用 3-余
			if (/^0(?:30|40|89|69|211|221|228|231)/.test(local)) {
				const m = /^0(?:211|221|228|231)/.exec(local);
				if (m) {
					return `${local.slice(0, 4)} ${local.slice(4)}`;
				}
				return `${local.slice(0, 3)} ${local.slice(3)}`;
			}
			// 其它默认 4-余
			return `${local.slice(0, 4)} ${local.slice(4)}`;
		},
		areaCode: (b) => {
			const local = `0${b}`;
			if (/^01[567]/.test(local)) return local.slice(0, 4);
			if (/^0(?:30|40|89|69)/.test(local)) return local.slice(0, 3);
			if (/^0(?:211|221|228|231)/.test(local)) return local.slice(0, 4);
			return local.slice(0, 4);
		},
	},
	/* ─── 法国 +33 ─── */
	{
		code: "FR",
		dial: "33",
		dialLen: 2,
		bodyLen: [9, 9],
		validateBody: (b) => /^[1-9]\d{8}$/.test(b),
		formatBody: (b) => {
			// 国内形式以 "0" 开头, 国际形式没有
			const local = `0${b}`;
			// 标准 2-2-2-2-2 分组
			return `${local.slice(0, 2)} ${local.slice(2, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)} ${local.slice(8)}`;
		},
		areaCode: (b) => `0${b.slice(0, 1)}`,
	},
];

const COUNTRY_BY_CODE: Readonly<Record<CountryCode, CountryMeta>> = (() => {
	const map = {} as Record<CountryCode, CountryMeta>;
	for (const c of COUNTRIES) map[c.code] = c;
	return map;
})();

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析电话号码, 返回结构化结果 (永不抛错)
 *
 * 解析步骤:
 * 1. trim, 保留原始输入
 * 2. 提取数字 + 前缀:
 *    - "+86..." → 国家从 "+86" 推断, 主体为余下数字
 *    - "0086..." → 同上 (双 0 视为国际前缀)
 *    - 其它 → 用 defaultCountry, 主体为去除首位 0 后的数字 (本地形式 → 国际形式)
 * 3. 按本国规则校验位数 + 内容
 * 4. 生成 e164 / formatted / areaCode
 *
 * @example
 *   parsePhone("+8613812345678")        // CN 11 位 valid=true
 *   parsePhone("13812345678", "CN")     // 同上
 *   parsePhone("+1 415 555 1234")       // US valid=true
 *   parsePhone("415-555-1234", "US")    // US valid=true
 */
export const parsePhone = (
	input: string,
	defaultCountry: CountryCode = "CN",
): PhoneInfo => {
	const empty: PhoneInfo = {
		raw: "",
		e164: "",
		country: "",
		areaCode: undefined,
		valid: false,
		formatted: "",
	};
	if (typeof input !== "string") return empty;
	const raw = input.trim();
	if (raw.length === 0) return empty;

	// 1) 识别前缀
	let country: CountryMeta | undefined;
	let body: string;

	if (raw.startsWith("+")) {
		const digits = raw.slice(1).replace(/\D+/g, "");
		const found = matchCountryByDial(digits);
		if (!found) {
			return { ...empty, raw, formatted: raw };
		}
		country = found.country;
		body = found.body;
	} else if (/^00\d/.test(raw.replace(/\D+/g, ""))) {
		const digits = raw.replace(/\D+/g, "").replace(/^00/, "");
		const found = matchCountryByDial(digits);
		if (!found) {
			return { ...empty, raw, formatted: raw };
		}
		country = found.country;
		body = found.body;
	} else {
		country = COUNTRY_BY_CODE[defaultCountry];
		if (!country) {
			return { ...empty, raw, formatted: raw };
		}
		const digits = raw.replace(/\D+/g, "");
		// 本地形式 (以 "0" 开头) → 剥离首位 0 转国际主体
		body = digits.startsWith("0") ? digits.slice(1) : digits;
	}

	// 2) 位数校验
	const [minLen, maxLen] = country.bodyLen;
	if (body.length < minLen || body.length > maxLen) {
		return {
			...empty,
			raw,
			country: country.code,
			e164: `+${country.dial}${body}`,
			formatted: raw,
		};
	}

	// 3) 内容校验
	const valid = country.validateBody(body);

	// 4) 生成展示字段
	const e164 = `+${country.dial}${body}`;
	const formatted = valid ? country.formatBody(body) : raw;
	const areaCode = country.areaCode ? country.areaCode(body) : undefined;

	return {
		raw,
		e164,
		country: country.code,
		areaCode,
		valid,
		formatted,
	};
};

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 在国家表中匹配最长拨号前缀
 *
 * 因为 "1" (US) 与 "86" (CN) 长度不同, 必须按 dialLen 从长到短匹配,
 * 避免 "+8612..." 被误判为 +8 (不存在的国家).
 *
 * 当前 6 个国家的 dialLen 分别为 1 (US) / 2 (其它), 所以先比 2 位再比 1 位.
 */
const matchCountryByDial = (
	digits: string,
): { country: CountryMeta; body: string } | undefined => {
	// 按 dialLen 降序排序
	const sorted = [...COUNTRIES].sort((a, b) => b.dialLen - a.dialLen);
	for (const c of sorted) {
		if (digits.startsWith(c.dial)) {
			return {
				country: c,
				body: digits.slice(c.dialLen),
			};
		}
	}
	return undefined;
};
