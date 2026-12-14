#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const GPU_FILE = new URL("../data/gpus.json", import.meta.url);
const CACHE_FILE = new URL("../.cache/gpu-models.csv", import.meta.url);
const DATASET_URL = "https://getdeploying.com/dataset/gpu-models/gpu-models.csv";
const DATASET_PAGE = "https://getdeploying.com/dataset/gpu-models";
const CHECKED_AT = new Date().toISOString().slice(0, 10);
const offline = process.argv.includes("--offline");
const dryRun = process.argv.includes("--dry-run");

const FIELDS = [
  "fp64TFLOPS", "fp64SparseTFLOPS", "fp32TFLOPS", "fp32SparseTFLOPS",
  "tf32TFLOPS", "tf32SparseTFLOPS", "fp16TFLOPS", "fp16SparseTFLOPS",
  "bf16TFLOPS", "bf16SparseTFLOPS", "fp8TFLOPS", "fp8SparseTFLOPS",
  "fp4TFLOPS", "fp4SparseTFLOPS", "int8TOPS", "int8SparseTOPS",
];
const PRECISION_FIELDS = {
  FP64: ["fp64TFLOPS"], FP32: ["fp32TFLOPS"], TF32: ["tf32TFLOPS", "tf32SparseTFLOPS"],
  FP16: ["fp16TFLOPS", "fp16SparseTFLOPS"], BF16: ["bf16TFLOPS", "bf16SparseTFLOPS"],
  FP8: ["fp8TFLOPS", "fp8SparseTFLOPS"], FP4: ["fp4TFLOPS", "fp4SparseTFLOPS"],
  INT8: ["int8TOPS", "int8SparseTOPS"],
};
const EXTERNAL_VALUES = {
  fp64TFLOPS: "fp64_dense_tflops", fp32TFLOPS: "fp32_dense_tflops",
  fp16TFLOPS: "fp16_dense_tflops", fp16SparseTFLOPS: "fp16_sparse_tflops",
  fp8TFLOPS: "fp8_dense_tflops", fp8SparseTFLOPS: "fp8_sparse_tflops",
  fp4TFLOPS: "fp4_dense_tflops", fp4SparseTFLOPS: "fp4_sparse_tflops",
  int8TOPS: "int8_dense_tops", int8SparseTOPS: "int8_sparse_tops",
};

