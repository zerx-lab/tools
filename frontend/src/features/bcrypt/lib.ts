/**
 * bcrypt/lib — bcrypt 密码哈希与校验
 *
 * 设计要点:
 * - 封装 bcryptjs v3 的异步 API, 提供更友好的中文错误信息与参数校验
 * - cost (rounds) 限制在 4..14 之间:
 *   - 4 是 bcrypt 算法允许的最小值, 测试用以保证速度
 *   - 14 在浏览器中已经接近 1 秒级别, 上限避免 UI 卡死
 * - isValidBcryptHash 用正则快速判断字符串是否符合 bcrypt 哈希格式,
 *   用于 UI 在用户粘贴 hash 时即时反馈
 *
 * bcrypt 哈希格式:
 *   $<algo>$<cost>$<22-char-salt><31-char-hash>
 *   algo ∈ {2a, 2b, 2y, 2x}  cost 为两位十进制数字
 *   总长度固定 60 字符
 */

import { hash as bcryptjsHash, compare as bcryptjsCompare } from "bcryptjs";

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/** 允许的最小 cost (bcrypt 规范最低 4) */
export const BCRYPT_MIN_COST = 4;

/** 允许的最大 cost (UI 性能上限, 14 在浏览器中约 1s) */
export const BCRYPT_MAX_COST = 14;

/** 默认 cost, 与 bcryptjs 默认值保持一致 */
export const BCRYPT_DEFAULT_COST = 10;

/**
 * bcrypt 哈希字符串的正则
 *
 * - 前缀 $2 后跟 a/b/y/x 之一
 * - cost 为两位数字
 * - salt + hash 为 53 个 base64 风格字符 (./A-Za-z0-9)
 *
 * 注意: bcrypt 自己的 base64 字母表与标准 base64 不同 (使用 . 替换 +),
 * 但字符集本身仍是 64 个可打印 ASCII, 这里用宽松的字符类匹配即可.
 */
const BCRYPT_HASH_RE = /^\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}$/;

/* ═══════════════════════════════════════════════════════════════
   公开 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 校验 cost 取值是否在允许范围内
 *
 * 抛错而非返回布尔, 是因为 bcryptHash 在 cost 非法时应当立即失败,
 * 而不是回退到默认值掩盖 bug.
 */
const assertCost = (cost: number): void => {
	if (!Number.isInteger(cost)) {
		throw new Error(`cost 必须是整数, 收到 ${cost}`);
	}
	if (cost < BCRYPT_MIN_COST || cost > BCRYPT_MAX_COST) {
		throw new Error(
			`cost 必须在 ${BCRYPT_MIN_COST}..${BCRYPT_MAX_COST} 之间, 收到 ${cost}`,
		);
	}
};

/**
 * 异步生成 bcrypt 哈希
 *
 * @param password 明文密码 (UTF-8, 最长 72 字节, 超出部分会被 bcrypt 截断)
 * @param cost     工作因子 (4..14)
 * @returns        bcrypt 哈希字符串 (60 字符)
 *
 * @example
 *   await bcryptHash("hunter2", 10)
 *   // → "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
 */
export const bcryptHash = async (
	password: string,
	cost: number,
): Promise<string> => {
	assertCost(cost);
	if (typeof password !== "string") {
		throw new TypeError("password 必须是字符串");
	}
	return bcryptjsHash(password, cost);
};

/**
 * 校验明文密码与 bcrypt 哈希是否匹配
 *
 * @param password 待校验的明文
 * @param hash     之前生成的 bcrypt 哈希
 * @returns        true / false. hash 格式非法时返回 false (不抛错, 便于 UI 即时反馈)
 *
 * @example
 *   await bcryptVerify("hunter2", "$2b$10$N9qo8uLOick...")  // true
 *   await bcryptVerify("wrong",   "$2b$10$N9qo8uLOick...")  // false
 */
export const bcryptVerify = async (
	password: string,
	hash: string,
): Promise<boolean> => {
	if (typeof password !== "string" || typeof hash !== "string") {
		return false;
	}
	if (!isValidBcryptHash(hash)) {
		return false;
	}
	try {
		return await bcryptjsCompare(password, hash);
	} catch {
		// bcryptjs 在哈希格式异常时可能抛错, 全部归类为"不匹配"
		return false;
	}
};

/**
 * 判断字符串是否为合法的 bcrypt 哈希格式
 *
 * 仅做形态检查, 不验证 cost 是否在 4..14 范围内 (bcrypt 规范允许 4..31).
 * 主要用于 UI: 当用户粘贴非 bcrypt 字符串时, 提前给出"格式无效"反馈.
 *
 * @example
 *   isValidBcryptHash("$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy")  // true
 *   isValidBcryptHash("hello")  // false
 */
export const isValidBcryptHash = (s: string): boolean => {
	if (typeof s !== "string") return false;
	return BCRYPT_HASH_RE.test(s);
};
