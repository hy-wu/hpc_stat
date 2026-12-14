/**
 * Client-side flat table controller.
 * Shared island for GPU, models, and agent-tools pages.
 * Page-specific behavior injected via FlatPageConfig.
 */
import {
  sortCollator, getNestedValue, getValueAsText, uniqueValues,
  formatNumber, isUsableNumber, sanitizeUrl,
} from "../lib/format";
import { matchesRules, matchesRuleGroups, matchesGlobalSearch, matchesArrayFilter, type RuleEngineOptions } from "../lib/filter";
import { renderRules, renderRuleGroups } from "../lib/rules-ui";
import { parseRuleText, serializeRuleGroups } from "../lib/rule-text";
import { renderColumnPicker, syncColumnPickerState, type ColumnPickerItem } from "../lib/column-picker";
import { getHeatmapColor, getHeatmapPercent, getHeatmapLengthPercent, shouldHeatmapField, computeColumnStats, type HeatStat } from "../lib/heatmap";
import { buildCsv, downloadBlob } from "../lib/csv";
import { escapeHtml, escapeAttr } from "../lib/escape";
import { getToneClass } from "../matrix/cells";
import { dataUrl } from "../lib/data-url";
import { canonicalHardwareVendor, getHardwareVendor, hardwareVendorIcon } from "../lib/hardware-vendors";
import { SUBSCRIPTION_FAMILIES } from "../lib/subscriptions";
import type { FieldDef } from "../types/fields";
import type { FilterRule, FilterRuleGroup, SortDirection } from "../types/common";

// ---- Page config types ----
interface FilterDef {
  selectId: string;
  key: string;
  allLabel: string;
  /** For array-valued columns (e.g. tag-lists), flatten before listing options. */
  flatArrays?: boolean;
  /** Custom option label generator. */
  labelFn?: (value: string) => string;
}

interface SummaryMetric {
  id: string;
  compute: (rows: Record<string, unknown>[], allRows: Record<string, unknown>[]) => string;
}

interface FlatPageConfig {
  pageId: string;
  dataUrl: string;
  fieldsUrl: string;
  ruleEngineOptions: RuleEngineOptions;
  enableRuleGroups?: boolean;
  defaultSortField: string;
  defaultSortDirection: SortDirection;
  filters: FilterDef[];
  summaryMetrics: SummaryMetric[];
  /** Transform raw data rows after loading. */
  enrichRows?: (rows: Record<string, unknown>[]) => Record<string, unknown>[];
  /** Override which columns are visible on first load / reset after data coverage is known. */
  chooseDefaultVisibleFields?: (fields: FieldDef[], rows: Record<string, unknown>[]) => string[];
  /** Compute data coverage for column picker bars (models page). */
  computeFieldCoverage?: (field: FieldDef, rows: Record<string, unknown>[]) => { percent: number; count: number } | null;
  /** Page-specific cell rendering hooks (called before generic rendering). */
  formatCellOverride?: (
    row: Record<string, unknown>,
    field: FieldDef,
    stat: HeatStat | null,
    ctx: CellContext,
  ) => string | null;
  /** Extra search fields beyond fieldDefs. */
  extraSearchKeys?: string[];
  /** Post-init hook for page-specific event bindings (GPU localStorage, etc). */
  postInit?: (ctx: PostInitContext) => void;
}

interface PostInitContext {
  getAllRows: () => Record<string, unknown>[];
  setAllRows: (rows: Record<string, unknown>[]) => void;
  render: () => void;
  renderFilterDropdowns: () => void;
}

interface CellContext {
  isVerified: (row: Record<string, unknown>, key: string) => boolean;
  getSourceTitle: (row: Record<string, unknown>) => string;
  vendorLinks: Record<string, string>;
}

// ---- Module state ----
const state = {
  rows: [] as Record<string, unknown>[],
  allRows: [] as Record<string, unknown>[],
  fieldDefs: [] as FieldDef[],
  defaultVisible: new Set<string>(),
  visibleColumns: new Set<string>(),
  sortField: "",
  sortDirection: "desc" as SortDirection,
  globalSearch: "",
  rules: [] as FilterRule[],
  ruleGroups: [] as FilterRuleGroup[],
  ruleText: "",
  ruleTextError: "",
  compact: true,
  config: null as FlatPageConfig | null,
  vendorLinks: {} as Record<string, string>,
};

function q<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

// ---- Init ----
async function init() {
  const root = document.querySelector<HTMLElement>("[data-flat-page]");
  if (!root) return;
  const pageId = root.dataset.flatPage!;
  state.config = getPageConfig(pageId);
  if (!state.config) return;
  if (state.config.enableRuleGroups) {
    const addButton = q("addRuleButton");
    if (addButton) addButton.textContent = "添加比较组";
  }

  state.sortField = state.config.defaultSortField;
  state.sortDirection = state.config.defaultSortDirection;

  try {
    const [dataRes, fieldsRes, handDataRes, historicalLowRes] = await Promise.all([
      fetch(state.config.dataUrl),
      fetch(state.config.fieldsUrl),
      pageId === "models" ? fetch(dataUrl("hand/paratera20260809.json")) : Promise.resolve(null),
      pageId === "gpu" ? fetch(dataUrl("gpu-historical-lows.json")) : Promise.resolve(null),
    ]);
    const rawData = await dataRes.json();
    const fieldConfig = await fieldsRes.json();

    state.fieldDefs = fieldConfig.fieldDefs ?? fieldConfig.fields ?? [];
    state.vendorLinks = fieldConfig.vendorLinks ?? {};

    let rows = rawData as Record<string, unknown>[];
    if (handDataRes) {
      const handData = await handDataRes.json() as Record<string, unknown>[];
      rows = mergeHandModelRows(rows, handData);
    }
    if (historicalLowRes) {
      const historicalData = await historicalLowRes.json() as { checkedAt?: string; records?: Record<string, unknown>[] };
      rows = mergeHistoricalLowRecords(rows, historicalData.records ?? [], historicalData.checkedAt);
    }
    if (state.config.enrichRows) {
      rows = state.config.enrichRows(rows);
    }
    state.allRows = rows;
    state.rows = rows;
    const defaultVisibleKeys = state.config.chooseDefaultVisibleFields
      ? state.config.chooseDefaultVisibleFields(state.fieldDefs, rows)
      : state.fieldDefs.filter((f: FieldDef) => f.visible).map((f: FieldDef) => f.key);
    state.defaultVisible = new Set(defaultVisibleKeys);
    state.visibleColumns = new Set(state.defaultVisible);

    renderFilterDropdowns();
    renderColumnPickerUI();
    renderRulesUI();
    bindEvents();

    // GPU: merge localStorage overrides into seed data
    if (state.config.pageId === "gpu") {
      mergeLocalStorage();
    }

    render();

    // Post-init hook
    if (state.config.postInit) {
      state.config.postInit({
        getAllRows: () => state.allRows,
        setAllRows: (rows) => { state.allRows = rows; state.rows = rows; },
        render: () => render(),
        renderFilterDropdowns: () => renderFilterDropdowns(),
      });
    }
  } catch (err) {
    console.error(`Failed to load ${pageId}:`, err);
    if (pageId === "subscriptions") document.dispatchEvent(new Event("subscriptions:error"));
    const tbody = q("tableBody");
    if (tbody) tbody.innerHTML = `<tr><td colspan="99" class="muted" style="text-align:center;padding:24px">数据加载失败。</td></tr>`;
  }
}

// ---- Page configs ----
function getPageConfig(pageId: string): FlatPageConfig {
  switch (pageId) {
    case "gpu": return gpuConfig();
    case "models": return modelsConfig();
    case "agent-tools": return agentToolsConfig();
    case "subscriptions": return subscriptionsConfig();
    default: throw new Error(`Unknown flat page: ${pageId}`);
  }
}

