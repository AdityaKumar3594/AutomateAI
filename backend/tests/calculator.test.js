import assert from "node:assert/strict";
import test from "node:test";
import { evaluateExpression } from "../utils/calculator.js";

test("evaluates basic arithmetic with operator precedence", () => {
  assert.equal(evaluateExpression("2 + 3 * 4"), 14);
  assert.equal(evaluateExpression("(2 + 3) * 4"), 20);
  assert.equal(evaluateExpression("10 / 4"), 2.5);
  assert.equal(evaluateExpression("17 % 5"), 2);
  assert.equal(evaluateExpression("2 ^ 3 ^ 2"), 512);
  assert.equal(evaluateExpression("-5 + 12"), 7);
  assert.equal(evaluateExpression("6 × 7 − 2 ÷ 2"), 41);
});

test("evaluates supported math functions and constants", () => {
  assert.equal(evaluateExpression("sqrt(144)"), 12);
  assert.equal(evaluateExpression("abs(-9.5)"), 9.5);
  assert.equal(evaluateExpression("max(3, 9, 5)"), 9);
  assert.equal(evaluateExpression("min(3, 9, 5)"), 3);
  assert.equal(evaluateExpression("round(3.6)"), 4);
  assert.equal(evaluateExpression("floor(3.9)"), 3);
  assert.equal(evaluateExpression("ceil(3.1)"), 4);
  assert.ok(Math.abs(evaluateExpression("pi") - Math.PI) < 1e-10);
});

test("rejects division by zero, unknown functions, and unsafe expressions", () => {
  assert.throws(() => evaluateExpression("10 / 0"), /Division by zero/);
  assert.throws(() => evaluateExpression("10 % 0"), /Modulo by zero/);
  assert.throws(() => evaluateExpression("process.exit(1)"), /Invalid number/);
  assert.throws(() => evaluateExpression("alert(1)"), /Unsupported function/);
  assert.throws(() => evaluateExpression("(2 + 3"), /Missing closing parenthesis/);
  assert.throws(() => evaluateExpression(""), /non-empty string/);
});
