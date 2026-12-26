const ALLOWED_FUNCTIONS = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  min: Math.min,
  max: Math.max,
  pow: Math.pow,
};

const CONSTANTS = {
  pi: Math.PI,
  e: Math.E,
};

const tokenize = (expression) => {
  const tokens = [];
  let index = 0;

  while (index < expression.length) {
    const ch = expression[index];

    if (/\s/.test(ch)) {
      index += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (index < expression.length && /[0-9.]/.test(expression[index])) {
        if (expression[index] === ".") {
          dotCount += 1;
          if (dotCount > 1) {
            throw new Error(`Invalid number near "${expression.slice(index)}"`);
          }
        }
        numStr += expression[index];
        index += 1;
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error(`Invalid number "${numStr}"`);
      }
      tokens.push({ type: "number", value });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = "";
      while (index < expression.length && /[a-zA-Z0-9_]/.test(expression[index])) {
        ident += expression[index];
        index += 1;
      }
      tokens.push({ type: "ident", value: ident.toLowerCase() });
      continue;
    }

    if ("+-*/%^(),".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      index += 1;
      continue;
    }

    throw new Error(`Unexpected character "${ch}"`);
  }

  return tokens;
};

export function evaluateExpression(rawExpression) {
  if (typeof rawExpression !== "string" || !rawExpression.trim()) {
    throw new Error("Expression must be a non-empty string");
  }

  const normalized = rawExpression
    .trim()
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-");

  if (normalized.length > 500) {
    throw new Error("Expression is too long (max 500 characters)");
  }

  const tokens = tokenize(normalized);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpression = () => {
    let left = parseTerm();
    while (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = () => {
    let left = parsePower();
    while (
      peek()?.type === "op" &&
      (peek().value === "*" || peek().value === "/" || peek().value === "%")
    ) {
      const op = consume().value;
      const right = parsePower();
      if (op === "*") {
        left *= right;
      } else if (op === "/") {
        if (right === 0) throw new Error("Division by zero");
        left /= right;
      } else {
        if (right === 0) throw new Error("Modulo by zero");
        left %= right;
      }
    }
    return left;
  };

  const parsePower = () => {
    let base = parseUnary();
    if (peek()?.type === "op" && peek().value === "^") {
      consume();
      const exponent = parsePower();
      base = base ** exponent;
    }
    return base;
  };

  const parseUnary = () => {
    if (peek()?.type === "op" && peek().value === "+") {
      consume();
      return parseUnary();
    }
    if (peek()?.type === "op" && peek().value === "-") {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = () => {
    const token = peek();
    if (!token) {
      throw new Error("Unexpected end of expression");
    }

    if (token.type === "number") {
      consume();
      return token.value;
    }

    if (token.type === "op" && token.value === "(") {
      consume();
      const value = parseExpression();
      if (peek()?.type !== "op" || peek().value !== ")") {
        throw new Error("Missing closing parenthesis");
      }
      consume();
      return value;
    }

    if (token.type === "ident") {
      consume();
      if (peek()?.type === "op" && peek().value === "(") {
        const fn = ALLOWED_FUNCTIONS[token.value];
        if (!fn) {
          throw new Error(`Unsupported function "${token.value}"`);
        }
        consume(); // "("
        const args = [];
        if (!(peek()?.type === "op" && peek().value === ")")) {
          args.push(parseExpression());
          while (peek()?.type === "op" && peek().value === ",") {
            consume();
            args.push(parseExpression());
          }
        }
        if (peek()?.type !== "op" || peek().value !== ")") {
          throw new Error(`Missing closing parenthesis for "${token.value}"`);
        }
        consume(); // ")"
        if (args.length === 0) {
          throw new Error(`Function "${token.value}" requires at least one argument`);
        }
        return fn(...args);
      }

      if (Object.prototype.hasOwnProperty.call(CONSTANTS, token.value)) {
        return CONSTANTS[token.value];
      }

      throw new Error(`Unknown identifier "${token.value}"`);
    }

    throw new Error(`Unexpected token "${token.value}"`);
  };

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error(`Unexpected token "${tokens[pos].value}"`);
  }
  if (!Number.isFinite(result)) {
    throw new Error("Result is not a finite number");
  }

  return Number.isInteger(result) ? result : Number(result.toPrecision(12));
}
