export interface HardwareVendor {
  name: string;
  slug: string;
  url: string;
  aliases: string[];
  icon?: boolean;
}

const HARDWARE_VENDORS: HardwareVendor[] = [
  { name: "NVIDIA", slug: "nvidia", url: "https://www.nvidia.com/", aliases: ["Nvidia"] },
  { name: "AMD", slug: "amd", url: "https://www.amd.com/", aliases: ["Advanced Micro Devices"] },
  { name: "Intel", slug: "intel", url: "https://www.intel.com/", aliases: [] },
  { name: "IBM", slug: "ibm", url: "https://www.ibm.com/", aliases: ["International Business Machines"], icon: false },
  { name: "Apple", slug: "apple", url: "https://www.apple.com/", aliases: [] },
  { name: "Google", slug: "google", url: "https://www.google.com/", aliases: [] },
  { name: "Huawei", slug: "huawei", url: "https://www.huawei.com/", aliases: ["华为"] },
  { name: "Cambricon", slug: "cambricon", url: "https://www.cambricon.com/", aliases: ["寒武纪"] },
  { name: "Moore Threads", slug: "moore-threads", url: "https://www.mthreads.com/", aliases: ["摩尔线程"] },
  { name: "Xilinx", slug: "xilinx", url: "https://www.xilinx.com/", aliases: ["赛灵思"] },
  { name: "Bitmain", slug: "bitmain", url: "https://www.bitmain.com/", aliases: ["比特大陆"] },
  { name: "沐曦", slug: "metax", url: "https://www.metax-tech.com/", aliases: ["MetaX", "Metax"] },
  { name: "天数智芯", slug: "iluvatar", url: "https://www.iluvatar.com/", aliases: ["Iluvatar CoreX", "Iluvatar", "Tianshu"] },
  { name: "海光", slug: "hygon", url: "https://www.hygon.cn/", aliases: ["Hygon", "海光信息"] },
  { name: "壁仞科技", slug: "biren", url: "https://www.birentech.com/", aliases: ["Biren", "Biren Technology"] },
  { name: "燧原科技", slug: "enflame", url: "https://www.enflame-tech.com/", aliases: ["Enflame"] },
  { name: "瀚博半导体", slug: "vastai", url: "https://www.vastaitech.com/", aliases: ["Vastai", "Vastai Technologies"] },
  { name: "算能", slug: "sophgo", url: "https://www.sophgo.com/", aliases: ["Sophgo", "算能科技"] },
  { name: "砺算", slug: "lisuan", url: "https://www.lisuantech.com/", aliases: ["Lisuan", "Lisuan Tech", "砺算科技"] },
  { name: "百度", slug: "baidu", url: "https://www.baidu.com/", aliases: ["Baidu"] },
  { name: "登临科技", slug: "denglin", url: "https://www.denglinai.com/", aliases: ["Denglin", "Denglinai"], icon: false },
  { name: "中昊芯英", slug: "chipitech", url: "https://www.chipitech.com/", aliases: ["Chipitech"] },
  { name: "芯动科技", slug: "innosilicon", url: "https://www.innosilicon.com.cn/", aliases: ["Innosilicon"] },
];

const VENDOR_LOOKUP = new Map<string, HardwareVendor>();
for (const vendor of HARDWARE_VENDORS) {
  for (const name of [vendor.name, ...vendor.aliases]) {
    VENDOR_LOOKUP.set(name.trim().toLowerCase(), vendor);
  }
}

export function getHardwareVendor(value: unknown): HardwareVendor | undefined {
  return VENDOR_LOOKUP.get(String(value ?? "").trim().toLowerCase());
}

export function canonicalHardwareVendor(value: unknown): string {
  return getHardwareVendor(value)?.name ?? String(value ?? "").trim();
}

export function hardwareVendorIcon(value: unknown): string {
  const vendor = getHardwareVendor(value);
  if (!vendor || vendor.icon === false) return "";
  const base = String(import.meta.env.BASE_URL ?? "/").replace(/\/+$/, "/");
  return `${base}icons/vendors/${vendor.slug}.png`;
}
