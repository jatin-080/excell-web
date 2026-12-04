export type AngleUnit = "DEG" | "RAD";

type Token =
  | { type: "number"; value: number }
  | { type: "ident"; value: string }
  | { type: "op"; value: string }
  | { type: "lparen" }
  | { type: "rparen" };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === ".") dotCount += 1;
        numStr += expr[i];
        i += 1;
      }
      if (
        i < expr.length &&
        (expr[i] === "e" || expr[i] === "E") &&
        i + 1 < expr.length &&
        (/[0-9]/.test(expr[i + 1]) ||
          ((expr[i + 1] === "+" || expr[i + 1] === "-") &&
            i + 2 < expr.length &&
            /[0-9]/.test(expr[i + 2])))
      ) {
        numStr += expr[i];
        i += 1;
        if (expr[i] === "+" || expr[i] === "-") {
          numStr += expr[i];
          i += 1;
        }
        while (i < expr.length && /[0-9]/.test(expr[i])) {
          numStr += expr[i];
          i += 1;
        }
      }

      if (dotCount > 1 || numStr === ".") {
        throw new Error("Invalid number");
      }
      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) {
        throw new Error("Invalid number");
      }
      tokens.push({ type: "number", value: parsed });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = "";
      while (i < expr.length && /[a-zA-Z0-9]/.test(expr[i])) {
        ident += expr[i];
        i += 1;
      }
      tokens.push({ type: "ident", value: ident.toLowerCase() });
      continue;
    }

    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i += 1;
      continue;
    }

    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i += 1;
      continue;
    }

    if (ch === "π") {
      tokens.push({ type: "ident", value: "pi" });
      i += 1;
      continue;
    }

    if (ch === "×") {
      tokens.push({ type: "op", value: "*" });
      i += 1;
      continue;
    }

    if (ch === "÷") {
      tokens.push({ type: "op", value: "/" });
      i += 1;
      continue;
    }

    if (ch === "−") {
      tokens.push({ type: "op", value: "-" });
      i += 1;
      continue;
    }

    if ("+-*/%^!".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected token: ${ch}`);
  }

  return tokens;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Factorial domain error");
  }
  let res = 1;
  for (let k = 2; k <= n; k += 1) {
    res *= k;
  }
  return res;
}

/**
 * Pure TypeScript recursive-descent mathematical evaluator (no eval / no Function).
 */
export function evaluateMathExpression(
  rawExpr: string,
  angleUnit: AngleUnit = "DEG"
): number {
  const tokens = tokenize(rawExpr);
  if (tokens.length === 0) return 0;

  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => {
    const tok = tokens[pos];
    pos += 1;
    return tok;
  };

  const toRadians = (val: number) =>
    angleUnit === "DEG" ? (val * Math.PI) / 180 : val;
  const fromRadians = (val: number) =>
    angleUnit === "DEG" ? (val * 180) / Math.PI : val;

  function parseExpression(): number {
    let left = parseTerm();
    while (pos < tokens.length) {
      const tok = peek();
      if (tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
        consume();
        const right = parseTerm();
        left = tok.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (pos < tokens.length) {
      const tok = peek();
      if (
        tok.type === "op" &&
        (tok.value === "*" || tok.value === "/" || tok.value === "%")
      ) {
        consume();
        const right = parsePower();
        if (tok.value === "*") left *= right;
        else if (tok.value === "/") {
          if (right === 0) throw new Error("Division by zero");
          left /= right;
        } else {
          if (right === 0) throw new Error("Modulo by zero");
          left %= right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    const tok = peek();
    if (tok && tok.type === "op" && tok.value === "^") {
      consume();
      const exponent = parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    const tok = peek();
    if (tok && tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
      consume();
      const val = parseUnary();
      return tok.value === "-" ? -val : val;
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (pos < tokens.length) {
      const tok = peek();
      if (tok && tok.type === "op" && tok.value === "!") {
        consume();
        val = factorial(val);
      } else {
        break;
      }
    }
    return val;
  }

  function applyFunction(name: string, arg: number): number {
    switch (name) {
      case "sin":
        return Math.sin(toRadians(arg));
      case "cos":
        return Math.cos(toRadians(arg));
      case "tan": {
        const rad = toRadians(arg);
        if (Math.abs(Math.cos(rad)) < 1e-15) {
          throw new Error("Undefined tangent");
        }
        return Math.tan(rad);
      }
      case "asin":
        if (arg < -1 || arg > 1) throw new Error("Domain error");
        return fromRadians(Math.asin(arg));
      case "acos":
        if (arg < -1 || arg > 1) throw new Error("Domain error");
        return fromRadians(Math.acos(arg));
      case "atan":
        return fromRadians(Math.atan(arg));
      case "ln":
        if (arg <= 0) throw new Error("Log domain error");
        return Math.log(arg);
      case "log":
        if (arg <= 0) throw new Error("Log domain error");
        return Math.log10(arg);
      case "sqrt":
        if (arg < 0) throw new Error("Square root domain error");
        return Math.sqrt(arg);
      case "cbrt":
        return Math.cbrt(arg);
      case "exp":
        return Math.exp(arg);
      case "abs":
        return Math.abs(arg);
      default:
        throw new Error(`Unknown function: ${name}`);
    }
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error("Unexpected end of expression");

    if (tok.type === "number") {
      consume();
      return tok.value;
    }

    if (tok.type === "lparen") {
      consume();
      const val = parseExpression();
      const closing = peek();
      if (!closing || closing.type !== "rparen") {
        throw new Error("Mismatched parentheses");
      }
      consume();
      return val;
    }

    if (tok.type === "ident") {
      consume();
      if (tok.value === "pi") return Math.PI;
      if (tok.value === "e") return Math.E;

      const next = peek();
      if (next && next.type === "lparen") {
        consume();
        const arg = parseExpression();
        const closing = peek();
        if (!closing || closing.type !== "rparen") {
          throw new Error("Mismatched parentheses");
        }
        consume();
        return applyFunction(tok.value, arg);
      }
      throw new Error(`Expected '(' after ${tok.value}`);
    }

    throw new Error("Syntax error");
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error("Unexpected trailing tokens");
  }
  if (!Number.isFinite(result)) {
    throw new Error("Result out of range");
  }
  return result;
}

export function formatCalculatorResult(value: number): string {
  const cleaned = Math.abs(value) < 1e-12 ? 0 : value;
  const rounded = Number(cleaned.toPrecision(12));
  return String(rounded);
}