function mergeHistoricalLowRecords(
  rows: Record<string, unknown>[],
  records: Record<string, unknown>[],
  checkedAt?: string,
): Record<string, unknown>[] {
  const byId = new Map(records.map((record) => [String(record.id), record]));
  return rows.map((row) => {
    const record = byId.get(String(row.id));
    if (!record) return row;
    const fields = { ...record };
    delete fields.id;
    return { ...row, ...fields, historicalLowCheckedAt: checkedAt ?? null };
  });
}

// ---- GPU localStorage merging ----
const GPU_SEED_VERSION = 9;
const GPU_STORAGE_KEY = "unified-gpu-table-data";
const GPU_STORAGE_VERSION_KEY = "unified-gpu-table-seed-version";

function mergeLocalStorage() {
  try {
    const storedVersion = localStorage.getItem(GPU_STORAGE_VERSION_KEY);
    if (storedVersion !== String(GPU_SEED_VERSION)) {
      localStorage.removeItem(GPU_STORAGE_KEY);
      localStorage.setItem(GPU_STORAGE_VERSION_KEY, String(GPU_SEED_VERSION));
      return;
    }
    const stored = localStorage.getItem(GPU_STORAGE_KEY);
    if (!stored) return;
    const overrides = JSON.parse(stored) as Record<string, unknown>[];
    if (!Array.isArray(overrides)) return;

    for (const override of overrides) {
      const idx = state.allRows.findIndex(
        (r) => r.id === override.id || r.model === override.model,
      );
      if (idx >= 0) {
        state.allRows[idx] = { ...state.allRows[idx], ...override };
      }
    }
    // Re-run enrichment after merge
    if (state.config!.enrichRows) {
      state.allRows = state.config!.enrichRows(state.allRows);
    }
  } catch {
    // localStorage unavailable or corrupt — skip silently
  }
}

function saveToLocalStorage() {
  try {
    localStorage.setItem(GPU_STORAGE_KEY, JSON.stringify(state.allRows));
    localStorage.setItem(GPU_STORAGE_VERSION_KEY, String(GPU_SEED_VERSION));
  } catch {
    // localStorage full or unavailable
  }
}

function gpuPostInit(ctx: PostInitContext) {
  // Listen for custom events from gpu-extra island
  document.addEventListener("gpu-price-update", ((e: CustomEvent) => {
    const { updates, today } = e.detail;
    let matched = 0;
    const missing: string[] = [];
    for (const update of updates) {
      const gpu = state.allRows.find(
        (r) => (update.id && r.id === update.id) || (update.model && r.model === update.model),
      );
      if (!gpu) {
        missing.push(update.id || update.model || "(unknown)");
        continue;
      }
      matched++;
      if (update.priceUSD != null) gpu.priceUSD = Number(update.priceUSD);
      gpu.priceUpdated = update.priceUpdated || today;
      if (update.merchant != null) gpu.merchant = update.merchant;
      if (update.source != null) gpu.priceSource = update.source;
      if (update.url != null) gpu.source = update.url;
      if (update.available != null) gpu.available = update.available;
    }
    if (state.config!.enrichRows) {
      ctx.setAllRows(state.config!.enrichRows(state.allRows));
    }
    ctx.render();
    saveToLocalStorage();
    document.dispatchEvent(new CustomEvent("gpu-price-update-result", { detail: { matched, missing } }));
  }) as EventListener);

  document.addEventListener("gpu-data-import", ((e: CustomEvent) => {
    const incoming = e.detail.data as Record<string, unknown>[];
    let count = 0;
    for (const gpu of incoming) {
      const idx = state.allRows.findIndex((r) => r.id === gpu.id);
      if (idx >= 0) {
        state.allRows[idx] = { ...state.allRows[idx], ...gpu };
      } else {
        state.allRows.push(gpu);
      }
      count++;
    }
    if (state.config!.enrichRows) {
      ctx.setAllRows(state.config!.enrichRows(state.allRows));
    }
    ctx.renderFilterDropdowns();
    ctx.render();
    saveToLocalStorage();
    document.dispatchEvent(new CustomEvent("gpu-data-import-result", { detail: { count } }));
  }) as EventListener);

  document.addEventListener("gpu-data-export", () => {
    downloadBlob("gpu-data-export.json", JSON.stringify(state.allRows, null, 2), "application/json");
  });
}

function applyHistoricalLowPrice(gpu: Record<string, unknown>): void {
  const communityLow = gpu.communityHistoricalLowCNY ?? gpu.historicalLowCNY;
  if (!isUsableNumber(communityLow) || Number(communityLow) <= 0) return;

  gpu.communityHistoricalLowCNY = Number(communityLow);
  for (const key of ["historicalLowQualifier", "historicalLowDate", "historicalLowPeriod", "historicalLowNote", "historicalLowSources"]) {
    const communityKey = `community${key[0].toUpperCase()}${key.slice(1)}`;
    if (gpu[communityKey] === undefined) gpu[communityKey] = gpu[key];
  }

  const currentPrice = gpu.priceCNY;
  const currentIsLower = isUsableNumber(currentPrice) && Number(currentPrice) > 0
    && Number(currentPrice) < Number(communityLow);
  if (!currentIsLower) {
    gpu.historicalLowCNY = Number(communityLow);
    gpu.historicalLowQualifier = gpu.communityHistoricalLowQualifier;
    gpu.historicalLowDate = gpu.communityHistoricalLowDate;
    gpu.historicalLowPeriod = gpu.communityHistoricalLowPeriod;
    gpu.historicalLowNote = gpu.communityHistoricalLowNote;
    gpu.historicalLowSources = gpu.communityHistoricalLowSources;
    return;
  }

  const price = Number(currentPrice);
  const updated = typeof gpu.priceUpdated === "string" ? gpu.priceUpdated : "日期未记录";
  const merchant = typeof gpu.merchant === "string" && gpu.merchant ? gpu.merchant : "existing";
  const communitySources = Array.isArray(gpu.communityHistoricalLowSources)
    ? gpu.communityHistoricalLowSources as Record<string, unknown>[]
    : [];
  gpu.historicalLowCNY = price;
  gpu.historicalLowQualifier = "exact";
  gpu.historicalLowDate = gpu.priceUpdated ?? null;
  gpu.historicalLowPeriod = `${updated} 项目现有价格快照`;
  gpu.historicalLowNote = `现有价格快照 ¥${formatNumber(price)} 低于社区历史记录 ¥${formatNumber(Number(communityLow))}，取较低值；该快照不是闲鱼最低标价。原记录：${String(gpu.communityHistoricalLowNote ?? "")}`;
  gpu.historicalLowSources = [
    {
      label: `项目现有价格快照（${merchant}，非最低标价）`,
      url: "",
      kind: "项目价格快照",
      publishedAt: gpu.priceUpdated ?? null,
      quotedPrice: `¥${formatNumber(price)}`,
    },
    ...communitySources,
  ];
}

