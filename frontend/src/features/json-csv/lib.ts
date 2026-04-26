/**
 * json-csv/lib.ts — JSON 数组 ↔ CSV 转换
 *
 * 设计要点:
 * - jsonToCsv: 输入必须是数组. 自动收集所有对象 key 作为表头 (按首次出现顺序)
 * - csvToJson: 解析含引号 / 换行 / 转义的 RFC 4180 风格 CSV
 * - 字段含 delimiter / 双引号 / 换行时, 使用双引号包裹, 内部双引号变为 ""
 * - 默认 delimiter=",", header=true
 * - 不依赖任何第三方 CSV 库, 行为可预测
 */

/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

export interface CsvOpts {
	/** 字段分隔符, 默认 "," */
	delimiter?: string;
	/** 是否包含表头, 默认 true */
	header?: boolean;
}

/* ═══════════════════════════════════════════════════════════════
   内部工具
   ═══════════════════════════════════════════════════════════════ */

/** 把任意值转为 CSV 单元格字符串 */
const cellToString = (v: unknown): string => {
	if (v === null || v === undefined) return "";
	if (typeof v === "string") return v;
	if (typeof v === "number" || typeof v === "boolean" || typeof v === "bigint") {
		return String(v);
	}
	// 对象 / 数组 → JSON 字符串, 便于回读
	try {
		return JSON.stringify(v);
	} catch {
		return String(v);
	}
};

/**
 * 按 RFC 4180 转义单元格
 *
 * - 含 delimiter / " / \r / \n 时使用双引号包裹
 * - 内部双引号变为两个双引号
 */
const escapeCell = (raw: string, delimiter: string): string => {
	const needQuote =
		raw.includes(delimiter) ||
		raw.includes('"') ||
		raw.includes("\n") ||
		raw.includes("\r");
	if (!needQuote) return raw;
	return `"${raw.replace(/"/g, '""')}"`;
};

/* ═══════════════════════════════════════════════════════════════
   JSON → CSV
   ═══════════════════════════════════════════════════════════════ */

/**
 * 将对象数组转换为 CSV 字符串
 *
 * - 表头按首次出现顺序合并所有对象的 key
 * - 缺失字段输出为空
 * - 行分隔符使用 "\r\n" (RFC 4180)
 *
 * @example
 *   jsonToCsv([{ a: 1, b: "x" }, { a: 2, b: "y,z" }])
 *   // "a,b\r\n1,x\r\n2,\"y,z\""
 */
export const jsonToCsv = (json: unknown[], opts?: CsvOpts): string => {
	if (!Array.isArray(json)) {
		throw new TypeError("jsonToCsv 输入必须是数组");
	}
	const delimiter = opts?.delimiter ?? ",";
	const includeHeader = opts?.header ?? true;

	if (json.length === 0) return "";

	// 收集所有 key (按首次出现顺序)
	const keys: string[] = [];
	const seen = new Set<string>();
	for (const row of json) {
		if (row && typeof row === "object" && !Array.isArray(row)) {
			for (const k of Object.keys(row as Record<string, unknown>)) {
				if (!seen.has(k)) {
					seen.add(k);
					keys.push(k);
				}
			}
		}
	}

	// 全部为非对象时, 单列输出 (无表头, 仅值)
	if (keys.length === 0) {
		const lines: string[] = [];
		if (includeHeader) lines.push(escapeCell("value", delimiter));
		for (const v of json) {
			lines.push(escapeCell(cellToString(v), delimiter));
		}
		return lines.join("\r\n");
	}

	const lines: string[] = [];
	if (includeHeader) {
		lines.push(keys.map((k) => escapeCell(k, delimiter)).join(delimiter));
	}
	for (const row of json) {
		const obj = (row && typeof row === "object" && !Array.isArray(row)
			? (row as Record<string, unknown>)
			: {}) as Record<string, unknown>;
		const cells = keys.map((k) =>
			escapeCell(cellToString(obj[k]), delimiter),
		);
		lines.push(cells.join(delimiter));
	}
	return lines.join("\r\n");
};

/* ═══════════════════════════════════════════════════════════════
   CSV → JSON
   ═══════════════════════════════════════════════════════════════ */

/**
 * 解析 CSV 字符串为对象数组
 *
 * - 支持双引号包裹字段, 内部 "" 还原为 "
 * - 支持字段内换行
 * - header=false 时使用 col1, col2, ... 作为 key
 *
 * @example
 *   csvToJson('a,b\r\n1,2')   // [{ a: "1", b: "2" }]
 */
export const csvToJson = (
	csv: string,
	opts?: CsvOpts,
): Record<string, string>[] => {
	if (typeof csv !== "string") {
		throw new TypeError("csvToJson 输入必须是字符串");
	}
	const delimiter = opts?.delimiter ?? ",";
	const includeHeader = opts?.header ?? true;
	if (csv.length === 0) return [];

	const rows = parseCsvRows(csv, delimiter);
	if (rows.length === 0) return [];

	let header: string[];
	let dataRows: string[][];
	if (includeHeader) {
		header = rows[0];
		dataRows = rows.slice(1);
	} else {
		const colCount = rows.reduce((m, r) => Math.max(m, r.length), 0);
		header = Array.from({ length: colCount }, (_, i) => `col${i + 1}`);
		dataRows = rows;
	}

	return dataRows.map((row) => {
		const obj: Record<string, string> = {};
		for (let i = 0; i < header.length; i++) {
			obj[header[i]] = row[i] ?? "";
		}
		return obj;
	});
};

/**
 * 状态机解析 CSV → 二维字符串数组
 *
 * 支持:
 * - 双引号包裹字段, 内部 "" 还原为 "
 * - 字段内换行 (仅在引号包裹中)
 * - \r\n / \n 行分隔符
 */
const parseCsvRows = (csv: string, delimiter: string): string[][] => {
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = "";
	let i = 0;
	let inQuotes = false;
	const len = csv.length;

	while (i < len) {
		const ch = csv[i];
		if (inQuotes) {
			if (ch === '"') {
				if (i + 1 < len && csv[i + 1] === '"') {
					cell += '"';
					i += 2;
					continue;
				}
				inQuotes = false;
				i++;
				continue;
			}
			cell += ch;
			i++;
			continue;
		}
		// 非引号态
		if (ch === '"') {
			inQuotes = true;
			i++;
			continue;
		}
		if (ch === delimiter) {
			row.push(cell);
			cell = "";
			i++;
			continue;
		}
		if (ch === "\r") {
			// \r\n 视为单个换行
			if (i + 1 < len && csv[i + 1] === "\n") i++;
			row.push(cell);
			rows.push(row);
			row = [];
			cell = "";
			i++;
			continue;
		}
		if (ch === "\n") {
			row.push(cell);
			rows.push(row);
			row = [];
			cell = "";
			i++;
			continue;
		}
		cell += ch;
		i++;
	}
	// 末尾收尾: 当末字符不是换行时仍要 push 最后一行
	// 当 csv 以换行结束时, 最后会出现一个空 row, 需丢弃
	if (cell.length > 0 || row.length > 0) {
		row.push(cell);
		rows.push(row);
	}
	return rows;
};
