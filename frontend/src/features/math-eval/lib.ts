/**
 * math-eval/lib.ts — 数学表达式求值 (自实现 shunting-yard)
 *
 * 设计要点:
 * - 不使用 eval / new Function, 全程自己分词 + shunting-yard 转 RPN + 栈求值
 * - 支持运算符: + - * / ^ %  (^ 右结合, 其余左结合)
 * - 支持一元负号 (上下文识别: 表达式开头 / 左括号后 / 逗号后 / 运算符后)
 * - 支持函数: sin/cos/tan/asin/acos/atan/sqrt/log/ln/exp/abs/floor/ceil/round/min/max
 *     - log 默认底为 10
 *     - ln 为自然对数
 *     - min/max 支持任意元 (按括号内逗号分隔的实参列表)
 * - 支持常量: pi, e
 * - 支持小数 / 科学计数 (例如 1.5e-3)
 * - 错误信息含位置 ("at column N")
 */
/* ═══════════════════════════════════════════════════════════════
   类型
   ═══════════════════════════════════════════════════════════════ */

interface NumToken {
	type: "num";
	value: number;
	col: number;
}
interface IdentToken {
	type: "ident";
	value: string;
	col: number;
}
interface OpToken {
	type: "op";
	value: string;
	col: number;
}
interface ParenToken {
	type: "paren";
	value: "(" | ")";
	col: number;
}
interface CommaToken {
	type: "comma";
	col: number;
}
type Token = NumToken | IdentToken | OpToken | ParenToken | CommaToken;

/** RPN 输出节点 (与 Token 大体一致, 但函数实参个数随上下文确定) */
interface RpnNum {
	type: "num";
	value: number;
}
interface RpnOp {
	type: "op";
	value: string;
	col: number;
}
interface RpnUnary {
	type: "unary";
	value: "neg";
	col: number;
}
interface RpnFunc {
	type: "func";
	name: string;
	argc: number;
	col: number;
}
type RpnNode = RpnNum | RpnOp | RpnUnary | RpnFunc;

/* ═══════════════════════════════════════════════════════════════
   常量与配置
   ═══════════════════════════════════════════════════════════════ */

const CONSTANTS: Readonly<Record<string, number>> = {
	pi: Math.PI,
	e: Math.E,
};

/** 函数表 — 映射到固定 / 可变实参的求值闭包 */
const FUNCTIONS: Readonly<
	Record<
		string,
		{
			/** 期望实参数; -1 表示任意 ≥1 (用于 min / max) */
			argc: number;
			fn: (...args: number[]) => number;
		}
	>
> = {
	sin: { argc: 1, fn: (x) => Math.sin(x) },
	cos: { argc: 1, fn: (x) => Math.cos(x) },
	tan: { argc: 1, fn: (x) => Math.tan(x) },
	asin: { argc: 1, fn: (x) => Math.asin(x) },
	acos: { argc: 1, fn: (x) => Math.acos(x) },
	atan: { argc: 1, fn: (x) => Math.atan(x) },
	sqrt: { argc: 1, fn: (x) => Math.sqrt(x) },
	log: { argc: 1, fn: (x) => Math.log10(x) },
	ln: { argc: 1, fn: (x) => Math.log(x) },
	exp: { argc: 1, fn: (x) => Math.exp(x) },
	abs: { argc: 1, fn: (x) => Math.abs(x) },
	floor: { argc: 1, fn: (x) => Math.floor(x) },
	ceil: { argc: 1, fn: (x) => Math.ceil(x) },
	round: { argc: 1, fn: (x) => Math.round(x) },
	min: { argc: -1, fn: (...xs) => Math.min(...xs) },
	max: { argc: -1, fn: (...xs) => Math.max(...xs) },
};

/** 运算符元数据 — 优先级 / 结合性 */
const OPERATORS: Readonly<
	Record<
		string,
		{ prec: number; assoc: "L" | "R" }
	>
> = {
	"+": { prec: 2, assoc: "L" },
	"-": { prec: 2, assoc: "L" },
	"*": { prec: 3, assoc: "L" },
	"/": { prec: 3, assoc: "L" },
	"%": { prec: 3, assoc: "L" },
	"^": { prec: 4, assoc: "R" },
};

/** 一元负号优先级 (高于 ^ 以保证 -2^2 = -4 与常见科学计算一致;
 *  但本实现选择"高于二元运算符但低于函数调用", 即 -2^2 = -(2^2) = -4) */
const UNARY_NEG_PREC = 5;

