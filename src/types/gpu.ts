/** A GPU / accelerator / FPGA record from data/gpus.json. */
export interface Gpu {
  id: string;
  model: string;
  vendor: string;
  segment?: string;
  acceleratorType?: string;
  architecture?: string;
  releaseDate?: string | null;
  processNode?: string | null;
  cudaCores?: number | null;
  tensorCores?: number | null;
  rtCores?: number | null;
  computeUnits?: number | null;
  vramGB?: number | null;
  memoryType?: string | null;
  memoryBusBit?: number | null;
  bandwidthGBs?: number | null;
  fp64TFLOPS?: number | null;
  fp64SparseTFLOPS?: number | null;
  fp32TFLOPS?: number | null;
  fp32SparseTFLOPS?: number | null;
  tf32TFLOPS?: number | null;
  tf32SparseTFLOPS?: number | null;
  fp16TFLOPS?: number | null;
  fp16SparseTFLOPS?: number | null;
  bf16TFLOPS?: number | null;
  bf16SparseTFLOPS?: number | null;
  fp8TFLOPS?: number | null;
  fp8SparseTFLOPS?: number | null;
  fp4TFLOPS?: number | null;
  fp4SparseTFLOPS?: number | null;
  int8TOPS?: number | null;
  int8SparseTOPS?: number | null;
  derivedComputeFields?: string[];
  unsupportedComputeFields?: string[];
  powerW?: number | null;
  msrpUSD?: number | null;
  priceUSD?: number | null;
  priceUpdated?: string | null;
  priceCNY?: number | null;
  merchant?: string;
  priceSource?: string;
  source?: string;
  available?: boolean;
  notes?: string;
  /** Index signature for spec-details overlay + derived columns. */
  [key: string]: unknown;
}
