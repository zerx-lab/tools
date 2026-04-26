/**
 * encryption/lib — AES-GCM 文本加解密
 *
 * 设计要点:
 * - 使用 Web Crypto API (crypto.subtle), 密码学级别由浏览器/Node 原生实现
 * - 算法: AES-GCM-256, 提供机密性 + 完整性 (AEAD)
 * - 密钥派生: PBKDF2-SHA256, 100000 次迭代, 16 字节 salt
 * - IV 12 字节随机 (NIST SP 800-38D 推荐 GCM IV 长度)
 * - 输出格式: base64( salt(16) | iv(12) | ciphertext )
 *   ciphertext 已包含 GCM 的 16 字节认证标签 (尾部追加, 由 subtle 自动处理)
 *
 * 安全考量:
 * - 每次加密随机生成 salt + iv, 同明文+同密码加密两次结果不同
 * - 解密失败 (密码错 / 数据损坏 / 标签校验失败) 返回中文友好错误
 * - 100000 次 PBKDF2 迭代是 OWASP 2023 推荐的下限, 在浏览器中约 50-100ms
 *
 * 注意:
 * - jsdom 默认无 crypto.subtle, 测试中需要在 setup 文件 polyfill
 *   (使用 node:crypto 的 webcrypto)
 */
import { fromUint8Array, toUint8Array } from "js-base64";
import { textToBytes, bytesToText } from "../../lib/toolkit";

/* ═══════════════════════════════════════════════════════════════
   常量
   ═══════════════════════════════════════════════════════════════ */

/** PBKDF2 迭代次数 (OWASP 2023 推荐下限) */
const PBKDF2_ITERATIONS = 100_000;

/** PBKDF2 底层哈希 */
const PBKDF2_HASH = "SHA-256";

/** salt 长度 (字节) */
const SALT_LEN = 16;

/** GCM IV 长度 (字节, NIST SP 800-38D §5.2.1.1 推荐 12) */
const IV_LEN = 12;

/** AES 密钥长度 (位) */
const AES_KEY_BITS = 256;

/* ═══════════════════════════════════════════════════════════════
   内部: 工具
   ═══════════════════════════════════════════════════════════════ */

/**
 * 获取 Web Crypto subtle 实例
 *
 * 优先使用 globalThis.crypto.subtle, 这是浏览器与 Node 18+ webcrypto 的标准位置.
 * 测试环境下 (jsdom) 由 setup 文件提供 polyfill.
 */
const getSubtle = (): SubtleCrypto => {
	const c = globalThis.crypto;
	if (!c || !c.subtle) {
		throw new Error("当前环境不支持 Web Crypto subtle, 无法执行 AES-GCM");
	}
	return c.subtle;
};

/**
 * 生成密码学安全随机字节
 */
const randomBytes = (n: number): Uint8Array => {
	const buf = new Uint8Array(n);
	const c = globalThis.crypto;
	if (!c || typeof c.getRandomValues !== "function") {
		throw new Error("当前环境缺少 crypto.getRandomValues");
	}
	// TS 5.7+ 把 Uint8Array 窄化为 Uint8Array<ArrayBufferLike>, 而 getRandomValues
	// 签名期望 ArrayBufferView<ArrayBuffer>; 这里运行时一定是普通 ArrayBuffer 支撑,
	// 通过 cast 平滑类型错位.
	c.getRandomValues(buf as Uint8Array<ArrayBuffer>);
	return buf;
};

/**
 * 把任意 Uint8Array 视图复制到一个全新 ArrayBuffer 上
 *
 * 用于喂给 Web Crypto subtle 的接口 (importKey / encrypt / decrypt / deriveKey),
 * 它们的类型签名都要求 BufferSource (= ArrayBuffer | ArrayBufferView<ArrayBuffer>),
 * 而 textToBytes / slice 等返回的 Uint8Array<ArrayBufferLike> 在 TS 5.7+ 不满足.
 *
 * 复制一次开销极小 (典型 < 1KB), 同时也避免共享底层 buffer 的副作用.
 */
const toCryptoBuf = (bytes: Uint8Array): Uint8Array<ArrayBuffer> => {
	const out = new Uint8Array(bytes.length);
	out.set(bytes);
	return out as Uint8Array<ArrayBuffer>;
};