const EXTERNAL_ALIASES = {
  "amd-instinct-mi210": "amd-mi210", "amd-instinct-mi250": "amd-mi250",
  "amd-instinct-mi300x": "amd-mi300x", "amd-instinct-mi325x": "amd-mi325x",
  "amd-rx-9060-xt-8gb": "amd-rx-9060-xt",
  "nvidia-b100-sxm": "nvidia-b100", "nvidia-b200-sxm": "nvidia-b200", "nvidia-b300-sxm": "nvidia-b300",
  "nvidia-h200-sxm": "nvidia-h200", "nvidia-h100-sxm-80gb": "nvidia-h100",
  "nvidia-a100-sxm4-80gb": "nvidia-a100", "nvidia-a100-sxm4-40gb": "nvidia-a100",
  "nvidia-a100-pcie-80gb": "nvidia-a100", "nvidia-a100-pcie-40gb": "nvidia-a100",
  "nvidia-a800-sxm-80gb": "nvidia-a100",
  "nvidia-v100-sxm2-32gb": "nvidia-v100", "nvidia-p100-pcie-16gb": "nvidia-p100",
  "nvidia-tesla-p4": "nvidia-p4", "nvidia-tesla-p40": "nvidia-p40",
  "nvidia-rtx-5090": "nvidia-rtx-5090", "nvidia-rtx-5080": "nvidia-rtx-5080",
  "nvidia-rtx-5070-ti": "nvidia-rtx-5070-ti", "nvidia-rtx-5070": "nvidia-rtx-5070",
  "nvidia-rtx-5060-ti-16gb": "nvidia-rtx-5060-ti", "nvidia-rtx-5060-ti-8gb": "nvidia-rtx-5060-ti",
  "nvidia-rtx-5060": "nvidia-rtx-5060", "nvidia-rtx-4090": "nvidia-rtx-4090",
  "nvidia-rtx-4080": "nvidia-rtx-4080", "nvidia-rtx-4070-ti-super": "nvidia-rtx-4070-ti-super",
  "nvidia-rtx-4070-ti": "nvidia-rtx-4070-ti", "nvidia-rtx-4070": "nvidia-rtx-4070",
  "nvidia-rtx-4060-ti-16gb": "nvidia-rtx-4060-ti", "nvidia-rtx-4060-ti-8gb": "nvidia-rtx-4060-ti",
  "nvidia-rtx-4060": "nvidia-rtx-4060", "nvidia-rtx-3090-ti": "nvidia-rtx-3090-ti",
  "nvidia-rtx-3090": "nvidia-rtx-3090", "nvidia-rtx-3080-ti": "nvidia-rtx-3080-ti",
  "nvidia-rtx-3080-10gb": "nvidia-rtx-3080", "nvidia-rtx-3070-ti": "nvidia-rtx-3070-ti",
  "nvidia-rtx-3070": "nvidia-rtx-3070", "nvidia-rtx-3060-ti": "nvidia-rtx-3060-ti",
  "nvidia-rtx-3060-12gb": "nvidia-rtx-3060", "nvidia-rtx-3050": "nvidia-rtx-3050",
  "nvidia-rtx-2080-ti": "nvidia-rtx-2080-ti", "nvidia-rtx-2080": "nvidia-rtx-2080",
  "nvidia-rtx-2070": "nvidia-rtx-2070", "nvidia-rtx-2060-super": "nvidia-rtx-2060-super",
  "nvidia-rtx-2060": "nvidia-rtx-2060", "nvidia-rtx-6000-ada": "nvidia-rtx-6000-ada",
  "nvidia-rtx-5000-ada": "nvidia-rtx-5000-ada", "nvidia-rtx-4000-ada": "nvidia-rtx-4000-ada",
  "nvidia-rtx-2000-ada": "nvidia-rtx-2000-ada", "nvidia-rtx-pro-6000-blackwell": "nvidia-rtx-pro-6000",
  "nvidia-rtx-a6000": "nvidia-a6000", "nvidia-rtx-a5000": "nvidia-a5000",
  "nvidia-rtx-a4500": "nvidia-a4500", "nvidia-rtx-a4000": "nvidia-a4000",
  "nvidia-rtx-a2000": "nvidia-a2000", "nvidia-quadro-rtx-6000": "nvidia-rtx-6000",
  "nvidia-quadro-p6000": "nvidia-p6000", "nvidia-gtx-1080-ti": "nvidia-gtx-1080-ti",
  "nvidia-gtx-1080": "nvidia-gtx-1080", "nvidia-gtx-1070-ti": "nvidia-gtx-1070-ti",
  "nvidia-gtx-1070": "nvidia-gtx-1070", "nvidia-gtx-1060-6gb": "nvidia-gtx-1060",
  "nvidia-gtx-1050-ti": "nvidia-gtx-1050-ti", "nvidia-gtx-1660-ti": "nvidia-gtx-1660-ti",
  "nvidia-gtx-1660-super": "nvidia-gtx-1660-super", "nvidia-gtx-1660": "nvidia-gtx-1660",
  "nvidia-gtx-1650": "nvidia-gtx-1650", "intel-gaudi-2": "intel-gaudi2",
};