/* ═══════════════════════════════════════════════════════════════
   主入口
   ═══════════════════════════════════════════════════════════════ */

/**
 * 求值数学表达式, 失败抛错 (含 "at column N").
 */
export const evaluateMath = (expr: string): number => {
	if (typeof expr !== "string") {
		throw new TypeError("evaluateMath 输入必须是字符串");
	}
	const trimmed = expr.trim();
	if (trimmed.length === 0) {
		throw new Error("表达式不能为空");
	}
	const tokens = tokenize(expr);
	const rpn = toRpn(tokens);
	return evalRpn(rpn);
};

/**
 * 安全求值 — 永不抛错, 返回 ok 标志
 */
export const tryEvaluate = (
	expr: string,
): { ok: boolean; value?: number; error?: string } => {
	try {
		const v = evaluateMath(expr);
		return { ok: true, value: v };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : String(err),
		};
	}
};

/* ═══════════════════════════════════════════════════════════════
   分词
   ═══════════════════════════════════════════════════════════════ */

const tokenize = (expr: string): Token[] => {
	const out: Token[] = [];
	let i = 0;
	while (i < expr.length) {
		const ch = expr[i];
		// 跳过空白
		if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
			i++;
			continue;
		}
		const col = i + 1; // 1-based 用于错误信息
		// 数字 (含小数 / 科学计数)
		if ((ch >= "0" && ch <= "9") || ch === ".") {
			let j = i;
			let hasDot = false;
			let hasExp = false;
			while (j < expr.length) {
				const c = expr[j];
				if (c >= "0" && c <= "9") {
					j++;
				} else if (c === "." && !hasDot && !hasExp) {
					hasDot = true;
					j++;
				} else if ((c === "e" || c === "E") && !hasExp) {
					hasExp = true;
					j++;
					if (j < expr.length && (expr[j] === "+" || expr[j] === "-")) {
						j++;
					}
				} else {
					break;
				}
			}
			const lit = expr.slice(i, j);
			const v = Number(lit);
			if (!Number.isFinite(v)) {
				throw new Error(`无法解析数字 "${lit}" at column ${col}`);
			}
			out.push({ type: "num", value: v, col });
			i = j;
			continue;
		}
		// 标识符 (函数名 / 常量)
		if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_") {
			let j = i;
			while (
				j < expr.length &&
				((expr[j] >= "a" && expr[j] <= "z") ||
					(expr[j] >= "A" && expr[j] <= "Z") ||
					(expr[j] >= "0" && expr[j] <= "9") ||
					expr[j] === "_")
			) {
				j++;
			}
			out.push({ type: "ident", value: expr.slice(i, j).toLowerCase(), col });
			i = j;
			continue;
		}
		// 运算符
		if (ch in OPERATORS) {
			out.push({ type: "op", value: ch, col });
			i++;
			continue;
		}
		// 括号
		if (ch === "(" || ch === ")") {
			out.push({ type: "paren", value: ch, col });
			i++;
			continue;
		}
		// 逗号
		if (ch === ",") {
			out.push({ type: "comma", col });
			i++;
			continue;
		}
		throw new Error(`非法字符 "${ch}" at column ${col}`);
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   Shunting-yard → RPN
   ═══════════════════════════════════════════════════════════════ */

/**
 * 把 token 流转为 RPN
 *
 * 关键状态:
 * - prevToken: 上一个有意义的 token, 用于判断当前 "-" 是一元还是二元
 * - argCounts: 每层函数调用的实参计数栈
 * - parenIsFunc: 每层 "(" 是否对应函数调用
 */