// ---- GPU config ----
function gpuConfig(): FlatPageConfig {
  return {
    pageId: "gpu",
    dataUrl: dataUrl("gpus.json"),
    fieldsUrl: dataUrl("gpu-fields.json"),
    ruleEngineOptions: { invalidNumberBehavior: "reject" },
    enableRuleGroups: true,
    defaultSortField: "vramGB",
    defaultSortDirection: "desc",
    filters: [
      { selectId: "typeFilter", key: "acceleratorType", allLabel: "全部类型" },
      { selectId: "segmentFilter", key: "segment", allLabel: "全部场景" },
      { selectId: "vendorFilter", key: "vendor", allLabel: "全部厂商" },
    ],
    summaryMetrics: [
      { id: "visibleCount", compute: (rows) => rows.length.toLocaleString("zh-CN") },
      {
        id: "maxMemory",
        compute: (rows) => {
          const vals = rows.map((r) => Number(r.vramGB)).filter((v) => Number.isFinite(v));
          return vals.length ? `${formatNumber(Math.max(...vals))} GB` : "-";
        },
      },
      {
        id: "bestPricePerGb",
        compute: (rows) => {
          const vals = rows.map((r) => Number(r.pricePerGb)).filter((v) => Number.isFinite(v) && v > 0);
          return vals.length ? `$${formatNumber(Math.min(...vals))}` : "-";
        },
      },
      {
        id: "latestPriceDate",
        compute: (rows) => {
          const dates = rows.map((r) => r.priceUpdated).filter(Boolean) as string[];
          return dates.sort().at(-1) ?? "-";
        },
      },
    ],
    enrichRows: (rows) =>
      rows.map((gpu) => {
        const g: Record<string, unknown> = { ...gpu, vendor: canonicalHardwareVendor(gpu.vendor) };
        delete g.tflopsPerWatt;
        applyHistoricalLowPrice(g);
        const ratios: [string, string, string, number][] = [
          ["pricePerGb", "priceUSD", "vramGB", 2],
          ["cnyPerGb", "priceCNY", "vramGB", 1],
          ["fp16PerWatt", "fp16TFLOPS", "powerW", 6],
          ["fp32PerWatt", "fp32TFLOPS", "powerW", 6],
          ["fp16PerDollar", "fp16TFLOPS", "priceUSD", 6],
          ["fp16PerCny", "fp16TFLOPS", "priceCNY", 6],
          ["fp32PerCny", "fp32TFLOPS", "priceCNY", 6],
          ["int8PerCny", "int8TOPS", "priceCNY", 6],
          ["bwPerDollar", "bandwidthGBs", "priceUSD", 4],
          ["bwPerCny", "bandwidthGBs", "priceCNY", 4],
          ["fp32PerDollar", "fp32TFLOPS", "priceUSD", 6],
          ["vramPerDollar", "vramGB", "priceUSD", 6],
          ["bwPerWatt", "bandwidthGBs", "powerW", 4],
          ["fp16PjPerFlop", "powerW", "fp16TFLOPS", 6],
          ["fp32PjPerFlop", "powerW", "fp32TFLOPS", 6],
          ["int8PjPerOp", "powerW", "int8TOPS", 6],
        ];
        for (const [key, numeratorKey, denominatorKey, digits] of ratios) {
          const numerator = Number(g[numeratorKey]);
          const denominator = Number(g[denominatorKey]);
          const valid = g[numeratorKey] != null && g[numeratorKey] !== ""
            && g[denominatorKey] != null && g[denominatorKey] !== ""
            && Number.isFinite(numerator) && numerator > 0
            && Number.isFinite(denominator) && denominator > 0;
          g[key] = valid ? Number((numerator / denominator).toFixed(digits)) : null;
        }
        return g;
      }),
    formatCellOverride: gpuFormatCellOverride,
    postInit: gpuPostInit,
  };
}

function gpuHistoricalLowSources(row: Record<string, unknown>): Record<string, unknown>[] {
  return Array.isArray(row.historicalLowSources)
    ? row.historicalLowSources.filter((source): source is Record<string, unknown> => typeof source === "object" && source !== null)
    : [];
}

function gpuHistoricalLowTitle(row: Record<string, unknown>): string {
  const qualifierLabels: Record<string, string> = {
    exact: "明确点价（仍可能是挂牌而非成交）",
    approx: "约数",
    "range-low": "公开区间下限",
    "upper-bound": "公开上限；实际价格低于显示值",
  };
  const qualifier = String(row.historicalLowQualifier ?? "exact");
  const parts = [
    "已见公开记录的最低单卡/单颗买断价；不是当前可成交承诺，也不是闲鱼最低标价。",
    `数值口径：${qualifierLabels[qualifier] ?? qualifier}`,
    `价格时间：${String(row.historicalLowPeriod ?? row.historicalLowDate ?? "未注明")}`,
  ];
  if (row.historicalLowNote) parts.push(String(row.historicalLowNote));
  const sources = gpuHistoricalLowSources(row).map((source) => {
    const kind = source.kind ? `[${String(source.kind)}] ` : "";
    const published = source.publishedAt ? `；发布于 ${String(source.publishedAt)}` : "";
    const quoted = source.quotedPrice ? `；原文价格：${String(source.quotedPrice)}` : "";
    return `${kind}${String(source.label ?? "来源")}${published}${quoted}${source.url ? `\n${String(source.url)}` : ""}`;
  });
  if (sources.length) parts.push(sources.join("\n"));
  if (row.historicalLowCheckedAt) parts.push(`核验日期：${String(row.historicalLowCheckedAt)}`);
  return parts.join("\n\n");
}

function gpuUnlockSources(row: Record<string, unknown>): Record<string, unknown>[] {
  return Array.isArray(row.unlockSources)
    ? row.unlockSources.filter((source): source is Record<string, unknown> => typeof source === "object" && source !== null)
    : [];
}

function gpuUnlockTitle(row: Record<string, unknown>): string {
  const parts = [row.unlockCeiling, row.unlockNotes]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0);
  const sources = gpuUnlockSources(row).map((source) => {
    const kind = source.kind ? `[${String(source.kind)}] ` : "";
    return `${kind}${String(source.label ?? "来源")}${source.url ? `\n${String(source.url)}` : ""}`;
  });
  if (sources.length) parts.push(sources.join("\n"));
  if (row.unlockCheckedAt) parts.push(`核验日期：${String(row.unlockCheckedAt)}`);
  return parts.join("\n\n") || "公开资料不足，尚未核验";
}

function gpuFormatCellOverride(
  row: Record<string, unknown>,
  field: FieldDef,
  stat: HeatStat | null,
): string | null {
  if (field.key === "historicalLowCNY" && isUsableNumber(row.historicalLowCNY)) {
    const price = Number(row.historicalLowCNY);
    const title = gpuHistoricalLowTitle(row);
    const primary = gpuHistoricalLowSources(row)
      .map((source) => sanitizeUrl(source.url))
      .find((url): url is string => Boolean(url));
    const link = primary
      ? `<a href="${escapeAttr(primary)}" target="_blank" rel="noreferrer" class="source-icon" aria-label="查看史低价来源" title="${escapeAttr(title)}">↗</a>`
      : "";
    const qualifier = row.historicalLowQualifier === "upper-bound" ? "<"
      : row.historicalLowQualifier === "approx" ? "≈" : "";
    const display = `${qualifier}¥${formatNumber(price)}`;
    const value = field.heatmap && stat
      ? `<div class="heatmap-container mini" title="${escapeAttr(title)}"><div class="heatmap-bar" style="width:${getHeatmapLengthPercent(price, stat).toFixed(1)}%;background:${getHeatmapColor(getHeatmapPercent(price, stat, field.inverseHeatmap))}"></div><span class="heatmap-value">${escapeHtml(display)}</span></div>`
      : `<span class="price-value" title="${escapeAttr(title)}">${escapeHtml(display)}</span>`;
    return `<div class="historical-low-cell">${value}${link}</div>`;
  }

  const title = gpuUnlockTitle(row);
  if (field.key === "hardwareLimits" && Array.isArray(row.hardwareLimits)) {
    const limits = row.hardwareLimits.map(String).filter(Boolean);
    if (limits.length) {
      return `<span class="hardware-limits" title="${escapeAttr(title)}">${escapeHtml(limits.join("；"))}</span>`;
    }
  }
  if (field.key === "unlockPrototype" && row.unlockPrototype) {
    const primary = gpuUnlockSources(row)
      .map((source) => sanitizeUrl(source.url))
      .find((url): url is string => Boolean(url));
    const link = primary
      ? `<a href="${escapeAttr(primary)}" target="_blank" rel="noreferrer" class="source-icon" aria-label="查看屏蔽原型来源" title="${escapeAttr(title)}">↗</a>`
      : "";
    return `<span class="prototype-cell"><span title="${escapeAttr(title)}">${escapeHtml(String(row.unlockPrototype))}</span>${link}</span>`;
  }
  return null;
}