const H100_SOURCE = "https://www.nvidia.com/en-us/data-center/h100/";
const H200_SOURCE = "https://www.nvidia.com/en-us/data-center/h200/";
const CURATED = {
  "nvidia-h100-pcie-80gb": {
    source: "https://resources.nvidia.com/en-us-gpu-resources/h100-datasheet-24306",
    values: { fp64TFLOPS: 26, fp32TFLOPS: 51, tf32TFLOPS: 378.25, tf32SparseTFLOPS: 756.5, fp16TFLOPS: 756.5, fp16SparseTFLOPS: 1513, bf16TFLOPS: 756.5, bf16SparseTFLOPS: 1513, fp8TFLOPS: 1513, fp8SparseTFLOPS: 3026, int8TOPS: 1513, int8SparseTOPS: 3026 },
  },
  "nvidia-h100-nvl-94gb": {
    source: H100_SOURCE,
    values: { fp64TFLOPS: 30, fp32TFLOPS: 60, tf32TFLOPS: 417.5, tf32SparseTFLOPS: 835, fp16TFLOPS: 835.5, fp16SparseTFLOPS: 1671, bf16TFLOPS: 835.5, bf16SparseTFLOPS: 1671, fp8TFLOPS: 1670.5, fp8SparseTFLOPS: 3341, int8TOPS: 1670.5, int8SparseTOPS: 3341 },
  },
  "nvidia-h200-nvl-141gb": {
    source: H200_SOURCE,
    values: { fp64TFLOPS: 30, fp32TFLOPS: 60, tf32TFLOPS: 417.5, tf32SparseTFLOPS: 835, fp16TFLOPS: 835.5, fp16SparseTFLOPS: 1671, bf16TFLOPS: 835.5, bf16SparseTFLOPS: 1671, fp8TFLOPS: 1670.5, fp8SparseTFLOPS: 3341, int8TOPS: 1670.5, int8SparseTOPS: 3341 },
  },
  "nvidia-v100s-pcie-32gb": {
    source: "https://images.nvidia.com/content/technologies/volta/pdf/volta-v100-datasheet-update-us-1165301-r5.pdf",
    values: { fp64TFLOPS: 8.2, fp32TFLOPS: 16.4, fp16TFLOPS: 130 },
  },
  "nvidia-drive-pg199-prod": {
    source: "https://www.techpowerup.com/gpu-specs/drive-pg199-prod.c3967",
    label: "TechPowerUp DRIVE PG199 PROD 规格（第三方）",
    values: { fp64TFLOPS: 7.74144, fp32TFLOPS: 15.48288 },
  },
  "nvidia-quadro-gp100": {
    source: "https://www.nvidia.com/content/dam/en-zz/Solutions/design-visualization/productspage/quadro/quadro-desktop/quadro-pascal-gp100-data-sheet-us-nv-704562-r1.pdf",
    values: { fp64TFLOPS: 5.2, fp32TFLOPS: 10.3, fp16TFLOPS: 20.7 },
  },
  "amd-instinct-mi300a": {
    source: "https://www.amd.com/en/products/accelerators/instinct/mi300/mi300a.html",
    values: { fp64TFLOPS: 61.3, fp32TFLOPS: 122.6, tf32TFLOPS: 490.3, tf32SparseTFLOPS: 980.6, fp16TFLOPS: 980.6, fp16SparseTFLOPS: 1961.2, bf16TFLOPS: 980.6, bf16SparseTFLOPS: 1961.2, fp8TFLOPS: 1961.2, fp8SparseTFLOPS: 3922.3, int8TOPS: 1961.2, int8SparseTOPS: 3922.3 },
  },
  "intel-gaudi-2": {
    source: "https://www.intel.com/content/www/us/en/content-details/839363/intel-gaudi-2-ai-accelerators-white-paper.html",
    values: { fp16TFLOPS: 432, bf16TFLOPS: 432, fp8TFLOPS: 865 },
  },
  "intel-gaudi-3": {
    source: "https://www.intel.com/content/www/us/en/content-details/817486/intel-gaudi-3-ai-accelerator-white-paper.html",
    values: { fp16TFLOPS: 1835, bf16TFLOPS: 1835, fp8TFLOPS: 1835 },
  },
  "intel-arc-a770-16gb": { source: "https://www.intel.com/content/www/us/en/products/sku/229151/intel-arc-a770-graphics-16gb/specifications.html", values: { int8TOPS: 262 } },
  "intel-arc-a750": { source: "https://www.intel.com/content/www/us/en/products/sku/227954/intel-arc-a750-graphics/specifications.html", values: { int8TOPS: 229 } },
  "intel-arc-a580": { source: "https://www.intel.com/content/www/us/en/products/sku/227961/intel-arc-a580-graphics/specifications.html", values: { int8TOPS: 197 } },
  "intel-arc-a380": { source: "https://www.intel.com/content/www/us/en/products/sku/227959/intel-arc-a380-graphics/specifications.html", values: { int8TOPS: 66 } },
  "intel-arc-a310": { source: "https://www.intel.com/content/www/us/en/products/sku/227958/intel-arc-a310-graphics/specifications.html", values: { int8TOPS: 52 } },
  "intel-arc-b580": { source: "https://www.intel.com/content/www/us/en/products/sku/241598/intel-arc-b580-graphics/specifications.html", values: { fp32TFLOPS: 13.67, int8TOPS: 233 } },
  "intel-arc-b570": { source: "https://www.intel.com/content/www/us/en/products/sku/241676/intel-arc-b570-graphics/specifications.html", values: { int8TOPS: 203 } },
  "intel-arc-pro-b60": { source: "https://www.intel.com/content/www/us/en/products/sku/243916/intel-arc-pro-b60-graphics/specifications.html", values: { fp32TFLOPS: 12.28, int8TOPS: 197 } },
  "huawei-atlas-300i-3000": {
    source: "https://www.eaiib.agh.edu.pl/wp-content/uploads/2021/02/Atlas-AI-Computing-Solution-Data-.pdf",
    label: "华为 Atlas AI Computing Solution 数据表（大学镜像）",
    values: { fp16TFLOPS: 44, int8TOPS: 88 },
  },
  "huawei-atlas-300i-pro": {
    source: "https://e.huawei.com/cn/products/computing/ascend/atlas-300-ai",
    values: { fp16TFLOPS: 70, int8TOPS: 140 },
  },
  "huawei-atlas-300v": {
    source: "https://e.huawei.com/cn/products/computing/ascend/atlas-300v",
    values: { fp16TFLOPS: 50, int8TOPS: 100 },
  },
  "huawei-atlas-300v-pro-48gb": {
    source: "https://e.huawei.com/cn/products/computing/ascend/atlas-300v-pro",
    values: { fp16TFLOPS: 70, int8TOPS: 140 },
  },
};