const toRpn = (tokens: Token[]): RpnNode[] => {
	const out: RpnNode[] = [];
	// 操作符栈节点: 运算符 / 一元负 / 函数 / 左括号
	type StackItem =
		| { kind: "op"; value: string; col: number }
		| { kind: "unary"; value: "neg"; col: number }
		| { kind: "func"; name: string; col: number }
		| { kind: "lparen"; isFunc: boolean; col: number };
	const stack: StackItem[] = [];
	/** 每层函数调用的实参计数 (顶为当前最内层) */
	const argCounts: number[] = [];

	let prev: Token | null = null;

	const isUnaryContext = (): boolean => {
		if (prev === null) return true;
		if (prev.type === "op") return true;
		if (prev.type === "comma") return true;
		if (prev.type === "paren" && prev.value === "(") return true;
		return false;
	};

	for (let idx = 0; idx < tokens.length; idx++) {
		const tk = tokens[idx];
		if (tk.type === "num") {
			out.push({ type: "num", value: tk.value });
			// 函数实参计数: 看到首个值时 +1 (从 0 → 1)
			if (argCounts.length > 0 && argCounts[argCounts.length - 1] === 0) {
				argCounts[argCounts.length - 1] = 1;
			}
		} else if (tk.type === "ident") {
			// 常量
			if (tk.value in CONSTANTS) {
				out.push({ type: "num", value: CONSTANTS[tk.value] });
				if (argCounts.length > 0 && argCounts[argCounts.length - 1] === 0) {
					argCounts[argCounts.length - 1] = 1;
				}
			} else if (tk.value in FUNCTIONS) {
				// 函数名后必须跟 "("
				const next = tokens[idx + 1];
				if (!next || next.type !== "paren" || next.value !== "(") {
					throw new Error(
						`函数 "${tk.value}" 后必须跟 "(" at column ${tk.col}`,
					);
				}
				stack.push({ kind: "func", name: tk.value, col: tk.col });
			} else {
				throw new Error(
					`未知标识符 "${tk.value}" at column ${tk.col}`,
				);
			}
		} else if (tk.type === "op") {
			if (tk.value === "-" && isUnaryContext()) {
				// 一元负号
				stack.push({ kind: "unary", value: "neg", col: tk.col });
			} else if (tk.value === "+" && isUnaryContext()) {
				// 一元正号 — 直接忽略 (不入栈, 不 emit)
				// 让 prev 保持上一状态以便后续判断
			} else {
				// 二元运算符
				const o1 = OPERATORS[tk.value];
				if (!o1) {
					throw new Error(`未知运算符 "${tk.value}" at column ${tk.col}`);
				}
				while (stack.length > 0) {
					const top = stack[stack.length - 1];
					if (top.kind === "lparen") break;
					if (top.kind === "func") {
						out.push({ type: "func", name: top.name, argc: 1, col: top.col });
						stack.pop();
						continue;
					}
					if (top.kind === "unary") {
						if (UNARY_NEG_PREC > o1.prec || (UNARY_NEG_PREC === o1.prec && o1.assoc === "L")) {
							out.push({ type: "unary", value: "neg", col: top.col });
							stack.pop();
							continue;
						}
						break;
					}
					// top.kind === "op"
					const o2 = OPERATORS[top.value];
					if (
						o2.prec > o1.prec ||
						(o2.prec === o1.prec && o1.assoc === "L")
					) {
						out.push({ type: "op", value: top.value, col: top.col });
						stack.pop();
					} else {
						break;
					}
				}
				stack.push({ kind: "op", value: tk.value, col: tk.col });
			}
			// 一元正号情况下 prev 不必更新, 但为了简化, 仍按运算符上下文继续
		} else if (tk.type === "paren") {
			if (tk.value === "(") {
				const isFunc =
					stack.length > 0 && stack[stack.length - 1].kind === "func";
				stack.push({ kind: "lparen", isFunc, col: tk.col });
				if (isFunc) {
					argCounts.push(0);
				}
			} else {
				// ")"
				let foundLp = false;
				while (stack.length > 0) {
					const top = stack[stack.length - 1];
					if (top.kind === "lparen") {
						foundLp = true;
						break;
					}
					if (top.kind === "func") {
						out.push({ type: "func", name: top.name, argc: 1, col: top.col });
						stack.pop();
					} else if (top.kind === "unary") {
						out.push({ type: "unary", value: "neg", col: top.col });
						stack.pop();
					} else {
						out.push({ type: "op", value: top.value, col: top.col });
						stack.pop();
					}
				}
				if (!foundLp) {
					throw new Error(`多余的 ")" at column ${tk.col}`);
				}
				const lp = stack.pop() as { kind: "lparen"; isFunc: boolean; col: number };
				if (lp.isFunc) {
					// 弹出对应函数, emit FUNC 节点 (实参数取自 argCounts)
					const argc = argCounts.pop() ?? 0;
					const fnTop = stack.pop();
					if (!fnTop || fnTop.kind !== "func") {
						throw new Error(`函数调用结构异常 at column ${tk.col}`);
					}
					const meta = FUNCTIONS[fnTop.name];
					if (meta.argc !== -1 && meta.argc !== argc) {
						throw new Error(
							`函数 "${fnTop.name}" 期望 ${meta.argc} 个实参, 收到 ${argc} at column ${fnTop.col}`,
						);
					}
					if (meta.argc === -1 && argc < 1) {
						throw new Error(
							`函数 "${fnTop.name}" 至少需要 1 个实参 at column ${fnTop.col}`,
						);
					}
					out.push({
						type: "func",
						name: fnTop.name,
						argc,
						col: fnTop.col,
					});
				}
				// 子表达式 / 函数调用结束 → 视为产出一个值,
				// 若外层是函数调用且 argCounts 顶为 0, 标记为已收到 1 个实参
				if (argCounts.length > 0 && argCounts[argCounts.length - 1] === 0) {
					argCounts[argCounts.length - 1] = 1;
				}
			}
		} else if (tk.type === "comma") {
			// 逗号 — 把直至上一个 "(" 之间的运算符全部 pop
			let foundLp = false;
			for (let k = stack.length - 1; k >= 0; k--) {
				const top = stack[k];
				if (top.kind === "lparen") {
					foundLp = true;
					break;
				}
			}
			if (!foundLp || argCounts.length === 0) {
				throw new Error(`非法逗号 at column ${tk.col}`);
			}
			while (stack.length > 0) {
				const top = stack[stack.length - 1];
				if (top.kind === "lparen") break;
				if (top.kind === "func") {
					out.push({ type: "func", name: top.name, argc: 1, col: top.col });
				} else if (top.kind === "unary") {
					out.push({ type: "unary", value: "neg", col: top.col });
				} else {
					out.push({ type: "op", value: top.value, col: top.col });
				}
				stack.pop();
			}
			// 逗号代表"上一个实参已结束, 进入下一个实参":
			// argCounts 顶若仍为 0 (例如逗号前是子表达式 ")") 表示已有 1 个参数,
			// 然后再 +1 表示新一个参数即将出现
			if (argCounts[argCounts.length - 1] === 0) {
				argCounts[argCounts.length - 1] = 1;
			}
			argCounts[argCounts.length - 1] += 1;
		}
		prev = tk;
	}

	// 收尾: 把栈中剩余项全部 pop 到输出
	while (stack.length > 0) {
		const top = stack.pop() as StackItem;
		if (top.kind === "lparen") {
			throw new Error(`未闭合的 "(" at column ${top.col}`);
		}
		if (top.kind === "func") {
			out.push({ type: "func", name: top.name, argc: 1, col: top.col });
		} else if (top.kind === "unary") {
			out.push({ type: "unary", value: "neg", col: top.col });
		} else {
			out.push({ type: "op", value: top.value, col: top.col });
		}
	}
	return out;
};

