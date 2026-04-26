/**
 * email-normalize/lib.ts — 邮箱归一化
 *
 * 设计要点:
 * - 归一化操作 (按规则配置开关):
 *     1. lowercase   — 整体转小写 (邮箱本质大小写不敏感)
 *     2. gmailDots   — 仅对 @gmail.com 生效, 去除本地部分的所有 "."
 *     3. gmailPlus   — 仅对 @gmail.com 生效, 去除 "+tag" 后缀
 *     4. cutPlus     — 全域名生效, 去除 "+tag" 后缀 (与 gmailPlus 同义但不限域名)
 * - Gmail 把 "f.o.o+anything@gmail.com" 视为 "foo@gmail.com" 是其官方策略
 * - 默认所有开关全部启用 (最大化归一化)
 * - isValidEmail 用一个保守的正则: 本地部分 + @ + 域名部分, 域名至少含 1 个点
 */
/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface NormalizeOpts {
	/** 是否整体转小写 (默认 true) */
	lowercase?: boolean;
	/** 是否对 @gmail.com 去除本地部分的点 (默认 true) */
	gmailDots?: boolean;
	/** 是否对 @gmail.com 去除 "+tag" 后缀 (默认 true) */
	gmailPlus?: boolean;
	/** 是否对全部域名去除 "+tag" 后缀 (默认 true) */
	cutPlus?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 归一化邮箱地址
 *
 * - 输入非合法邮箱时按"原样 trim + 应用 lowercase"返回, 不抛错
 *   (调用方可以另行用 isValidEmail 校验)
 * - 各开关默认全部启用
 *
 * @example
 *   normalizeEmail("Foo.Bar+work@Gmail.com")
 *   // → "foobar@gmail.com"
 *
 *   normalizeEmail("Foo.Bar+work@Example.com")
 *   // → "foo.bar@example.com" (非 gmail, 不去点; cutPlus 默认 true 仍去 +tag)
 *
 *   normalizeEmail("Foo.Bar+work@Example.com", { cutPlus: false })
 *   // → "foo.bar+work@example.com"
 */
export const normalizeEmail = (
	email: string,
	opts?: NormalizeOpts,
): string => {
	if (typeof email !== "string") {
		throw new TypeError("normalizeEmail 输入必须是字符串");
	}
	const o: Required<NormalizeOpts> = {
		lowercase: opts?.lowercase ?? true,
		gmailDots: opts?.gmailDots ?? true,
		gmailPlus: opts?.gmailPlus ?? true,
		cutPlus: opts?.cutPlus ?? true,
	};

	let s = email.trim();
	if (s.length === 0) return "";

	// lowercase 在拆分前应用, 让后续的 gmail 判断能用小写比较
	if (o.lowercase) s = s.toLowerCase();

	// 必须含且仅含 1 个 @ 才能拆分; 否则直接返回 (上面已 lowercase / trim)
	const atIdx = s.lastIndexOf("@");
	if (atIdx < 0 || atIdx === 0 || atIdx === s.length - 1) {
		return s;
	}
	let local = s.slice(0, atIdx);
	const domain = s.slice(atIdx + 1);

	// 判断是否 gmail (官方域名 gmail.com / googlemail.com 都按 gmail 处理)
	const lowerDomain = domain.toLowerCase();
	const isGmail =
		lowerDomain === "gmail.com" || lowerDomain === "googlemail.com";

	// 1) 去 +tag
	if (o.cutPlus || (o.gmailPlus && isGmail)) {
		const plusIdx = local.indexOf("+");
		if (plusIdx >= 0) {
			local = local.slice(0, plusIdx);
		}
	}

	// 2) gmail 去点
	if (o.gmailDots && isGmail) {
		local = local.replace(/\./g, "");
	}

	if (local.length === 0) {
		// 极端情况下 (例如 "+tag@gmail.com" 去掉 +tag 后本地部分为空), 仍输出原域名
		return `@${domain}`;
	}

	return `${local}@${domain}`;
};

/* ═══════════════════════════════════════════════════════════════
   合法性校验
   ═══════════════════════════════════════════════════════════════ */

/**
 * 简易邮箱合法性校验 (保守正则, 不追求 RFC 5321 全合规)
 *
 * 通过条件:
 * - 含且仅含 1 个 @
 * - 本地部分 1-64 字符, 仅允许 [A-Za-z0-9._%+\-]
 * - 域名部分含至少 1 个点, 每段 1-63 字符, 顶级域至少 2 字符
 *
 * @example
 *   isValidEmail("a@b.com")           // true
 *   isValidEmail("a+b.c@gmail.com")   // true
 *   isValidEmail("a@b")               // false (顶级域缺失)
 *   isValidEmail("a..b@c.com")        // true (这里不严格校验连续点)
 */
export const isValidEmail = (email: string): boolean => {
	if (typeof email !== "string") return false;
	const s = email.trim();
	if (s.length === 0 || s.length > 254) return false;
	const re =
		/^[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}[A-Za-z0-9])?)+$/;
	return re.test(s);
};