const DERIVED = {
  "nvidia-h800-sxm-80gb": { fp64TFLOPS: 34, tf32TFLOPS: 494.75, tf32SparseTFLOPS: 989.5, fp16TFLOPS: 989.5, fp16SparseTFLOPS: 1979, bf16TFLOPS: 989.5, bf16SparseTFLOPS: 1979, fp8TFLOPS: 1979, fp8SparseTFLOPS: 3958, int8TOPS: 1979, int8SparseTOPS: 3958 },
  "nvidia-h20-96gb": { fp64TFLOPS: 1, tf32TFLOPS: 74, tf32SparseTFLOPS: 148, fp16TFLOPS: 148, fp16SparseTFLOPS: 296, bf16TFLOPS: 148, bf16SparseTFLOPS: 296, fp8TFLOPS: 296, fp8SparseTFLOPS: 592, int8TOPS: 296, int8SparseTOPS: 592 },
  "nvidia-gh200-141gb": { fp64TFLOPS: 34, fp32TFLOPS: 67, tf32TFLOPS: 494.75, tf32SparseTFLOPS: 989.5, fp16TFLOPS: 989.5, fp16SparseTFLOPS: 1979, bf16TFLOPS: 989.5, bf16SparseTFLOPS: 1979, fp8TFLOPS: 1979, fp8SparseTFLOPS: 3958, int8TOPS: 1979, int8SparseTOPS: 3958 },
  "nvidia-cmp-100hx-210": { fp64TFLOPS: 5.873 },
  "nvidia-cmp-170hx": { fp32TFLOPS: 12.63, fp64TFLOPS: 6.317, fp16TFLOPS: 50.53, bf16TFLOPS: 50.53, tf32TFLOPS: 25.265, fp16SparseTFLOPS: 101.06, bf16SparseTFLOPS: 101.06, tf32SparseTFLOPS: 50.53 },
  "nvidia-tesla-k40": { fp64TFLOPS: 1.43 }, "nvidia-tesla-k80": { fp64TFLOPS: 2.91 },
  "apple-m3-pro-18gpu": { fp32TFLOPS: 6.5 }, "apple-m4-pro-20gpu": { fp32TFLOPS: 8.1 },
  "apple-m4-10gpu": { fp32TFLOPS: 4.3 },
  "huawei-atlas-300v-pro": { fp16TFLOPS: 70, int8TOPS: 140 },
};

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const headers = rows.shift();
  return rows.filter((r) => r.some(Boolean)).map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ""])));
}

