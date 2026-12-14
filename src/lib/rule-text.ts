import type { FieldDef } from "../types/fields";
import type { FilterRule, FilterRuleGroup, RuleOp } from "../types/common";
import { opsForType } from "../types/common";

export function parseRuleText(text: string, fields: FieldDef[]): FilterRuleGroup[] {
  const input = text.trim();
  if (!input) return [];

  return splitOnOperators(input, ["OR", "或"]).map((groupText) => {
    const group = groupText.trim();
    if (!group) throw new Error("OR / 或 的两侧都需要条件");
    return splitOnOperators(group, ["AND", "且"]).map((ruleText) => {
      const condition = ruleText.trim();
      if (!condition) throw new Error("AND / 且 的两侧都需要条件");
      return parseCondition(condition, fields);
    });
  });
}

export function serializeRuleGroups(groups: FilterRuleGroup[]): string {
  return groups
    .map((group) => group.filter((rule) => rule.value.trim()))
    .filter((group) => group.length > 0)
    .map((group) => group
      .map((rule) => `${rule.field} ${rule.op === "contains" ? "contains" : rule.op} ${formatValue(rule.value)}`)
      .join(" AND "))
    .join("\nOR\n");
}

function parseCondition(condition: string, fields: FieldDef[]): FilterRule {
  const parsed = splitCondition(condition);
  if (!parsed) {
    throw new Error(`无法解析条件“${condition}”，请使用“字段 比较符 值”`);
  }
  const { fieldName, op, expected } = parsed;

  const normalized = fieldName.toLowerCase();
  const field = fields.find((candidate) =>
    candidate.key.toLowerCase() === normalized || candidate.label.toLowerCase() === normalized,
  );
  if (!field) {
    throw new Error(`未知字段“${fieldName}”，请使用字段 key（如 vramGB）或完整列名`);
  }
  if (!opsForType(field.type).includes(op)) {
    throw new Error(`字段“${field.label}”不支持操作符 ${op}`);
  }

  const value = parseValue(expected);
  if (!value) throw new Error(`条件“${condition}”缺少值`);
  return { field: field.key, op, value };
}


function splitCondition(condition: string): { fieldName: string; op: RuleOp; expected: string } | null {
  let quote = "";
  let escaped = false;
  let colonIndex = -1;

  for (let i = 0; i < condition.length; i++) {
    const char = condition[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === ":" && colonIndex < 0) colonIndex = i;

    const two = condition.slice(i, i + 2);
    if (two === ">=" || two === "<=" || two === "!=") {
      return {
        fieldName: condition.slice(0, i).trim(),
        op: two as RuleOp,
        expected: condition.slice(i + 2).trim(),
      };
    }
    if (char === "=" || char === ">" || char === "<") {
      return {
        fieldName: condition.slice(0, i).trim(),
        op: char as RuleOp,
        expected: condition.slice(i + 1).trim(),
      };
    }

    if (i === 0 || /\s/.test(condition[i - 1])) {
      for (const token of ["contains", "包含"]) {
        if (condition.slice(i, i + token.length).toLowerCase() !== token) continue;
        const after = condition[i + token.length];
        if (after != null && /\s/.test(after)) {
          return {
            fieldName: condition.slice(0, i).trim(),
            op: "contains",
            expected: condition.slice(i + token.length).trim(),
          };
        }
      }
    }
  }

  if (colonIndex >= 0) {
    const fieldName = condition.slice(0, colonIndex).trim();
    const expected = condition.slice(colonIndex + 1).trim();
    if (fieldName) return { fieldName, op: "contains", expected };
  }
  return null;
}

function parseValue(input: string): string {
  const value = input.trim();
  const quote = value[0];
  if (quote !== '"' && quote !== "'") return value;
  if (value.length < 2 || value.at(-1) !== quote) {
    throw new Error(`值 ${value} 的引号未闭合`);
  }
  return value.slice(1, -1).replace(/\\(.)/g, "$1");
}

function formatValue(value: string): string {
  const trimmed = value.trim();
  if (!/[\s"'\\]|且|或/.test(trimmed) && !/\b(?:AND|OR)\b/i.test(trimmed)) return trimmed;
  return `"${trimmed.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function splitOnOperators(input: string, operators: string[]): string[] {
  const parts: string[] = [];
  let start = 0;
  let quote = "";
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    const operator = operators.find((candidate) => matchesOperator(input, i, candidate));
    if (operator) {
      parts.push(input.slice(start, i));
      i += operator.length;
      start = i;
      i--;
    }
  }
  if (quote) throw new Error("文本规则中存在未闭合的引号");
  parts.push(input.slice(start));
  return parts;
}

function matchesOperator(input: string, index: number, operator: string): boolean {
  if (operator === "且" || operator === "或") return input.startsWith(operator, index);
  if (input.slice(index, index + operator.length).toUpperCase() !== operator) return false;
  const before = input[index - 1];
  const after = input[index + operator.length];
  return (index === 0 || /\s/.test(before)) && (after == null || /\s/.test(after));
}
