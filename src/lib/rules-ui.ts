/**
 * DOM-based rule editor UI.
 * Replaces the duplicated renderRules() from 4 JS files (~55 lines × 4).
 */
import type { FieldDef } from "../types/fields";
import type { FilterRule, FilterRuleGroup } from "../types/common";
import { operatorOptions, opsForType } from "../types/common";
import { escapeHtml, escapeAttr } from "./escape";

export interface RulesUiHooks {
  onRulesChanged: (rules: FilterRule[]) => void;
}

/** Render the rule editor into the given container. */
export function renderRules(
  container: HTMLElement,
  rules: FilterRule[],
  fields: FieldDef[],
  hooks: RulesUiHooks,
): void {
  container.innerHTML = rules
    .map(
      (rule, index) => {
        const fieldType =
          fields.find((f) => f.key === rule.field)?.type ?? "text";
        return `
      <div class="rule">
        <div>
          <label>字段</label>
          <select data-rule-field="${index}">
            ${fields.map((f) => `<option value="${escapeAttr(f.key)}" ${f.key === rule.field ? "selected" : ""}>${escapeHtml(f.label)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>条件</label>
          <select data-rule-op="${index}">
            ${operatorOptions(rule.op, fieldType)}
          </select>
        </div>
        <div>
          <label>值</label>
          <input data-rule-value="${index}" value="${escapeAttr(rule.value)}" />
        </div>
        <button class="ghost-button" data-rule-remove="${index}" type="button" title="删除条件">×</button>
      </div>`;
      },
    )
    .join("");

  container
    .querySelectorAll<HTMLSelectElement>("[data-rule-field]")
    .forEach((select) => {
      select.addEventListener("change", () => {
        const rule = rules[Number(select.dataset.ruleField)];
        rule.field = select.value;
        // Reset op if it doesn't fit the new field type
        const newType =
          fields.find((f) => f.key === rule.field)?.type ?? "text";
        if (!opsForType(newType).includes(rule.op)) {
          rule.op = newType === "number" ? ">=" : "contains";
        }
        hooks.onRulesChanged(rules);
      });
    });

  container
    .querySelectorAll<HTMLSelectElement>("[data-rule-op]")
    .forEach((select) => {
      select.addEventListener("change", () => {
        rules[Number(select.dataset.ruleOp)].op = select.value as FilterRule["op"];
        hooks.onRulesChanged(rules);
      });
    });

  container
    .querySelectorAll<HTMLInputElement>("[data-rule-value]")
    .forEach((input) => {
      input.addEventListener("input", () => {
        rules[Number(input.dataset.ruleValue)].value = input.value;
        hooks.onRulesChanged(rules);
      });
    });

  container
    .querySelectorAll<HTMLButtonElement>("[data-rule-remove]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        rules.splice(Number(button.dataset.ruleRemove), 1);
        hooks.onRulesChanged(rules);
      });
    });
}


export interface RuleGroupsUiHooks {
  onRulesChanged: (groups: FilterRuleGroup[], redraw: boolean) => void;
  onApplyText: (text: string) => void;
}

export function renderRuleGroups(
  container: HTMLElement,
  groups: FilterRuleGroup[],
  fields: FieldDef[],
  options: { text: string; error: string },
  hooks: RuleGroupsUiHooks,
): void {
  container.innerHTML = `
    <div class="rule-text-editor">
      <label for="ruleTextInput">文本规则 <span class="muted">AND/且 优先于 OR/或；字段可用 key 或完整列名</span></label>
      <textarea id="ruleTextInput" data-rule-text-input rows="3" placeholder="vendor = NVIDIA AND vramGB >= 24 OR vendor = Huawei AND int8TOPS >= 100">${escapeHtml(options.text)}</textarea>
      <div class="rule-text-actions">
        <span class="muted">支持 contains/包含、=、!=、&gt;=、&lt;=、&gt;、&lt;；含空格或逻辑词的值使用引号。</span>
        <button class="text-button" data-rule-text-apply type="button">应用文本规则</button>
      </div>
      <p class="rule-text-error" data-rule-text-error ${options.error ? "" : "hidden"}>${escapeHtml(options.error)}</p>
    </div>
    <div class="rule-groups">
      ${groups.map((group, groupIndex) => `
        ${groupIndex > 0 ? '<div class="rule-group-or">或（并集）</div>' : ""}
        <section class="rule-group">
          <div class="rule-group-head">
            <strong>比较组 ${groupLabel(groupIndex)}</strong>
            <span class="muted" data-rule-group-count="${groupIndex}"></span>
            <button class="ghost-button" data-rule-group-remove="${groupIndex}" type="button">删除组</button>
          </div>
          <div class="rules">
            ${group.map((rule, ruleIndex) => ruleGroupRuleMarkup(rule, groupIndex, ruleIndex, fields)).join("")}
          </div>
          <button class="text-button" data-rule-group-add="${groupIndex}" type="button">添加条件（且）</button>
        </section>
      `).join("")}
      ${groups.length === 0 ? '<p class="muted">使用上方“添加比较组”，或直接输入并应用文本规则。</p>' : ""}
    </div>`;

  container.querySelector<HTMLButtonElement>("[data-rule-text-apply]")?.addEventListener("click", () => {
    const input = container.querySelector<HTMLTextAreaElement>("[data-rule-text-input]");
    hooks.onApplyText(input?.value ?? "");
  });

  container.querySelectorAll<HTMLSelectElement>("[data-group-rule-field]").forEach((select) => {
    select.addEventListener("change", () => {
      const [groupIndex, ruleIndex] = ruleIndexes(select.dataset.groupRuleField);
      const rule = groups[groupIndex][ruleIndex];
      rule.field = select.value;
      const newType = fields.find((field) => field.key === rule.field)?.type ?? "text";
      if (!opsForType(newType).includes(rule.op)) rule.op = newType === "number" ? ">=" : "contains";
      hooks.onRulesChanged(groups, true);
    });
  });

  container.querySelectorAll<HTMLSelectElement>("[data-group-rule-op]").forEach((select) => {
    select.addEventListener("change", () => {
      const [groupIndex, ruleIndex] = ruleIndexes(select.dataset.groupRuleOp);
      groups[groupIndex][ruleIndex].op = select.value as FilterRule["op"];
      hooks.onRulesChanged(groups, false);
    });
  });

  container.querySelectorAll<HTMLInputElement>("[data-group-rule-value]").forEach((input) => {
    input.addEventListener("input", () => {
      const [groupIndex, ruleIndex] = ruleIndexes(input.dataset.groupRuleValue);
      groups[groupIndex][ruleIndex].value = input.value;
      hooks.onRulesChanged(groups, false);
    });
  });

  container.querySelectorAll<HTMLButtonElement>("[data-group-rule-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      const [groupIndex, ruleIndex] = ruleIndexes(button.dataset.groupRuleRemove);
      groups[groupIndex].splice(ruleIndex, 1);
      hooks.onRulesChanged(groups, true);
    });
  });

  container.querySelectorAll<HTMLButtonElement>("[data-rule-group-add]").forEach((button) => {
    button.addEventListener("click", () => {
      groups[Number(button.dataset.ruleGroupAdd)].push(defaultRule(fields));
      hooks.onRulesChanged(groups, true);
    });
  });

  container.querySelectorAll<HTMLButtonElement>("[data-rule-group-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      groups.splice(Number(button.dataset.ruleGroupRemove), 1);
      hooks.onRulesChanged(groups, true);
    });
  });
}

function ruleGroupRuleMarkup(
  rule: FilterRule,
  groupIndex: number,
  ruleIndex: number,
  fields: FieldDef[],
): string {
  const index = `${groupIndex}:${ruleIndex}`;
  const fieldType = fields.find((field) => field.key === rule.field)?.type ?? "text";
  return `
    <div class="rule">
      <div>
        <label>字段</label>
        <select data-group-rule-field="${index}">
          ${fields.map((field) => `<option value="${escapeAttr(field.key)}" ${field.key === rule.field ? "selected" : ""}>${escapeHtml(field.label)}</option>`).join("")}
        </select>
      </div>
      <div>
        <label>条件</label>
        <select data-group-rule-op="${index}">
          ${operatorOptions(rule.op, fieldType)}
        </select>
      </div>
      <div>
        <label>值</label>
        <input data-group-rule-value="${index}" value="${escapeAttr(rule.value)}" />
      </div>
      <button class="ghost-button" data-group-rule-remove="${index}" type="button" title="删除条件">×</button>
    </div>`;
}

function defaultRule(fields: FieldDef[]): FilterRule {
  const field = fields.find((candidate) => candidate.type === "number")?.key ?? fields[0]?.key ?? "name";
  return { field, op: opsForType(fields.find((candidate) => candidate.key === field)?.type ?? "text")[0], value: "" };
}

function ruleIndexes(value: string | undefined): [number, number] {
  const [groupIndex, ruleIndex] = String(value).split(":").map(Number);
  return [groupIndex, ruleIndex];
}

function groupLabel(index: number): string {
  return String.fromCharCode(65 + (index % 26));
}