function number(value) {
  if (value === "" || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}
function round(value) { return Number(value.toFixed(6)); }
function addSource(g, label, url) {
  g.verification.sources.push({ label, url });
}
function verify(g, field) {
  if (!g.verification.verifiedFields.includes(field)) g.verification.verifiedFields.push(field);
}
function value(g, field, n, provenance = "derived") {
  if (n == null || !Number.isFinite(n) || n <= 0) return;
  g[field] = round(n);
  g.unsupportedComputeFields = g.unsupportedComputeFields.filter((f) => f !== field);
  g.derivedComputeFields = g.derivedComputeFields.filter((f) => f !== field);
  if (provenance === "verified") verify(g, field);
  else {
    g.verification.verifiedFields = g.verification.verifiedFields.filter((f) => f !== field);
    if (provenance === "derived" && !g.derivedComputeFields.includes(field)) g.derivedComputeFields.push(field);
  }
}
function unsupported(g, fields, provenance = "derived") {
  for (const field of fields) {
    if (number(g[field]) != null) continue;
    g[field] = null;
    if (!g.unsupportedComputeFields.includes(field)) g.unsupportedComputeFields.push(field);
    g.derivedComputeFields = g.derivedComputeFields.filter((f) => f !== field);
    if (provenance === "verified") verify(g, field);
  }
}
function scale(g, field, base, factor) {
  if (number(g[field]) == null && number(g[base]) != null) value(g, field, g[base] * factor);
}
function sparsePair(g, dense, sparse) {
  if (number(g[sparse]) == null && number(g[dense]) != null) value(g, sparse, g[dense] * 2);
}
function unsupportedAllSparse(g) {
  unsupported(g, FIELDS.filter((f) => f.includes("Sparse")));
}
function selectExternal(g, rows) {
  if (g.id === "nvidia-a16") return null;
  const slug = EXTERNAL_ALIASES[g.id] ?? (rows.some((r) => r.gpu_slug === g.id) ? g.id : null);
  if (!slug) return null;
  let candidates = rows.filter((r) => r.gpu_slug === slug);
  if (candidates.length > 1 && g.vramGB != null) {
    const memoryMatches = candidates.filter((r) => Number(r.vram_gb) === Number(g.vramGB));
    if (memoryMatches.length) candidates = memoryMatches;
  }
  if (candidates.length > 1) {
    const pcie = String(g.pcie ?? "").toLowerCase();
    const form = pcie.includes("sxm") ? "SXM" : pcie.includes("pcie") ? "PCIe" : "";
    const formMatches = candidates.filter((r) => r.form_factor === form);
    if (formMatches.length) candidates = formMatches;
  }
  return candidates.length === 1 ? candidates[0] : null;
}
function applyExternal(g, row) {
  for (const [field, key] of Object.entries(EXTERNAL_VALUES)) {
    if (row.gpu_slug === "nvidia-b300" && field.startsWith("int8")) continue;
    value(g, field, number(row[key]), "verified");
  }
  const supported = new Set(row.supported_precisions.split("|").filter(Boolean));
  for (const [precision, fields] of Object.entries(PRECISION_FIELDS)) {
    if (!supported.has(precision)) unsupported(g, fields, "verified");
  }
  if (supported.has("BF16")) {
    value(g, "bf16TFLOPS", number(row.fp16_dense_tflops), "verified");
    value(g, "bf16SparseTFLOPS", number(row.fp16_sparse_tflops), "verified");
  }
  if (supported.has("TF32")) {
    scale(g, "tf32TFLOPS", "fp16TFLOPS", 0.5);
    scale(g, "tf32SparseTFLOPS", "fp16SparseTFLOPS", 0.5);
  }
  unsupported(g, ["fp64SparseTFLOPS", "fp32SparseTFLOPS"], "verified");
  addSource(g, "GetDeploying GPU models（CC BY 4.0）", DATASET_PAGE);
  if (row.datasheet_url) addSource(g, "厂商规格页 / 数据表", row.datasheet_url);
}
function applyNvidia(g, original) {
  const arch = String(g.architecture ?? "");
  const fp32 = number(g.fp32TFLOPS) ?? number(original.fp32TFLOPS);
  if (number(g.fp32TFLOPS) == null) value(g, "fp32TFLOPS", fp32, "unverified");
  if (/Kepler|Maxwell/.test(arch)) {
    unsupported(g, ["fp16TFLOPS", "bf16TFLOPS", "tf32TFLOPS", "fp8TFLOPS", "fp4TFLOPS"]);
    unsupportedAllSparse(g);
    if (/Maxwell/.test(arch)) scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 32);
    return;
  }
  if (/Pascal/.test(arch)) {
    const p100 = /p100/i.test(g.id);
    scale(g, "fp16TFLOPS", "fp32TFLOPS", p100 ? 2 : 1 / 64);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", p100 ? 1 / 2 : 1 / 32);
    unsupported(g, ["bf16TFLOPS", "tf32TFLOPS", "fp8TFLOPS", "fp4TFLOPS"]);
    unsupportedAllSparse(g);
    return;
  }
  if (/Volta/.test(arch)) {
    value(g, "fp16TFLOPS", number(original.fp16TFLOPS), "unverified");
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 2);
    unsupported(g, ["bf16TFLOPS", "tf32TFLOPS", "fp8TFLOPS", "fp4TFLOPS"]);
    unsupportedAllSparse(g);
    return;
  }
  if (/Turing/.test(arch)) {
    const workstation = /Workstation|Data Center/.test(String(g.segment));
    const multiplier = number(g.tensorCores) == null ? 2 : workstation ? 8 : 4;
    scale(g, "fp16TFLOPS", "fp32TFLOPS", multiplier);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 32);
    if (number(g.tensorCores) != null) scale(g, "int8TOPS", "fp16TFLOPS", workstation ? 2 : 4);
    unsupported(g, ["bf16TFLOPS", "tf32TFLOPS", "fp8TFLOPS", "fp4TFLOPS"]);
    unsupportedAllSparse(g);
    return;
  }
  if (/Hopper/.test(arch)) {
    unsupported(g, ["fp4TFLOPS", "fp4SparseTFLOPS", "fp64SparseTFLOPS", "fp32SparseTFLOPS"]);
    return;
  }
  if (/Ampere/.test(arch)) {
    const ga100 = /a100|a800|cmp-170hx|drive-pg199/.test(g.id);
    const multiplier = ga100 ? 16 : g.segment === "Desktop" || g.segment === "Mining" ? 2 : 4;
    scale(g, "fp16TFLOPS", "fp32TFLOPS", multiplier);
    scale(g, "bf16TFLOPS", "fp16TFLOPS", 1);
    scale(g, "tf32TFLOPS", "fp16TFLOPS", 0.5);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", ga100 ? 1 / 2 : 1 / 64);
    sparsePair(g, "fp16TFLOPS", "fp16SparseTFLOPS");
    sparsePair(g, "bf16TFLOPS", "bf16SparseTFLOPS");
    sparsePair(g, "tf32TFLOPS", "tf32SparseTFLOPS");
    scale(g, "int8TOPS", "fp16TFLOPS", g.segment === "Desktop" || g.segment === "Mining" ? 4 : 2);
    sparsePair(g, "int8TOPS", "int8SparseTOPS");
    unsupported(g, ["fp8TFLOPS", "fp8SparseTFLOPS", "fp4TFLOPS", "fp4SparseTFLOPS", "fp64SparseTFLOPS", "fp32SparseTFLOPS"]);
    return;
  }
  if (/Ada Lovelace/.test(arch)) {
    scale(g, "fp16TFLOPS", "fp32TFLOPS", g.segment === "Desktop" ? 2 : 4);
    scale(g, "bf16TFLOPS", "fp16TFLOPS", 1);
    scale(g, "tf32TFLOPS", "fp16TFLOPS", 0.5);
    scale(g, "fp8TFLOPS", "fp16TFLOPS", 2);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 64);
    for (const [dense, sparse] of [["fp16TFLOPS", "fp16SparseTFLOPS"], ["bf16TFLOPS", "bf16SparseTFLOPS"], ["tf32TFLOPS", "tf32SparseTFLOPS"], ["fp8TFLOPS", "fp8SparseTFLOPS"]]) sparsePair(g, dense, sparse);
    scale(g, "int8TOPS", "fp16TFLOPS", g.segment === "Desktop" ? 4 : 2);
    sparsePair(g, "int8TOPS", "int8SparseTOPS");
    unsupported(g, ["fp4TFLOPS", "fp4SparseTFLOPS", "fp64SparseTFLOPS", "fp32SparseTFLOPS"]);
    return;
  }
  if (/Blackwell/.test(arch)) {
    scale(g, "fp16TFLOPS", "fp32TFLOPS", g.segment === "Desktop" ? 2 : 4);
    scale(g, "bf16TFLOPS", "fp16TFLOPS", 1);
    scale(g, "tf32TFLOPS", "fp16TFLOPS", 0.5);
    scale(g, "fp8TFLOPS", "fp16TFLOPS", 2);
    scale(g, "fp4TFLOPS", "fp16TFLOPS", 8);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 64);
    for (const [dense, sparse] of [["fp16TFLOPS", "fp16SparseTFLOPS"], ["bf16TFLOPS", "bf16SparseTFLOPS"], ["tf32TFLOPS", "tf32SparseTFLOPS"], ["fp8TFLOPS", "fp8SparseTFLOPS"]]) sparsePair(g, dense, sparse);
    if (!/Ultra/.test(arch)) sparsePair(g, "fp4TFLOPS", "fp4SparseTFLOPS");
    scale(g, "int8TOPS", "fp16TFLOPS", g.segment === "Desktop" ? 4 : 2);
    sparsePair(g, "int8TOPS", "int8SparseTOPS");
    unsupported(g, ["fp64SparseTFLOPS", "fp32SparseTFLOPS"]);
  }
}
function applyAmd(g) {
  const arch = String(g.architecture ?? "");
  if (/FPGA/.test(String(g.segment))) return;
  if (/GCN 3/.test(arch)) {
    scale(g, "fp16TFLOPS", "fp32TFLOPS", 2);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 16);
  } else if (/Polaris|GCN 4/.test(arch)) {
    scale(g, "fp16TFLOPS", "fp32TFLOPS", 1);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 16);
  } else if (/Vega|GCN 5/.test(arch)) {
    scale(g, "fp16TFLOPS", "fp32TFLOPS", 2);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", /mi50|mi60/.test(g.id) ? 1 / 2 : /radeon-vii/.test(g.id) ? 1 / 4 : 1 / 16);
  } else if (/CDNA 3/.test(arch)) {
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 2);
  } else if (/CDNA 2/.test(arch)) {
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 2);
    scale(g, "fp16TFLOPS", "fp32TFLOPS", 4);
  } else if (/CDNA/.test(arch)) {
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1);
    scale(g, "fp16TFLOPS", "fp32TFLOPS", 16);
  } else if (/RDNA 4/.test(arch)) {
    scale(g, "fp16TFLOPS", "fp32TFLOPS", 4);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 64);
  } else if (/RDNA 3/.test(arch)) {
    scale(g, "fp16TFLOPS", "fp32TFLOPS", 2);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 32);
  } else if (/RDNA/.test(arch)) {
    scale(g, "fp16TFLOPS", "fp32TFLOPS", 2);
    scale(g, "fp64TFLOPS", "fp32TFLOPS", 1 / 16);
  }
  if (/CDNA 2|CDNA 3|RDNA 3|RDNA 4/.test(arch)) scale(g, "bf16TFLOPS", "fp16TFLOPS", 1);
  else unsupported(g, ["bf16TFLOPS"]);
  if (/CDNA 3/.test(arch)) scale(g, "tf32TFLOPS", "fp16TFLOPS", 0.5);
  else unsupported(g, ["tf32TFLOPS"]);
  if (/CDNA 3|RDNA 4/.test(arch)) scale(g, "fp8TFLOPS", "fp16TFLOPS", 2);
  else unsupported(g, ["fp8TFLOPS"]);
  unsupported(g, ["fp4TFLOPS"]);
  if (/CDNA 3|RDNA 4/.test(arch)) {
    for (const [dense, sparse] of [["fp16TFLOPS", "fp16SparseTFLOPS"], ["bf16TFLOPS", "bf16SparseTFLOPS"], ["tf32TFLOPS", "tf32SparseTFLOPS"], ["fp8TFLOPS", "fp8SparseTFLOPS"]]) sparsePair(g, dense, sparse);
  }
  unsupported(g, ["fp4SparseTFLOPS", "fp64SparseTFLOPS", "fp32SparseTFLOPS"]);
  if (!/CDNA 3|RDNA 4/.test(arch)) unsupported(g, ["fp16SparseTFLOPS", "bf16SparseTFLOPS", "tf32SparseTFLOPS", "fp8SparseTFLOPS"]);
}
function applyIntelArc(g) {
  unsupported(g, ["fp64TFLOPS", "fp8TFLOPS", "fp4TFLOPS"]);
  unsupportedAllSparse(g);
  scale(g, "fp16TFLOPS", "int8TOPS", 0.5);
  scale(g, "bf16TFLOPS", "fp16TFLOPS", 1);
  scale(g, "tf32TFLOPS", "fp16TFLOPS", 0.5);
}
function applyApple(g) {
  unsupported(g, ["fp64TFLOPS"]);
  unsupportedAllSparse(g);
  scale(g, "fp16TFLOPS", "fp32TFLOPS", 2);
  if (/M1|M2/.test(String(g.architecture))) unsupported(g, ["bf16TFLOPS", "tf32TFLOPS", "fp8TFLOPS", "fp4TFLOPS"]);
  else unsupported(g, ["tf32TFLOPS"]);
}
function applyCpu(g) {
  scale(g, "fp64TFLOPS", "fp32TFLOPS", 0.5);
  unsupportedAllSparse(g);
  unsupported(g, ["tf32TFLOPS", "fp8TFLOPS", "fp4TFLOPS"]);
  const arch = String(g.architecture ?? "");
  if (/Zen 4/.test(arch)) scale(g, "bf16TFLOPS", "fp32TFLOPS", 2);
  else unsupported(g, ["bf16TFLOPS"]);
  unsupported(g, ["fp16TFLOPS"]);
}