function modelsConfig(): FlatPageConfig {
  return {
    pageId: "models",
    dataUrl: dataUrl("models.json"),
    fieldsUrl: dataUrl("model-fields.json"),
    ruleEngineOptions: { invalidNumberBehavior: "reject" },
    defaultSortField: "name",
    defaultSortDirection: "asc",
    filters: [
      { selectId: "modalityFilter", key: "multimodal", allLabel: "全部模态" },
      {
        selectId: "statusFilter", key: "verification.status", allLabel: "全部状态",
        labelFn: verificationStatusLabel,
      },
      { selectId: "vendorFilter", key: "vendor", allLabel: "全部厂商" },
    ],
    summaryMetrics: [
      { id: "visibleCount", compute: (rows) => String(rows.length) },
      {
        id: "bestElo",
        compute: (rows) => {
          const verified = rows.filter((r) => (r.verification as Record<string, unknown>)?.status === "verified").length;
          return `${verified}/${rows.length}`;
        },
      },
      {
        id: "bestHumanEval",
        compute: (rows) => {
          const count = rows.filter((r) => {
            const pricing = r.pricing as Record<string, unknown> | undefined;
            const official = pricing?.official as Record<string, unknown> | undefined;
            return official?.in && official?.out;
          }).length;
          return `${count}/${rows.length}`;
        },
      },
    ],
    enrichRows: (rows) =>
      rows.map((m) => {
        const model = { ...m } as Record<string, unknown>;
        const pricing = model.pricing as Record<string, unknown> | undefined;
        if (pricing?.deepseek_official && !pricing.official) {
          pricing.official = pricing.deepseek_official;
        }
        if (!model.pricing) model.pricing = {};
        return model;
      }),
    chooseDefaultVisibleFields: chooseModelDefaultVisibleFields,
    computeFieldCoverage: (field, rows) => {
      let count = 0;
      for (const row of rows) {
        const val = getNestedValue(row, field.key);
        if (val !== null && val !== undefined) count++;
      }
      return { percent: rows.length ? (count / rows.length) * 100 : 0, count };
    },
    extraSearchKeys: ["id", "verification.status"],
    formatCellOverride: (row, field, stat, ctx) => {
      const val = getNestedValue(row, field.key);
      const verified = ctx.isVerified(row, field.key);
      const cls = verified ? "verified-cell" : "unverified-cell";
      const sourceTitle = ctx.getSourceTitle(row);

      if (field.key === "multimodal" && val != null && val !== "") {
        return `<span class="tag multimodal ${cls}" title="${escapeAttr(sourceTitle)}">${escapeHtml(String(val))}</span>`;
      }
      if (field.key === "copilotMultiplier" && val != null && val !== "") {
        return `<span class="${cls}" title="${verified ? escapeAttr(sourceTitle) : "未核验"}">${escapeHtml(String(val))}x</span>`;
      }
      if (field.key === "arenaElo" && field.heatmap && stat && typeof val === "number") {
        const lengthPercent = getHeatmapLengthPercent(val, stat);
        const colorPercent = getHeatmapPercent(val, stat);
        const src = row.arenaEloSource as string | undefined;
        const note = row.arenaEloNote as string | undefined;
        const checkedAt = row.arenaEloCheckedAt as string | undefined;
        let tooltipText = src || (verified ? sourceTitle : "未核验");
        if (note) tooltipText += `\n⚠ ${note}`;
        if (checkedAt) tooltipText += `\n📅 ${checkedAt}`;
        const staleIndicator = note ? " stale" : "";
        const color = getHeatmapColor(colorPercent);
        return `<div class="heatmap-container mini ${cls}${staleIndicator}" title="${escapeAttr(tooltipText)}"><div class="heatmap-bar" style="width:${lengthPercent.toFixed(1)}%;background:${color}"></div><span class="heatmap-value">${escapeHtml(String(val))}</span></div>`;
      }
      return null;
    },
  };
}

const HAND_MODEL_SOURCE = "Paratera 模型目录（手工整理，2026-08-09）";

function mergeHandModelRows(
  models: Record<string, unknown>[],
  handModels: Record<string, unknown>[],
): Record<string, unknown>[] {
  const merged = models.map((model) => ({ ...model }));
  const byIdentity = new Map<string, Record<string, unknown>>();
  for (const model of merged) {
    for (const value of [model.id, model.name]) {
      if (typeof value === "string" && value.trim()) byIdentity.set(normalizeModelIdentity(value), model);
    }
  }

  for (const hand of handModels) {
    const handRow = normalizeHandModel(hand);
    const existing = [hand.modelId, hand.name]
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .map(normalizeModelIdentity)
      .map((key) => byIdentity.get(key))
      .find(Boolean);

    if (existing) {
      mergeHandFields(existing, handRow);
      continue;
    }

    merged.push(handRow);
    for (const value of [handRow.id, handRow.name]) {
      if (typeof value === "string" && value.trim()) byIdentity.set(normalizeModelIdentity(value), handRow);
    }
  }
  return merged;
}