/**
 * 由密码 + salt 派生 AES-GCM 256 位密钥
 *
 * 流程:
 * 1. 把 password 字节作为 PBKDF2 原料 import 为 CryptoKey
 * 2. 用 deriveKey 派生出可直接用于 AES-GCM 的 CryptoKey
 *
 * 这里直接 deriveKey 而非 deriveBits, 是为了让 subtle 自己管理密钥生命周期,
 * 避免原始密钥字节出现在 JS heap.
 */
const deriveAesKey = async (
	password: string,
	salt: Uint8Array,
): Promise<CryptoKey> => {
	const subtle = getSubtle();
	const baseKey = await subtle.importKey(
		"raw",
		toCryptoBuf(textToBytes(password)),
		{ name: "PBKDF2" },
		false,
		["deriveKey"],
	);
	return subtle.deriveKey(
		{
			name: "PBKDF2",
			salt: toCryptoBuf(salt),
			iterations: PBKDF2_ITERATIONS,
			hash: PBKDF2_HASH,
		},
		baseKey,
		{ name: "AES-GCM", length: AES_KEY_BITS },
		false,
		["encrypt", "decrypt"],
	);
};

/* ═══════════════════════════════════════════════════════════════
   公开 API
   ═══════════════════════════════════════════════════════════════ */

/**
 * 加密文本
 *
 * @param plain    明文 (UTF-8 字符串)
 * @param password 用户口令 (任意 UTF-8 字符串)
 * @returns        base64 编码的密文负载 (含 salt + iv + ciphertext)
 *
 * @example
 *   const payload = await encryptText("hello", "p@ss")
 *   // → "Tg2k8...=="
 */
export const encryptText = async (
	plain: string,
	password: string,
): Promise<string> => {
	if (typeof plain !== "string" || typeof password !== "string") {
		throw new TypeError("plain 与 password 必须是字符串");
	}
	if (!password) {
		throw new Error("密码不可为空");
	}

	const subtle = getSubtle();
	const salt = randomBytes(SALT_LEN);
	const iv = randomBytes(IV_LEN);
	const key = await deriveAesKey(password, salt);

	const cipherBuf = await subtle.encrypt(
		{ name: "AES-GCM", iv: toCryptoBuf(iv) },
		key,
		toCryptoBuf(textToBytes(plain)),
	);
	const cipher = new Uint8Array(cipherBuf);

	// 拼接 salt | iv | ciphertext, 整体 base64
	const out = new Uint8Array(salt.length + iv.length + cipher.length);
	out.set(salt, 0);
	out.set(iv, salt.length);
	out.set(cipher, salt.length + iv.length);
	return fromUint8Array(out, false);
};

/**
 * 解密文本
 *
 * 解密失败 (密码错 / 数据被篡改 / 格式非法) 一律抛出统一中文错误,
 * 不暴露具体原因 (避免 Padding Oracle 风格信息泄露).
 *
 * @param payload  encryptText 的输出
 * @param password 用户口令
 * @returns        原始明文
 *
 * @throws Error "密码错误或数据已损坏"
 */
export const decryptText = async (
	payload: string,
	password: string,
): Promise<string> => {
	if (typeof payload !== "string" || typeof password !== "string") {
		throw new TypeError("payload 与 password 必须是字符串");
	}
	if (!password) {
		throw new Error("密码不可为空");
	}

	let combined: Uint8Array;
	try {
		combined = toUint8Array(payload.trim());
	} catch {
		throw new Error("密码错误或数据已损坏");
	}
	// 至少要含 salt + iv + 16 字节 GCM tag
	if (combined.length < SALT_LEN + IV_LEN + 16) {
		throw new Error("密码错误或数据已损坏");
	}

	const salt = combined.slice(0, SALT_LEN);
	const iv = combined.slice(SALT_LEN, SALT_LEN + IV_LEN);
	const cipher = combined.slice(SALT_LEN + IV_LEN);

	try {
		const subtle = getSubtle();
		const key = await deriveAesKey(password, salt);
		const plainBuf = await subtle.decrypt(
			{ name: "AES-GCM", iv: toCryptoBuf(iv) },
			key,
			toCryptoBuf(cipher),
		);
		return bytesToText(new Uint8Array(plainBuf));
	} catch {
		// AES-GCM 标签校验失败会抛 OperationError, 统一封装为中文错误
		throw new Error("密码错误或数据已损坏");
	}
};