/* ═══════════════════════════════════════════════════════════════
   RPN 求值
   ═══════════════════════════════════════════════════════════════ */

const evalRpn = (rpn: RpnNode[]): number => {
	const st: number[] = [];
	for (const node of rpn) {
		if (node.type === "num") {
			st.push(node.value);
		} else if (node.type === "unary") {
			const a = st.pop();
			if (a === undefined) {
				throw new Error(`一元运算缺少操作数 at column ${node.col}`);
			}
			st.push(-a);
		} else if (node.type === "op") {
			const b = st.pop();
			const a = st.pop();
			if (a === undefined || b === undefined) {
				throw new Error(
					`运算符 "${node.value}" 缺少操作数 at column ${node.col}`,
				);
			}
			st.push(applyOp(node.value, a, b, node.col));
		} else {
			// func
			const meta = FUNCTIONS[node.name];
			if (st.length < node.argc) {
				throw new Error(
					`函数 "${node.name}" 缺少实参 at column ${node.col}`,
				);
			}
			const args = st.splice(st.length - node.argc, node.argc);
			const v = meta.fn(...args);
			if (Number.isNaN(v)) {
				// 不抛错, NaN 仍允许返回 (例如 sqrt(-1))
			}
			st.push(v);
		}
	}
	if (st.length !== 1) {
		throw new Error(
			`表达式不完整: 求值结束后栈剩余 ${st.length} 项 (期望 1)`,
		);
	}
	const result = st[0];
	if (!Number.isFinite(result) && !Number.isNaN(result)) {
		// Infinity / -Infinity 仍允许返回
	}
	return result;
};

const applyOp = (op: string, a: number, b: number, col: number): number => {
	switch (op) {
		case "+":
			return a + b;
		case "-":
			return a - b;
		case "*":
			return a * b;
		case "/":
			if (b === 0) {
				throw new Error(`除以 0 at column ${col}`);
			}
			return a / b;
		case "%":
			if (b === 0) {
				throw new Error(`模 0 at column ${col}`);
			}
			return a % b;
		case "^":
			return Math.pow(a, b);
		default:
			throw new Error(`未知运算符 "${op}" at column ${col}`);
	}
};