function normalizeModelIdentity(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function normalizeHandModel(hand: Record<string, unknown>): Record<string, unknown> {
  const name = String(hand.name ?? hand.modelId ?? "Unknown model");
  const pricing = (hand.pricing ?? {}) as Record<string, unknown>;
  const tags = Array.isArray(hand.tags) ? hand.tags.filter(Boolean) : [];
  const verifiedFields = [
    "name", "vendor", "contextWindow", "pricing.paratera.in", "pricing.paratera.hit",
    "pricing.paratera.out", "pricing.paratera.cacheOutput", "handDescription", "handUseCases",
    "handModelId", "handRpmTpm", "handPublishedAt", "handTags", "handRawTags",
  ].filter((key) => {
    const value = getNestedValue({
      ...hand,
      vendor: inferHandVendor(name),
      contextWindow: hand.contextLength,
      handDescription: hand.description,
      handUseCases: hand.useCases,
      handModelId: hand.modelId,
      handRpmTpm: hand.rpmTpm,
      handPublishedAt: hand.publishedAt,
      handTags: tags,
      handRawTags: hand.rawTags,
      pricing: { paratera: { in: pricing.input, hit: pricing.hit, out: pricing.output, cacheOutput: pricing.cacheOutput } },
    }, key);
    return value !== undefined && value !== null && value !== "";
  });

  return {
    id: `paratera-${slugifyModelName(String(hand.modelId ?? name))}`,
    name,
    vendor: inferHandVendor(name),
    multimodal: inferHandModality(tags),
    contextWindow: hand.contextLength,
    handDescription: hand.description,
    handUseCases: hand.useCases,
    handModelId: hand.modelId,
    handRpmTpm: hand.rpmTpm,
    handPublishedAt: hand.publishedAt,
    handTags: tags,
    handRawTags: hand.rawTags,
    pricing: {
      paratera: {
        in: pricing.input,
        hit: pricing.hit,
        out: pricing.output,
        cacheOutput: pricing.cacheOutput,
        cacheStorage: pricing.cacheStorage,
      },
    },
    verification: {
      status: "partial",
      checkedAt: "2026-08-09",
      verifiedFields,
      sources: [{ label: HAND_MODEL_SOURCE, url: "" }],
    },
  };
}

const MODEL_ALWAYS_VISIBLE = new Set([
  "name",
  "vendor",
  "multimodal",
  "contextWindow",
]);

const MODEL_DENSE_DEFAULT_FIELDS = new Set([
  "pricing.openrouter.in",
  "pricing.openrouter.hit",
  "pricing.openrouter.out",
  "pricing.official.in",
  "pricing.official.out",
  "pricing.paratera.in",
  "pricing.paratera.hit",
  "pricing.paratera.out",
  "arenaElo",
  "llmStats.codeArena",
  "evals.gpqaDiamond",
  "llmStats.reasoning",
  "llmStats.speed",
  "llmStats.coding",
  "llmStats.math",
  "evals.hle",
  "evals.reportedSweBenchVerified",
  "evals.aime2025",
  "evals.browseComp",
]);

function chooseModelDefaultVisibleFields(
  fields: FieldDef[],
  rows: Record<string, unknown>[],
): string[] {
  return fields
    .filter((field) => {
      if (!field.visible) return false;
      if (MODEL_ALWAYS_VISIBLE.has(field.key)) return true;
      if (!MODEL_DENSE_DEFAULT_FIELDS.has(field.key)) return false;
      const coverage = computeFieldValueCount(field, rows);
      return rows.length > 0 && coverage / rows.length >= 0.16;
    })
    .map((field) => field.key);
}

function computeFieldValueCount(field: FieldDef, rows: Record<string, unknown>[]): number {
  let count = 0;
  for (const row of rows) {
    const value = getNestedValue(row, field.key);
    if (value === null || value === undefined || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    count++;
  }
  return count;
}

function mergeHandFields(existing: Record<string, unknown>, handRow: Record<string, unknown>): void {
  for (const key of [
    "contextWindow", "handDescription", "handUseCases", "handModelId", "handRpmTpm",
    "handPublishedAt", "handTags", "handRawTags",
  ]) {
    if (handRow[key] !== undefined && handRow[key] !== null && handRow[key] !== "") {
      if (existing[key] === undefined || existing[key] === null || existing[key] === "") existing[key] = handRow[key];
    }
  }

  const existingPricing = (existing.pricing ?? {}) as Record<string, unknown>;
  const handPricing = (handRow.pricing ?? {}) as Record<string, unknown>;
  existing.pricing = { ...existingPricing, paratera: handPricing.paratera };

  const existingVerification = (existing.verification ?? {}) as Record<string, unknown>;
  const handVerification = (handRow.verification ?? {}) as Record<string, unknown>;
  existing.verification = {
    ...existingVerification,
    sources: [
      ...(Array.isArray(existingVerification.sources) ? existingVerification.sources : []),
      ...(Array.isArray(handVerification.sources) ? handVerification.sources : []),
    ],
    verifiedFields: [
      ...new Set([
        ...(Array.isArray(existingVerification.verifiedFields) ? existingVerification.verifiedFields : []),
        ...(Array.isArray(handVerification.verifiedFields) ? handVerification.verifiedFields : []),
      ]),
    ],
  };
}

function slugifyModelName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "model";
}

function inferHandVendor(name: string): string {
  if (/^qwen/i.test(name)) return "Qwen";
  if (/^deepseek/i.test(name)) return "DeepSeek";
  if (/^kimi/i.test(name)) return "Moonshot AI";
  if (/^glm/i.test(name)) return "Zhipu AI";
  if (/^doubao|^wanx/i.test(name)) return "ByteDance";
  if (/^intern/i.test(name)) return "Shanghai AI Lab";
  if (/^minimax/i.test(name)) return "MiniMax";
  if (/^ernie/i.test(name)) return "Baidu";
  if (/^paddleocr/i.test(name)) return "Baidu";
  if (/^baichuan/i.test(name)) return "Baichuan";
  return "Paratera catalog";
}

function inferHandModality(tags: string[]): string {
  if (tags.some((tag) => /图像|视频|视觉|全模态|图片|图生|文生/.test(tag))) return "Vision";
  if (tags.some((tag) => /语音|OCR|向量|重排序/.test(tag))) return "Specialized";
  return "Text";
}

function agentToolsConfig(): FlatPageConfig {
  const accessFilters = [
    { value: "all", label: "全部接入" },
    { value: "byok", label: "BYOK" },
    { value: "openai-compatible", label: "OpenAI-compatible" },
    { value: "local-model", label: "本地模型" },
    { value: "mcp", label: "MCP" },
    { value: "background-agent", label: "后台 Agent" },
  ];
  return {
    pageId: "agent-tools",
    dataUrl: dataUrl("agent-tools.json"),
    fieldsUrl: dataUrl("agent-tool-fields.json"),
    ruleEngineOptions: { invalidNumberBehavior: "reject", booleanSupport: true },
    defaultSortField: "name",
    defaultSortDirection: "asc",
    filters: [
      { selectId: "typeFilter", key: "categoryTags", allLabel: "全部类型", flatArrays: true },
      { selectId: "deploymentFilter", key: "deploymentTags", allLabel: "全部形态", flatArrays: true },
      {
        selectId: "accessFilter", key: "_access", allLabel: "全部接入",
        labelFn: (v) => accessFilters.find((a) => a.value === v)?.label ?? v,
      },
      { selectId: "vendorFilter", key: "vendor", allLabel: "全部厂商" },
      {
        selectId: "statusFilter", key: "verification.status", allLabel: "全部状态",
        labelFn: verificationStatusLabel,
      },
    ],
    summaryMetrics: [
      { id: "visibleCount", compute: (rows) => String(rows.length) },
      {
        id: "sourcedCount",
        compute: (rows) => String(rows.filter((r) => {
          const v = r.verification as Record<string, unknown> | undefined;
          return Array.isArray(v?.sources) && (v!.sources as unknown[]).length > 0;
        }).length),
      },
      {
        id: "freeCount",
        compute: (rows) => String(rows.filter((r) => {
          const p = r.pricing as Record<string, unknown> | undefined;
          return p?.freeTier === true;
        }).length),
      },
      {
        id: "openSourceCount",
        compute: (rows) => String(rows.filter((r) => {
          const p = r.pricing as Record<string, unknown> | undefined;
          return p?.openSource === true;
        }).length),
      },
    ],
    formatCellOverride: (row, field, _stat, ctx) => {
      if (field.key !== "name") return null;
      const val = getNestedValue(row, field.key);
      if (val == null || val === "") return null;
      const verified = ctx.isVerified(row, field.key);
      const cls = verified ? "verified-cell" : "unverified-cell";
      const sourceTitle = ctx.getSourceTitle(row);
      const logoUrl = getCompanyLogoUrl(
        getValueAsText(val),
        getNestedValue(row, "logoUrl"),
        getNestedValue(row, "officialUrl"),
      );
      const logoHtml = renderCompanyMark(logoUrl);
      return `<span class="tool-name-cell ${cls}" title="${verified ? escapeAttr(sourceTitle) : "未核验"}">${logoHtml}${escapeHtml(getValueAsText(val))}</span>`;
    },
  };
}

function subscriptionsConfig(): FlatPageConfig {
  return {
    pageId: "subscriptions",
    dataUrl: dataUrl("subscriptions.json"),
    fieldsUrl: dataUrl("subscription-fields.json"),
    ruleEngineOptions: { invalidNumberBehavior: "reject", booleanSupport: true },
    defaultSortField: "category",
    defaultSortDirection: "asc",
    enrichRows: (rows) => rows.map((row) => ({
      ...row,
      _coverageFamilies: [...new Set([
        ...(Array.isArray(row.families) ? row.families : []),
        ...(Array.isArray(row.familiesGuess) ? row.familiesGuess : []),
      ])],
    })),
    filters: [
      { selectId: "categoryFilter", key: "category", allLabel: "全部类别" },
      { selectId: "vendorFilter", key: "vendor", allLabel: "全部厂商" },
      { selectId: "billingFilter", key: "billing", allLabel: "全部计费", flatArrays: true },
      {
        selectId: "familyFilter", key: "_coverageFamilies", allLabel: "全部模型家族（含待核）", flatArrays: true,
        labelFn: (value) => SUBSCRIPTION_FAMILIES.find(([key]) => key === value)?.[1] ?? value,
      },
      { selectId: "verifiedFilter", key: "verified", allLabel: "全部核实状态" },
    ],
    summaryMetrics: [
      { id: "visibleCount", compute: (rows) => String(rows.length) },
      {
        id: "freeCount",
        compute: (rows) => String(rows.filter((r) => {
          const b = r.billing;
          return Array.isArray(b) && (b as unknown[]).includes("免费");
        }).length),
      },
      {
        id: "vendorCount",
        compute: (rows) => String(new Set(rows.map((r) => String(r.vendor ?? ""))).size),
      },
      {
        id: "familyCount",
        compute: (rows) => {
          const set = new Set<string>();
          for (const r of rows) {
            for (const f of [r.families, r.familiesGuess]) {
              if (Array.isArray(f)) for (const v of f as unknown[]) set.add(String(v));
            }
          }
          return String(set.size);
        },
      },
    ],
  };
}

const KNOWN_VENDOR_LOGOS: Record<string, string> = {
  nvidia: "https://www.nvidia.com/favicon.ico",
  amd: "https://www.amd.com/favicon.ico",
  intel: "https://www.intel.com/favicon.ico",
  apple: "https://www.apple.com/favicon.ico",
  google: "https://www.google.com/favicon.ico",
  huawei: "https://consumer.huawei.com/favicon.ico",
  cambricon: "https://www.cambricon.com/favicon.ico",
  moorethreads: "https://www.mthreads.com/favicon.ico",
  bitmain: "https://www.bitmain.com/favicon.ico",
  xilinx: "https://www.xilinx.com/favicon.ico",
  openai: "https://openai.com/favicon.ico",
  anthropic: "https://www.anthropic.com/favicon.ico",
  deepseek: "https://www.deepseek.com/favicon.ico",
  "moonshot-ai": "https://www.moonshot.cn/favicon.ico",
  "zhipu-ai": "https://z.ai/favicon.ico",
  alibaba: "https://www.alibabacloud.com/favicon.ico",
  github: "https://github.com/favicon.ico",
};

function companySlug(value: string): string {
  return value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function getFaviconUrl(url: unknown): string {
  try {
    const parsed = new URL(String(url));
    if (!["http:", "https:"].includes(parsed.protocol)) return "";
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=64`;
  } catch {
    return "";
  }
}

function getCompanyLogoUrl(name: string, explicitUrl?: unknown, officialUrl?: unknown): string {
  const explicit = sanitizeUrl(explicitUrl);
  if (explicit) return explicit;
  const hardwareIcon = hardwareVendorIcon(name);
  if (hardwareIcon) return hardwareIcon;
  const known = KNOWN_VENDOR_LOGOS[companySlug(name)];
  if (known) return known;
  return getFaviconUrl(officialUrl);
}

function renderCompanyMark(imageUrl: string, fallback = ""): string {
  if (!imageUrl) {
    return fallback
      ? `<span class="company-mark company-mark-fallback" aria-hidden="true">${escapeHtml(fallback)}</span>`
      : "";
  }
  return `<span class="company-mark" aria-hidden="true"><img class="tool-logo" src="${escapeAttr(imageUrl)}" alt="" loading="lazy" onerror="this.closest('.company-mark')?.remove()"></span>`;
}

// ---- Verification label helper ----
function verificationStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    verified: "已核验", partial: "部分核验", generated: "生成/待核验",
    unverified: "未核验", unknown: "未知",
  };
  return labels[status] ?? status;
}

// ---- Cell context ----
function getCellContext(): CellContext {
  return {
    isVerified: (row, key) => {
      const v = row.verification as Record<string, unknown> | undefined;
      return Array.isArray(v?.verifiedFields) && (v!.verifiedFields as string[]).includes(key);
    },
    getSourceTitle: (row) => {
      const v = row.verification as Record<string, unknown> | undefined;
      const sources = v?.sources as Array<{ label?: string; url?: string }> | undefined;
      if (!Array.isArray(sources) || !sources.length) return "";
      return sources.map((s) => s.label ?? "").join(" / ");
    },
    vendorLinks: state.vendorLinks,
  };
}

// ---- Filtering ----
function getFilteredRows(ruleGroups = state.ruleGroups): Record<string, unknown>[] {
  const cfg = state.config!;
  const fields = state.fieldDefs;
  const searchFields: FieldDef[] = [
    ...fields,
    ...(cfg.extraSearchKeys ?? []).map((k) => ({ key: k, label: k, type: "text" as const, visible: false })),
  ];

  let rows = state.allRows.filter((r) => matchesGlobalSearch(r, state.globalSearch, searchFields, getNestedValue));
  rows = rows.filter((r) => cfg.enableRuleGroups
    ? matchesRuleGroups(r, ruleGroups, fields, cfg.ruleEngineOptions)
    : matchesRules(r, state.rules, fields, cfg.ruleEngineOptions));

  // Apply dropdown filters
  for (const filter of cfg.filters) {
    const select = q<HTMLSelectElement>(filter.selectId);
    if (!select) continue;
    const value = select.value;
    if (value === "all") continue;

    if (filter.key === "_access") {
      rows = rows.filter((r) => matchAccessFilter(r, value));
    } else if (filter.flatArrays) {
      rows = rows.filter((r) => matchesArrayFilter(
        getNestedValue(r, filter.key) as string[] | undefined, value,
      ));
    } else {
      rows = rows.filter((r) => String(getNestedValue(r, filter.key) ?? "").toLowerCase() === value.toLowerCase());
    }
  }

  return rows;
}

function matchAccessFilter(row: Record<string, unknown>, value: string): boolean {
  const access = row.access as Record<string, unknown> | undefined;
  const integrations = row.integrations as Record<string, unknown> | undefined;
  const capabilities = row.capabilities as Record<string, unknown> | undefined;
  switch (value) {
    case "byok": return access?.byok === true;
    case "openai-compatible": return access?.openAICompatible === true;
    case "local-model": return access?.localModel === true;
    case "mcp": return integrations?.mcp === true;
    case "background-agent": return capabilities?.backgroundAgent === true;
    default: return true;
  }
}

// ---- Sorting ----
function sortRows(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  const field = state.fieldDefs.find((f) => f.key === state.sortField);
  return [...rows].sort((a, b) => {
    const va = getNestedValue(a, state.sortField);
    const vb = getNestedValue(b, state.sortField);
    const aMissing = isMissingSortValue(va);
    const bMissing = isMissingSortValue(vb);
    if (aMissing || bMissing) {
      if (aMissing !== bMissing) return aMissing ? 1 : -1;
      return compareTieBreakers(a, b);
    }
    const result = compareValues(va, vb, field);
    if (result !== 0) return state.sortDirection === "asc" ? result : -result;
    return compareTieBreakers(a, b);
  });
}

function isMissingSortValue(value: unknown): boolean {
  return value === null
    || value === undefined
    || value === ""
    || (typeof value === "number" && Number.isNaN(value));
}

function compareValues(a: unknown, b: unknown, field?: FieldDef): number {
  if (field?.type === "number") {
    const na = Number(a);
    const nb = Number(b);
    if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
  }
  if (field?.type === "date") {
    const ta = new Date(String(a)).getTime();
    const tb = new Date(String(b)).getTime();
    if (!isNaN(ta) && !isNaN(tb)) return ta - tb;
  }
  // contextWindow special case: parse K/M/B suffixes
  if (field?.key === "contextWindow") {
    const pa = parseTokenCount(String(a));
    const pb = parseTokenCount(String(b));
    if (pa !== null && pb !== null) return pa - pb;
  }
  return sortCollator.compare(String(a), String(b));
}

function compareTieBreakers(a: Record<string, unknown>, b: Record<string, unknown>): number {
  return sortCollator.compare(
    String(a.name ?? a.model ?? a.id ?? ""),
    String(b.name ?? b.model ?? b.id ?? ""),
  );
}

function parseTokenCount(s: string): number | null {
  const m = s.trim().match(/^(\d+(?:\.\d+)?)([KMB])?$/i);
  if (!m) return null;
  const mult: Record<string, number> = { K: 1_000, M: 1_000_000, B: 1_000_000_000 };
  return Number(m[1]) * (mult[m[2]?.toUpperCase()] ?? 1);
}

// ---- Rendering ----
function render() {
  const filtered = getFilteredRows();
  const sorted = sortRows(filtered);
  const activeFields = state.fieldDefs.filter((f) => state.visibleColumns.has(f.key));

  renderSummary(filtered);
  updateRuleGroupCounts();
  renderTable(sorted, activeFields);
  if (state.config?.pageId === "subscriptions") {
    document.dispatchEvent(new CustomEvent("subscriptions:selection", {
      detail: { rows: filtered, allRows: state.allRows },
    }));
  }
}

function updateRuleGroupCounts() {
  if (!state.config?.enableRuleGroups) return;
  document.querySelectorAll<HTMLElement>("[data-rule-group-count]").forEach((element) => {
    const group = state.ruleGroups[Number(element.dataset.ruleGroupCount)];
    if (!group?.some((rule) => rule.value.trim())) {
      element.textContent = "";
      return;
    }
    element.textContent = `命中 ${getFilteredRows([group]).length}`;
  });
}

function renderSummary(rows: Record<string, unknown>[]) {
  const cfg = state.config!;
  for (const metric of cfg.summaryMetrics) {
    const el = q(metric.id);
    if (el) el.textContent = metric.compute(rows, state.allRows);
  }
}

function renderTable(rows: Record<string, unknown>[], activeFields: FieldDef[]) {
  const thead = q("tableHead");
  const tbody = q("tableBody");
  if (!thead || !tbody) return;

  const stats = computeColumnStats(rows, activeFields);
  const ctx = getCellContext();

  // Header
  thead.innerHTML = `<tr>${activeFields
    .map((field) => {
      const mark = state.sortField === field.key
        ? (state.sortDirection === "asc" ? " ↑" : " ↓") : "";
      const source = field.source
        ? ` <a href="${escapeAttr(field.source)}" target="_blank" class="source-icon" title="查看字段来源">🔗</a>` : "";
      return `<th><button type="button" data-sort="${escapeAttr(field.key)}" title="${escapeAttr(field.description ?? field.label)}">${escapeHtml(field.label)}${mark}</button>${source}</th>`;
    })
    .join("")}</tr>`;

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="${activeFields.length || 1}" class="muted" style="text-align:center;padding:24px">没有匹配的记录。</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((row) => `<tr>${activeFields
      .map((field) => `<td>${formatCell(row, field, stats[field.key] ?? null, ctx)}</td>`)
      .join("")}</tr>`)
    .join("");

  // Bind sort buttons
  thead.querySelectorAll<HTMLElement>("[data-sort]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const field = btn.dataset.sort!;
      if (state.sortField === field) {
        state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
      } else {
        state.sortField = field;
        state.sortDirection = "desc";
      }
      const sortSelect = q<HTMLSelectElement>("sortField");
      if (sortSelect) sortSelect.value = state.sortField;
      const dirBtn = q("sortDirectionButton");
      if (dirBtn) dirBtn.textContent = state.sortDirection === "asc" ? "升序" : "降序";
      render();
    });
  });
}

// ---- Cell formatting ----
function formatCell(
  row: Record<string, unknown>,
  field: FieldDef,
  stat: HeatStat | null,
  ctx: CellContext,
): string {
  const val = getNestedValue(row, field.key);
  const verified = ctx.isVerified(row, field.key);
  const sourceTitle = ctx.getSourceTitle(row);
  const cls = verified ? "verified-cell" : "unverified-cell";

  // Page-specific override first
  if (state.config!.formatCellOverride) {
    const result = state.config!.formatCellOverride(row, field, stat, ctx);
    if (result !== null) return result;
  }

  if (val === null || val === undefined || val === "") {
    const unsupported = Array.isArray(row.unsupportedComputeFields)
      && row.unsupportedComputeFields.includes(field.key);
    if (unsupported) {
      const title = `无原生硬件支持，不代表无法运行相应量化模型${sourceTitle ? `；${sourceTitle}` : ""}`;
      return `<span class="unsupported-cell ${cls}" title="${escapeAttr(title)}">×</span>`;
    }
    return `<span class="unverified-cell" title="厂商未公布或尚未核验">—</span>`;
  }

  // Vendor with link
  if (field.key === "vendor") {
    const link = ctx.vendorLinks[String(val)] ?? getHardwareVendor(val)?.url;
    const mark = renderCompanyMark(getCompanyLogoUrl(String(val), "", link), String(val).slice(0, 1));
    return link
      ? `<a href="${escapeAttr(link)}" target="_blank" class="vendor-link company-cell ${cls}" title="${escapeAttr(sourceTitle || "前往官网")}">${mark}${escapeHtml(String(val))}</a>`
      : `<span class="company-cell ${cls}" title="${escapeAttr(sourceTitle)}">${mark}${escapeHtml(String(val))}</span>`;
  }

  // URL type
  if (field.type === "url") {
    const safeUrl = sanitizeUrl(val);
    if (!safeUrl) return `<span class="unverified-cell">-</span>`;
    return `<a href="${escapeAttr(safeUrl)}" target="_blank" class="source-link ${cls}" title="${escapeAttr(sourceTitle)}">打开</a>`;
  }

  // Boolean type
  if (field.type === "boolean") {
    const boolClass = Boolean(val) ? "bool-yes" : "bool-no";
    const text = Boolean(val) ? "是" : "否";
    return `<span class="tag group-boolean ${boolClass} ${cls}" title="${escapeAttr(sourceTitle)}">${text}</span>`;
  }

  // Tag list type
  if (field.type === "tag-list") {
    const arr = Array.isArray(val) ? val.filter(Boolean) : [val];
    if (!arr.length) return `<span class="unverified-cell">-</span>`;
    const group = field.tagGroup ?? "generic";
    return `<div class="tag-list">${arr.map((v) =>
      `<span class="tag group-${group} ${getToneClass(String(v), group)} ${cls}" title="${escapeAttr(sourceTitle)}">${escapeHtml(String(v))}</span>`,
    ).join("")}</div>`;
  }

  // Pricing plans type
  if (field.type === "pricing-plans") {
    const plans = Array.isArray(val) ? val : [];
    if (!plans.length) return `<span class="unverified-cell">-</span>`;
    return `<div class="plan-stack ${cls}" title="${escapeAttr(sourceTitle)}">${plans.map((plan: Record<string, unknown>) => {
      const name = escapeHtml(String(plan.name ?? "Plan"));
      const price = formatPlanPrice(plan);
      const note = plan.note ? `<span class="plan-note">${escapeHtml(String(plan.note))}</span>` : "";
      return `<div class="plan-row"><span class="plan-name">${name}</span><span class="plan-price">${price}</span></div>${note}`;
    }).join("")}</div>`;
  }

  // Heatmap (number or date)
  if (shouldHeatmapField(field) && stat) {
    let heatmapNum: number | null = null;
    if (field.type === "date" && val && !isNaN(new Date(String(val)).getTime())) {
      heatmapNum = new Date(String(val)).getTime();
    } else if (isUsableNumber(val)) {
      heatmapNum = Number(val);
    }
    if (heatmapNum !== null) {
      const colorPercent = getHeatmapPercent(heatmapNum, stat, field.inverseHeatmap);
      const lengthPercent = getHeatmapLengthPercent(heatmapNum, stat);
      const color = getHeatmapColor(colorPercent);
      let displayStr: string;
      if (field.type === "date") displayStr = String(val);
      else if (field.key.includes("USD") || field.key === "msrpUSD") displayStr = `$${formatNumber(heatmapNum)}`;
      else if (field.key === "priceCNY") displayStr = `¥${formatNumber(heatmapNum)}`;
      else if (field.key === "pricePerGb") displayStr = `$${heatmapNum.toFixed(2)}`;
      else if (field.key === "cnyPerGb") displayStr = `¥${heatmapNum.toFixed(1)}`;
      else if (field.derived) displayStr = heatmapNum < 1 ? heatmapNum.toFixed(4) : heatmapNum.toFixed(3);
      else if (field.displayPrefix) displayStr = `${field.displayPrefix}${formatNumber(heatmapNum)}`;
      else displayStr = formatNumber(heatmapNum);
      const estimated = Array.isArray(row.derivedComputeFields) && row.derivedComputeFields.includes(field.key);
      if (estimated) displayStr = `≈${displayStr}`;
      const title = estimated
        ? `按同架构或同源精度倍率推算，非厂商逐项公布${sourceTitle ? `；${sourceTitle}` : ""}`
        : verified ? sourceTitle || "已核验" : "未核验";
      return `<div class="heatmap-container mini ${cls}" title="${escapeAttr(title)}"><div class="heatmap-bar" style="width:${lengthPercent.toFixed(1)}%;background:${color}"></div><span class="heatmap-value">${escapeHtml(displayStr)}</span></div>`;
    }
  }

  // Number type
  if (field.type === "number") {
    const estimated = Array.isArray(row.derivedComputeFields) && row.derivedComputeFields.includes(field.key);
    const prefix = estimated ? "≈" : "";
    const title = estimated ? "按同架构或同源精度倍率推算，非厂商逐项公布" : verified ? sourceTitle : "未核验";
    if (typeof val === "number") return `<span class="${cls}" title="${escapeAttr(title)}">${prefix}${formatNumber(val)}</span>`;
    return `<span class="${cls}" title="${escapeAttr(title)}">${prefix}${escapeHtml(String(val))}</span>`;
  }

  // Default: text
  return `<span class="${cls}" title="${verified ? escapeAttr(sourceTitle) : "未核验"}">${escapeHtml(getValueAsText(val))}</span>`;
}

function formatPlanPrice(plan: Record<string, unknown>): string {
  if (plan.pricingUrl) {
    return `<a href="${escapeAttr(String(plan.pricingUrl))}" target="_blank" class="source-link">价格页 ↗</a>`;
  }
  if (plan.priceLabel) return escapeHtml(String(plan.priceLabel));
  if (typeof plan.priceUSD === "number") {
    const period = plan.period ? ` / ${escapeHtml(String(plan.period))}` : "";
    return `$${formatNumber(plan.priceUSD)}${period}`;
  }
  return "Custom";
}

// ---- Filter dropdowns ----
function renderFilterDropdowns() {
  const cfg = state.config!;
  for (const filter of cfg.filters) {
    const select = q<HTMLSelectElement>(filter.selectId);
    if (!select) continue;

    let values: string[];
    if (filter.key === "_access") {
      values = ["byok", "openai-compatible", "local-model", "mcp", "background-agent"];
    } else {
      values = uniqueValues(state.allRows, filter.key, { flatArrays: filter.flatArrays ?? false });
    }

    const labelFn = filter.labelFn ?? ((v: string) => v);
    select.innerHTML = `<option value="all">${filter.allLabel}</option>${
      values.map((v) => `<option value="${escapeAttr(v)}">${escapeHtml(labelFn(v))}</option>`).join("")
    }`;
  }

  // Sort field dropdown
  const sortSelect = q<HTMLSelectElement>("sortField");
  if (sortSelect) {
    sortSelect.innerHTML = state.fieldDefs
      .map((f) => `<option value="${escapeAttr(f.key)}">${escapeHtml(f.label)}</option>`)
      .join("");
    sortSelect.value = state.sortField;
  }

  // Direction button
  const dirBtn = q("sortDirectionButton");
  if (dirBtn) dirBtn.textContent = state.sortDirection === "asc" ? "升序" : "降序";
}

// ---- Column picker ----
function renderColumnPickerUI() {
  const container = q("columnPicker");
  if (!container) return;

  const cfg = state.config!;
  const items: ColumnPickerItem[] = state.fieldDefs.map((field) => {
    const item: ColumnPickerItem = { key: field.key, label: field.label };
    if (cfg.computeFieldCoverage) {
      const cov = cfg.computeFieldCoverage(field, state.allRows);
      if (cov) {
        item.coveragePercent = cov.percent;
        item.countLabel = `${cov.count}`;
        item.coverageColor = getHeatmapColor(cov.percent);
      }
    }
    return item;
  });

  renderColumnPicker(container, items, state.visibleColumns, {
    onSelectionChanged: (selected) => {
      state.visibleColumns = selected.size === 0 ? new Set(state.defaultVisible) : selected;
      renderColumnPickerUI();
      render();
    },
  });
  syncPickerState();
}

function syncPickerState() {
  const btn = q("toggleColumnsButton");
  if (btn) {
    syncColumnPickerState(btn, state.visibleColumns.size, state.fieldDefs.length);
  }
}

// ---- Rules UI ----
function renderRulesUI() {
  const container = q("filterRules");
  if (!container) return;
  if (state.config?.enableRuleGroups) {
    renderRuleGroups(container, state.ruleGroups, state.fieldDefs, {
      text: state.ruleText,
      error: state.ruleTextError,
    }, {
      onRulesChanged: (groups, redraw) => {
        state.ruleGroups = groups;
        state.ruleText = serializeRuleGroups(groups);
        const textInput = q<HTMLTextAreaElement>("ruleTextInput");
        if (textInput && document.activeElement !== textInput) textInput.value = state.ruleText;
        state.ruleTextError = "";
        const errorElement = document.querySelector<HTMLElement>("[data-rule-text-error]");
        if (errorElement) {
          errorElement.hidden = true;
          errorElement.textContent = "";
        }
        if (redraw) renderRulesUI();
        render();
      },
      onApplyText: (text) => {
        try {
          const groups = parseRuleText(text, state.fieldDefs);
          state.ruleGroups = groups;
          state.ruleText = serializeRuleGroups(groups);
          state.ruleTextError = "";
        } catch (error) {
          state.ruleText = text;
          state.ruleTextError = error instanceof Error ? error.message : String(error);
        }
        renderRulesUI();
        render();
      },
    });
    return;
  }
  renderRules(container, state.rules, state.fieldDefs, {
    onRulesChanged: () => render(),
  });
}

// ---- Events ----
function bindEvents() {
  const cfg = state.config!;

  q<HTMLInputElement>("globalSearch")?.addEventListener("input", (e) => {
    state.globalSearch = (e.target as HTMLInputElement).value.trim().toLowerCase();
    render();
  });

  for (const filter of cfg.filters) {
    q<HTMLSelectElement>(filter.selectId)?.addEventListener("change", () => render());
  }

  q<HTMLSelectElement>("sortField")?.addEventListener("change", (e) => {
    state.sortField = (e.target as HTMLSelectElement).value;
    render();
  });

  q("sortDirectionButton")?.addEventListener("click", () => {
    state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
    const btn = q("sortDirectionButton");
    if (btn) btn.textContent = state.sortDirection === "asc" ? "升序" : "降序";
    render();
  });

  q("resetFiltersButton")?.addEventListener("click", () => {
    state.globalSearch = "";
    state.rules = [];
    state.ruleGroups = [];
    state.ruleText = "";
    state.ruleTextError = "";
    const search = q<HTMLInputElement>("globalSearch");
    if (search) search.value = "";
    for (const filter of cfg.filters) {
      const select = q<HTMLSelectElement>(filter.selectId);
      if (select) select.value = "all";
    }
    renderRulesUI();
    render();
  });

  q("addRuleButton")?.addEventListener("click", () => {
    const defaultField = state.fieldDefs.find((f) => f.type === "number")?.key
      ?? state.fieldDefs[0]?.key ?? "name";
    if (cfg.enableRuleGroups) {
      state.ruleGroups.push([{ field: defaultField, op: ">=", value: "" }]);
      state.ruleText = serializeRuleGroups(state.ruleGroups);
      state.ruleTextError = "";
      renderRulesUI();
      render();
      return;
    }
    state.rules.push({ field: defaultField, op: ">=", value: "" });
    renderRulesUI();
    render();
  });

  q("compactToggleButton")?.addEventListener("click", () => {
    state.compact = !state.compact;
    const table = q("gpuTable");
    if (table) table.classList.toggle("compact", state.compact);
    const btn = q("compactToggleButton");
    if (btn) btn.textContent = state.compact ? "标准模式" : "紧凑模式";
  });

  q("toggleColumnsButton")?.addEventListener("click", () => {
    const picker = q("columnPicker");
    if (picker) picker.hidden = !picker.hidden;
  });

  q("exportCsvButton")?.addEventListener("click", () => exportCsv());
}

// ---- CSV export ----
function exportCsv() {
  const activeFields = state.fieldDefs.filter((f) => state.visibleColumns.has(f.key));
  const rows = sortRows(getFilteredRows());
  const header = activeFields.map((f) => f.label);
  const body = rows.map((row) =>
    activeFields.map((f) => {
      const val = getNestedValue(row, f.key);
      return getValueAsText(val);
    }),
  );
  const csv = buildCsv(header, body);
  downloadBlob(`${state.config!.pageId}-table.csv`, csv);
}

// Boot
init();