async function loadExternalRows() {
  if (offline) return parseCsv(readFileSync(CACHE_FILE, "utf8"));
  const response = await fetch(DATASET_URL, { headers: { "user-agent": "hpc-stat-compute-sync/1.0" } });
  if (!response.ok) throw new Error(`GetDeploying HTTP ${response.status}`);
  const csv = await response.text();
  if (!csv.startsWith("gpu_slug,")) throw new Error("GetDeploying CSV 格式已变化");
  mkdirSync(new URL("../.cache/", import.meta.url), { recursive: true });
  writeFileSync(CACHE_FILE, csv);
  return parseCsv(csv);
}

const gpus = JSON.parse(readFileSync(GPU_FILE, "utf8"));
const externalRows = await loadExternalRows();
let matched = 0, curated = 0;
for (const g of gpus) {
  const original = { ...g };
  for (const field of FIELDS) g[field] = null;
  g.derivedComputeFields = [];
  g.unsupportedComputeFields = [];
  g.verification = { status: "partial", checkedAt: CHECKED_AT, verifiedFields: [], sources: [] };
  value(g, "fp32TFLOPS", number(original.fp32TFLOPS), "unverified");

  const external = selectExternal(g, externalRows);
  if (external) { applyExternal(g, external); matched++; }
  const curated = CURATED[g.id];
  if (curated) {
    for (const [field, n] of Object.entries(curated.values)) value(g, field, n, "verified");
    addSource(g, curated.label ?? "厂商规格页 / 数据表", curated.source);
    curatedCount();
  }
  for (const [field, n] of Object.entries(DERIVED[g.id] ?? {})) value(g, field, n);

  if (/CPU/.test(String(g.segment))) applyCpu(g);
  else if (g.vendor === "NVIDIA") applyNvidia(g, original);
  else if (g.vendor === "AMD") applyAmd(g);
  else if (g.vendor === "Intel" && /Arc/.test(String(g.model))) applyIntelArc(g);
  else if (g.vendor === "Apple") applyApple(g);
  else {
    for (const field of FIELDS.filter((f) => !f.includes("Sparse"))) value(g, field, number(original[field]), "unverified");
    if (curated) for (const [field, n] of Object.entries(curated.values)) value(g, field, n, "verified");
  }
  if (/Bitmain/.test(g.vendor)) unsupported(g, FIELDS);

  g.derivedComputeFields.sort();
  g.unsupportedComputeFields.sort();
  g.verification.verifiedFields.sort();
  if (!g.verification.verifiedFields.length && !g.verification.sources.length) delete g.verification;
}
function curatedCount() { curated++; }

for (const g of gpus) {
  for (const field of FIELDS) {
    if (g[field] !== null && number(g[field]) == null) throw new Error(`${g.id}.${field} 不是正数或 null`);
  }
  for (const field of g.unsupportedComputeFields) {
    if (g[field] !== null) throw new Error(`${g.id}.${field} 同时有数值和不支持标记`);
  }
  for (const field of g.derivedComputeFields) {
    if (g.verification?.verifiedFields.includes(field)) throw new Error(`${g.id}.${field} 同时标为推算和已核验`);
  }
}

const coverage = Object.fromEntries(FIELDS.map((field) => [field, {
  values: gpus.filter((g) => number(g[field]) != null).length,
  unsupported: gpus.filter((g) => g.unsupportedComputeFields.includes(field)).length,
  unknown: gpus.filter((g) => g[field] == null && !g.unsupportedComputeFields.includes(field)).length,
}]));
console.log(JSON.stringify({ rows: gpus.length, externalMatched: matched, curated, checkedAt: CHECKED_AT, coverage }, null, 2));
if (!dryRun) writeFileSync(GPU_FILE, JSON.stringify(gpus, null, 2) + "\n");
