# LLM Benchmark & Pricing Reference Sources

This document contains official links to LLM benchmark suites, leaderboards, and vendor pricing pages for data verification and enrichment.

> **时效约定**：各来源标注的适用时间范围是本项目最近一次成功核验的窗口。超出窗口或标注为「待验证」的链接，使用前请重新核验。

## 📊 Leaderboards & Aggregators

| Source | Description | URL | 适用时间范围 |
| :--- | :--- | :--- | :--- |
| **Arena (原 LMArena / Chatbot Arena)** | Elo-based crowdsourced human evaluation | [https://arena.ai/leaderboard](https://arena.ai/leaderboard) | 2026-08-05 已核验（lmarena.ai 已迁移至 arena.ai）；Next.js CSR 页面，需浏览器抓取 |
| **ToolCenter LLM 排行榜** | Arena Elo 月度同步快照 | [https://www.toolcenter.ai/zh/llm-leaderboard](https://www.toolcenter.ai/zh/llm-leaderboard) | 2026-07-01 快照；可作为 Arena 数据的人工核验来源 |
| **Hugging Face Open LLM Leaderboard** | Tracking open-source LLMs across various benchmarks（已归档，仅历史参考） | [https://huggingface.co/spaces/open-llm-leaderboard/open-llm-leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open-llm-leaderboard) | 已停更，仅用于历史数据 |
| **LiveCodeBench** | Holistic evaluation of LLMs for code | [https://livecodebench.github.io/](https://livecodebench.github.io/) | 长期有效 |
| **OpenRouter** | Unified API provider with up-to-date pricing for many models（本项目模型价格的主要实时来源） | [https://openrouter.ai/models](https://openrouter.ai/models) | 2026-08-05 已核验（API 返回 200） |
| **Artificial Analysis** | Performance, price, and quality analysis | [https://artificialanalysis.ai/](https://artificialanalysis.ai/) | 长期有效 |
| **LLM-Stats.com** | Visualized LLM comparison stats | [https://llm-stats.com/](https://llm-stats.com/) | 长期有效 |

## 🧪 Benchmark Suites (Official Repositories/Homepages)

| Benchmark | Focus | Official Link |
| :--- | :--- | :--- |
| **MMLU** | General knowledge across 57 subjects | [https://github.com/hendrycks/test](https://github.com/hendrycks/test) |
| **MMLU-Pro** | Enhanced version of MMLU with harder questions | [https://github.com/TIGER-AI-Lab/MMLU-Pro](https://github.com/TIGER-AI-Lab/MMLU-Pro) |
| **GPQA** | Graduate-level science and reasoning | [https://github.com/idavidrein/gpqa](https://github.com/idavidrein/gpqa) |
| **HumanEval** | Python coding tasks | [https://github.com/openai/human-eval](https://github.com/openai/human-eval) |
| **GSM8K** | Grade school math word problems | [https://github.com/openai/grade-school-math](https://github.com/openai/grade-school-math) |
| **MATH** | Competition-level math problems | [https://github.com/hendrycks/math](https://github.com/hendrycks/math) |
| **SWE-bench** | Real-world software engineering issues | [https://www.swebench.com/](https://www.swebench.com/) |
| **MBPP** | Mostly Basic Python Problems | [https://github.com/google-research/google-research/tree/master/mbpp](https://github.com/google-research/google-research/tree/master/mbpp) |
| **CAISI (NIST)** | Evaluation of AI Safety and Integrity | [https://www.nist.gov/itl/ai-safety-institute](https://www.nist.gov/itl/ai-safety-institute) |

## 💰 Global Vendor & Platform Pricing

| Vendor/Platform | Pricing Page | 适用时间范围 |
| :--- | :--- | :--- |
| **OpenAI** | [https://openai.com/api/pricing](https://openai.com/api/pricing) | 长期有效 |
| **Anthropic** | [https://platform.claude.com/docs/en/about-claude/pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-05-21 已核验 |
| **Google Gemini** | [https://ai.google.dev/pricing](https://ai.google.dev/pricing) | 长期有效 |
| **Meta Llama** | [https://llama.meta.com/](https://llama.meta.com/) | 长期有效（开源模型，无官方 API 定价） |
| **Meta Model API (Muse Spark 1.1)** | [https://ai.meta.com/blog/introducing-muse-spark-meta-model-api/](https://ai.meta.com/blog/introducing-muse-spark-meta-model-api/) | 2026-08-05 已核验（HTTP 200）；定价 $1.25/$4.25 per MTok，2026-07-09 公测（美国） |
| **Meta Muse Spark（初代）** | [https://ai.meta.com/blog/introducing-muse-spark-msl/](https://ai.meta.com/blog/introducing-muse-spark-msl/) | 2026-08-05 已核验（HTTP 200）；仅 Meta AI 产品与合作伙伴私测，无公开 API 定价 |
| **Mistral AI** | [https://mistral.ai/pricing](https://mistral.ai/pricing) | 2026-08-05 已核验（HTTP 200）；API 定价需从 [docs.mistral.ai](https://docs.mistral.ai/getting-started/pricing/) 获取 |
| **xAI (Grok)** | [https://docs.x.ai/developers/pricing](https://docs.x.ai/developers/pricing) | 2026-07 官方页；本环境无法直接核验，待验证 |
| **Moonshot (Kimi)** | [https://platform.moonshot.cn/docs/pricing/chat](https://platform.moonshot.cn/docs/pricing/chat) | 2026-08-05 已核验（HTTP 200） |
| **MiniMax** | [https://platform.minimaxi.com/document/pricing](https://platform.minimaxi.com/document/pricing) | 2026-08-05 已核验（HTTP 200） |
| **Together AI** | [https://www.together.ai/pricing](https://www.together.ai/pricing) | 2026-08-05 已核验（HTTP 200） |
| **Fireworks AI** | [https://fireworks.ai/pricing](https://fireworks.ai/pricing) | 2026-08-05 已核验（HTTP 200） |
| **DeepInfra** | [https://deepinfra.com/pricing](https://deepinfra.com/pricing) | 2026-08-05 已核验（HTTP 200） |
| **GitHub Copilot** | [https://github.com/features/copilot#pricing](https://github.com/features/copilot#pricing) | 长期有效 |
| **Cursor** | [https://www.cursor.com/pricing](https://www.cursor.com/pricing) | 长期有效 |
| **Groq** | [https://groq.com/pricing/](https://groq.com/pricing/) | 长期有效 |

## 🧰 Agent Coding Tools

| Tool | Type | URL |
| :--- | :--- | :--- |
| **GitHub Copilot** | AI IDE / coding agent | [https://github.com/features/copilot](https://github.com/features/copilot) |
| **Cursor** | AI IDE | [https://cursor.com/](https://cursor.com/) |
| **Windsurf** | AI IDE | [https://windsurf.com/](https://windsurf.com/) |
| **Claude Code** | Vibe coding CLI | [https://docs.anthropic.com/en/docs/claude-code/overview](https://docs.anthropic.com/en/docs/claude-code/overview) |
| **OpenAI Codex CLI** | Vibe coding CLI | [https://github.com/openai/codex](https://github.com/openai/codex) |
| **Gemini CLI** | Vibe coding CLI | [https://github.com/google-gemini/gemini-cli](https://github.com/google-gemini/gemini-cli) |
| **Cline** | VS Code agent extension | [https://cline.bot/](https://cline.bot/) |
| **Roo Code** | VS Code agent extension | [https://roocode.com/](https://roocode.com/) |
| **Continue** | AI IDE extension | [https://www.continue.dev/](https://www.continue.dev/) |
| **Aider** | Vibe coding CLI | [https://aider.chat/](https://aider.chat/) |
| **Sourcegraph Cody** | AI IDE extension / code search assistant | [https://sourcegraph.com/cody](https://sourcegraph.com/cody) |
| **JetBrains AI Assistant** | JetBrains IDE assistant | [https://www.jetbrains.com/ai/](https://www.jetbrains.com/ai/) |
| **Devin** | Cloud coding agent | [https://devin.ai/](https://devin.ai/) |
| **TRAE / SOLO** | AI IDE / web assistant | [https://www.trae.ai/](https://www.trae.ai/) |
| **Qoder（含 Qoder CN，原通义灵码）** | Agentic coding platform | [https://qoder.com/](https://qoder.com/) · [https://help.aliyun.com/zh/lingma/introduction-of-lingma](https://help.aliyun.com/zh/lingma/introduction-of-lingma) |
| **Google Antigravity** | Agent-first 开发平台（IDE/桌面/CLI/SDK） | [https://antigravity.google/](https://antigravity.google/) |
| **WorkBuddy** | 腾讯全场景 AI Agent 工作台 | [https://www.codebuddy.cn/](https://www.codebuddy.cn/) |
| **CodeGeeX** | AI coding assistant | [https://codegeex.cn/](https://codegeex.cn/) |
| **Kilo Code** | Open-source coding agent | [https://kilocode.ai/](https://kilocode.ai/) |
| **OpenCode** | Open-source coding agent | [https://opencode.ai/](https://opencode.ai/) |
| **Crush** | Terminal coding agent | [https://github.com/charmbracelet/crush](https://github.com/charmbracelet/crush) |
| **AstrBot** | Agent chatbot platform | [https://github.com/AstrBotDevs/AstrBot](https://github.com/AstrBotDevs/AstrBot) |
| **DeepSeek TUI** | Open-source terminal coding agent | [https://github.com/Hmbown/DeepSeek-TUI](https://github.com/Hmbown/DeepSeek-TUI) |
| **Reasonix** | DeepSeek-native terminal coding agent | [https://github.com/esengine/DeepSeek-Reasonix](https://github.com/esengine/DeepSeek-Reasonix) |
| **OpenHands** | Open-source AI-driven development platform | [https://github.com/OpenHands/OpenHands](https://github.com/OpenHands/OpenHands) |
| **OpenClaw** | Open-source personal AI assistant / agent gateway | [https://github.com/openclaw/openclaw](https://github.com/openclaw/openclaw) |
| **Hermes Agent** | Open-source self-improving agent framework | [https://github.com/NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent) |

> **GitHub Stars** (`githubStars` field): star counts fetched from GitHub API on 2026-08-06. Open-source entries only; proprietary tools (Cursor, Windsurf, etc.) are set to `null`. Counts for: openai/codex 104,112 · google-gemini/gemini-cli 106,373 · openclaw/openclaw 385,229 · All-Hands-AI/OpenHands 83,185 · cline/cline 65,682 · Aider-AI/aider 47,958 · continuedev/continue 35,332 · charmbracelet/crush 27,093 · RooVetGit/Roo-Code 24,354 · AstrBotDevs/AstrBot 38,635 · Hmbown/DeepSeek-TUI 40,478 · opencode-ai/opencode 13,611 · esengine/DeepSeek-Reasonix 31,320 · zai-org/CodeGeeX4 2,573 · sourcegraph/cody-public-snapshot 3,809.

## 🇨🇳 Chinese Vendor Pricing (Mainland China)

| Vendor | Platform | Pricing Page | 适用时间范围 |
| :--- | :--- | :--- | :--- |
| **Alibaba (阿里云)** | Model Studio (通义千问) | [https://help.aliyun.com/zh/model-studio/model-pricing](https://help.aliyun.com/zh/model-studio/model-pricing) | 长期有效 |
| **Baidu (百度云)** | Qianfan (文心一言) | [https://cloud.baidu.com/doc/qianfan/s/wmh4sv6ya](https://cloud.baidu.com/doc/qianfan/s/wmh4sv6ya) | 长期有效 |
| **Tencent (腾讯云)** | Hunyuan (腾讯混元) | [https://cloud.tencent.com.cn/document/product/1823/130055](https://cloud.tencent.com.cn/document/product/1823/130055) | 长期有效 |
| **Zhipu AI (智谱AI)** | BigModel (ChatGLM) | [https://open.bigmodel.cn/pricing](https://open.bigmodel.cn/pricing) | 长期有效 |
| **ByteDance (火山引擎)** | Doubao (豆包) | [https://www.volcengine.com/docs/82379/1544106](https://www.volcengine.com/docs/82379/1544106) | 长期有效 |
| **DeepSeek (深度求索)** | DeepSeek Platform | [https://api-docs.deepseek.com/quick_start/pricing](https://api-docs.deepseek.com/quick_start/pricing) | 长期有效 |
| **SiliconFlow (硅基流动)** | SiliconCloud 推理平台 | [https://siliconflow.cn/zh-cn/pricing](https://siliconflow.cn/zh-cn/pricing) | 2026-08-05 已核验（HTTP 200） |

## 🧬 开源权重与架构来源

| 模型 | 来源 | 核验情况 |
| :--- | :--- | :--- |
| **Qwen3.8-Flash-Next** | [ModelScope 模型卡](https://modelscope.cn/models/Qwen/Qwen3.8-Flash-Next) | 2026-09-26 已核验（API HTTP 200）：125B 总参 / 6B 激活 + 51B n-gram 嵌入 + 4B MTP，48 层，原生 262,144 上下文可扩展至 1M，qwen-community-1.0，2026-08-24 发布 |
| **Qwen3.8-Flash-Next** | [config.json](https://modelscope.cn/api/v1/models/Qwen/Qwen3.8-Flash-Next/repo?Revision=master&FilePath=config.json) | 2026-09-26 已核验：`Qwen4ExpForConditionalGeneration`、`full_attention_interval=4`、`hc_count=4`、`num_experts=512`/`num_experts_per_tok=10`、`ngram_vocab_size_base=20000000`、`indexer_*`（QSA）、`max_position_embeddings=262144` |
| **Qwen3.8-Flash-Next** | [arXiv 2608.30320](https://arxiv.org/abs/2608.30320)《On the Design of Qwen3.8-Next Architecture》 | 2026-09-26 已核验（arxiv.org HTTP 200，2026-08-31 提交）：GDN+全局注意力混合、QSA 微块稀疏、Gated Residual、n-gram 嵌入宿主内存预取、Muon+AdamW 分工 |
| **Qwen3.8-Flash（托管版）** | [Qwen Cloud 模型页](https://www.qwencloud.com/models/qwen3.8-flash) | 本环境未能直接核验；「托管版基于 Flash-Next 权重 + 1M 默认上下文 + 内置工具」的表述取自上方 ModelScope 模型卡 |
| Hugging Face 侧权重页 | `https://huggingface.co/Qwen/Qwen3.8-Flash-Next` | 本机 curl 与内置浏览器均不可达（SSL_ERROR_SYSCALL / ERR_PROXY_CONNECTION_FAILED）；仅通过 hf-mirror 检索 API 确认仓库存在（下载量 846,820） |

## 🇨🇳 国内订阅与算力价格（subscriptions.json）

`data/subscriptions.json` 收录国内 C 端助手会员、编程 Agent 订阅、API/模型平台、GPU 算力租赁四大类套餐的价格、额度口径与模型覆盖。逐行 `source`/`asOf`/`verified` 字段为权威依据，下表为各来源的批量核验备注。

| 类别 | 主要来源 | 核验情况 |
| :--- | :--- | :--- |
| 豆包专业版（68/200/500 档、7 天额度） | [App Store 价目整理](https://aistacknav.com/doubao-pro-membership-price-guide/)、[IT之家签到额度](https://www.ithome.com/1/020/224.htm) | 2026-10-30 已核验（第三方） |
| Kimi 会员（Go/Plus/Pro/Max/Ultra） | [Kimi 帮助中心·套餐价格](https://www.kimi.com/help/membership/membership-pricing) | 2026-10-19 官方页面截图口径 |
| 千问 App 办公助理会员 | [潮新闻](https://tidenews.com.cn/news.html?id=3526741)、[IT之家双11活动](https://www.ithome.com/1/025/610.htm) | 2026-11-11 已核验（媒体） |
| GLM Coding Plan（积分制 V3） | [官方套餐概览](https://docs.bigmodel.cn/cn/coding-plan/overview)、[订阅页](https://www.bigmodel.cn/glm-coding?plantype=personal) | 2026-10-13 官方已核验 |
| Trae CN / Trae 国际版 | [trae.cn/pricing](https://www.trae.cn/pricing)、[docs.trae.ai](https://docs.trae.ai/ide/new-plans-and-billing?_lang=zh) | 2026-11 官方已核验 |
| Qoder CN（原通义灵码） | [计费说明](https://docs.qoder.cn/product-overview/billing-description) | 2026-11 官方已核验 |
| 文心快码 Comate | [百度智能云产品定价](https://cloud.baidu.com/doc/COMATE/s/rlnvnio4a) | 2026-11-11 官方已核验 |
| CodeBuddy（Buddy AI） | [codebuddy.cn/pricing](https://www.codebuddy.cn/pricing/)、[定价文档](https://www.codebuddy.cn/docs/ide/Account/pricing) | 2026-07-01 新版订阅官方已核验 |
| MiniMax M Plan / Agent | [minimax.io/m-plan](https://www.minimax.io/m-plan)、[官方公告](https://www.minimax.cn/news/mini-pricemax-performance%E5%85%B3%E4%BA%8Eapi%E7%BC%96%E7%A8%8B%E5%A5%97%E9%A4%90%E5%92%8Cagent) | 2026-10-19 官方已核验；Agent 价为 2025-11 公告 |
| 百炼 Coding Plan / Token Plan | [Coding Plan 概述](https://docs.bailian.console.aliyun.com/zh/model-studio/coding-plan)、[Token Plan 个人版](https://help.aliyun.com/zh/model-studio/token-plan-personal-overview) | 2026-11-09 官方已核验（当日降价/额度上调） |
| 千帆 Token Plan（编程） | [千帆产品页](https://cloud.baidu.com/product/qianfan.html) | 2026-11 官方已核验 |
| 讯飞星火（编程版/星辰 MaaS/Token Plan） | [CreditsPlan 讯飞星火](https://creditsplan.cn/brands/iflytek-spark/)、[星火定价页](https://xinghuo.xfyun.cn/pricing) | 2026-10-29 第三方已核验（额度细节待补） |
| DeepSeek API（峰谷价） | [官方定价](https://api-docs.deepseek.com/zh-cn/quick_start/pricing.md) | 2026-11-13 官方已核验 |
| 硅基流动 / 火山方舟 / 智谱开放平台 / Kimi 开放平台 / 百度千帆 | 各自官方定价页（见逐行 source） | 2026-10 ~ 2026-11 官方已核验 |
| GPU 算力租赁时价 | [GPU算力雷达（国内 13 平台实时比价）](https://rentgpu.link/china)、[GPU价网](https://gpuprice.cn/)、各平台官网 | 2026-11-13 实时抓取价；标「参考价」的挂单待核实 |
| 免费/无会员确认：文小言、腾讯元宝、DeepSeek、清言/AutoGLM | 新浪/AI Stack Nav 等 | 2025-04 ~ 2026-10 已核验（媒体/官方） |
| 待核实项：小米 MiMo 四档、智谱清言会员档、讯飞 Token Plan 额度、混元 API | 单一二手来源 | 标记 `verified: 待核`，以 App 内/控制台为准 |

## 硬件算力与规格（gpus.json）

| 来源 | 用途与口径 | 核验情况 |
| :--- | :--- | :--- |
| [GetDeploying GPU models](https://getdeploying.com/dataset/gpu-models)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)） | `scripts/sync-gpu-compute.mjs` 拉取其 [GPU CSV](https://getdeploying.com/dataset/gpu-models/gpu-models.csv)，以显式别名、显存和形态匹配；提供稠密/稀疏算力、支持精度和厂商数据表链接 | 2026-12-07 快照：298 条硬件中匹配 83 条；未匹配项不做相似型号猜测 |
| 厂商规格页 / 数据表 | 脚本 `CURATED` 人工修正 H100 PCIe/NVL、H200 NVL、V100S、MI300A、Gaudi 2/3、Quadro GP100、部分 Intel Arc、Atlas 300I/300V 等 21 条记录；每条均保留 URL | 2026-12-08；覆盖第三方同名字段，并标记为已核验 |
| Atlas 300I / 300V 系列 | 华为官方资料：[300I（3000）](https://support.huawei.com/enterprise/zh/doc/EDOC1100115618/3320470c)、[300I Pro](https://support.huawei.com/enterprise/zh/doc/EDOC1100201570/d093df17)、[300V](https://e.huawei.com/cn/products/computing/ascend/atlas-300v)、[300V Pro 48GB](https://support.huawei.com/enterprise/zh/doc/EDOC1100209004/e6767cc0)、[ARM/x86 兼容列表](https://www.hiascend.com/document/detail/zh/mind-sdk/501/vision/mxvisionug/mxvisionug_0006.html)；300I（3000）的 88 TOPS / 44 TFLOPS 另见[华为 Atlas 方案数据表镜像](https://www.eaiib.agh.edu.pl/wp-content/uploads/2021/02/Atlas-AI-Computing-Solution-Data-.pdf) | 2026-12-08；300I（3000）记录 4×8GB 独立内存、ARM 主机与 4×x2 PCIe 拆分限制。300V Pro 24GB 由用户提供的华为部件查询截图确认（02313SHF / IT21PDDC01），与官方 48GB 规格分行；24GB 的 140 TOPS / 70 TFLOPS 仅按系列口径推算，不标为部件级已核验 |
| CMP 原型、限制与社区解锁资料 | 首批 CMP 30/40/50/90/170HX 与 100HX-210。来源含 [NVIDIA CMP](https://www.nvidia.com/en-us/cmp/)、[2021 年 30/40HX 原型报道](https://wccftech.com/nvidia-cmp-30hx-and-40hx-confirmed-to-be-turing-based-and-not-ampere/)、[90HX 同板报道](https://wccftech.com/nvidia-geforce-rtx-3080-ti-rtx-3070-ti-rtx-3050-ti-cmp-90hx-cmp-50hx-graphics-cards-submitted-eec-palit/)、[2021 年 170HX/A100 报道](https://thinkcomputers.org/nvidia-cmp-170hx-cryptomining-card-with-164-mh-s-hash-rate-spotted/)、[100HX-210/GV100 报道](https://videocardz.com/newz/nvidia-cmp-100hx-crypto-mining-card-spotted-features-volta-gv100-gpu) 与 [170HX 社区文档](https://it-still-boots.github.io/cmp-170hx-docs/)；逐行 `unlockSources` 标明性质 | 2026-12-07；原型仅表示架构/功能上限，不等于可完整解锁；社区结果不改写原厂算力 |
| 社区历史买断低价 | `data/gpu-historical-lows.json` 共 192 条、222 条来源记录，来源包括 Chiphell、NGA、贴吧、B站、少数派、历史促销、个人实装、厂商披露及媒体回溯；例如 [170HX 此前 300–500 元](https://news.mydrivers.com/1/1142/1142215.htm)、[P100 PCIe 299–350 元及 V100 SXM2 16GB 不到 400 元](https://www.chiphell.com/forum.php?mod=viewthread&action=printable&tid=2764991) | 2026-12-09；排除租赁、回收、配件、坏卡和异型号，不采用闲鱼当前最低标价。区间下限、约数、上限、挂牌与回溯均在备注中注明，不等同已证实成交；现有项目价格快照更低时取较低值并单列来源 |
| K20 与昆仑芯 K100/K200 规格 | [NVIDIA K20 官方板卡数据表](https://www.nvidia.com/content/PDF/kepler/tesla-k20-active-bd-06499-001-v03.pdf)、[K20 系列发布资料](https://nvidianews.nvidia.com/news/nvidia-unveils-world-s-fastest-most-efficient-accelerators-powers-world-s-no-1-supercomputer)、昆仑芯官方 [K100](https://www.kunlunxin.com/product/687.html) / [K200](https://www.kunlunxin.com/product/686.html) 与 [百度 Product Brief](https://paddlelite-demo.bj.bcebos.com/devices/baidu/K100_K200_spec.pdf) | 2026-12-09；K100/K200 当前闲鱼价 ¥288/¥800 来自用户提供的人工快照，未找到史低，史低字段留空；K20 按约 90 元媒体行情及百元视频记录 |
| Quadro GP100 | [NVIDIA 官方数据表](https://www.nvidia.com/content/dam/en-zz/Solutions/design-visualization/productspage/quadro/quadro-desktop/quadro-pascal-gp100-data-sheet-us-nv-704562-r1.pdf)、[丽台规格页](https://www.leadtek.com/eng/products/workstation_graphics(2)/NVIDIA_Quadro_GP100(10776)/detail) 与 [TechPowerUp 条目](https://www.techpowerup.com/gpu-specs/quadro-gp100.c2994) | 2026-12-07；官方 FP64/FP32/FP16 为 5.2/10.3/20.7 TFLOPS，FP16 是 CUDA 矢量吞吐而非 Tensor Core；双卡 NVLink 按 80 GB/s 双向口径 |
| DRIVE PG199 / DRIVE A100 | [TechPowerUp 条目](https://www.techpowerup.com/gpu-specs/drive-pg199-prod.c3967) 与 [nvidia-smi 实机记录](https://forums.servethehome.com/index.php?threads/automotive-a100-sxm2-for-fsd-nvidia-drive-a100.43196/page-4) 交叉核验 6144 CUDA、96 SM、1260 MHz、32GB/4096-bit；[四卡实机记录](https://leikoe.github.io/posts/automotive-gpu-maxxxing) 补充 SXM2、散热、供电和 NVLink 限制；[社区硬件文档](https://github.com/GypsumLabs/cmp170hx-zh/blob/main/docs/hardware/board-and-variants.md) 记录一次失败解锁 | 2026-12-07；FP64/FP32 采用第三方理论值，Tensor 与稀疏值按 GA100 每 SM 吞吐推算并显示 `≈`；DRIVE AGX 的 INT8 900 TOPS 未注明稀疏口径，只写入备注 |
| 同架构 / 同源精度倍率 | 脚本 `DERIVED`、`scale` 和 `sparsePair` 只补有明确依据的缺失值，前端以 `≈` 标识；推算值与已核验值互斥 | 不是厂商逐项公布值；无依据时保留 `—` |
| 低价 AI 硬件社区回答：[移动/扩容改装](https://www.zhihu.com/question/634145498/answer/2015771954234282297)、[整机与车规平台](https://www.zhihu.com/question/634145498/answer/2110056492313342194) | 2026-12-08 新增 39 条：第一篇 28 条、第二篇 11 条。原厂条目另附 NVIDIA、Apple、IBM、华为等规格来源；扩容、移动芯片桌面改装、170HX 解锁和 3090m 线索均标为社区/未核验，并通过 `baseGpuId`、`variantType` 和解锁字段关联原型 | 不把改装容量当原厂 SKU，不继承改装整卡价格、功耗或未证实算力；多卡系统的合计指标明确标注，3090m 不填推测规格 |

所有算力按稠密、不含结构化稀疏口径写入独立字段；FP16/BF16 采用 FP32 累加口径。`×` 表示无原生支持，`—` 表示未公布或未核验，两者都不是 0。FP64、FP32、TF32、FP16、BF16、FP8、FP4 使用 TFLOPS，INT8 使用 TOPS。更新命令为 `npm run gpu-compute`；离线复现使用 `node scripts/sync-gpu-compute.mjs --offline`，加 `--dry-run` 可不写回。

## 🗓 数据快照时间线

| 数据集 | 快照日期 | 说明 |
| :--- | :--- | :--- |
| `data/models.json` 模型价格/参数 | 2026-08-06（167/167，全量核验通过） | 由 `scripts/enrich_model_data.py --write --online` 生成；2026-08-06 补录 8 月流行波：GPT-5.6 Sol/Terra/Luna、GPT Astra（内部）、Claude Opus 5、Claude Mythos 5（内部）、Claude Sonnet 5、Gemini 3.5/3.6 Flash、Kimi K3（2.8T/104B）、Qwen3.8-Max（2.4T/95B）、GLM-5.2（744B/40B） |
| `data/models.json` 增量新模型 | 2026-09-26（+64 条，合计 231 条） | 前 63 条取 `https://openrouter.ai/api/v1/models` 当日快照，按 `created >= 2026-08-01` 且 id 未收录筛选；`:batch`/`:free` 档位折进 `notes` 不单独成行，`~*-latest` 滚动别名跳过，仅有 `:free` 档的模型（LFM2.5-2.6B、Dots3-Note Preview、Ling 3.0 Flash Sante）保留并标注。仅核验厂商/名称/模态/上下文/OpenRouter 单价；参数与 Arena Elo 未补。第 64 条 `qwen/qwen3.8-flash-next` 为人工 curated 行（同步写入 `data/model-overrides.json`），来源见上方「开源权重与架构来源」；该模型不在 OpenRouter 上架，脚本会报预期内的 `missingCatalogChecks` 警告，非数据错误 |
| `data/models.json` Arena Elo | 2026-08-01（arena.ai 文本榜全量快照，386 个模型） | arena.ai 已改为 SSR 表格，脚本 `extract_arena_elo_data` 可直接解析（优先读 `.cache/model-sources/arena_text_leaderboard.json` 浏览器快照）；xhigh/max/high 等模式变体经 `ARENA_ELO_ALIASES` 映射到 API 基础模型；仅 gpt-5.1-codex-mini 仍为 2026-05-21 旧值（已下榜，记录中带警示备注） |
| `data/agent-tools.json` 工具数据 | 2026-08-06：新增 Google Antigravity、腾讯 WorkBuddy；移除通义灵码（2026-05-20 升级为 Qoder CN），Qoder 更新为国产多模型支持；其余核验于 2026-08-06 / 2026-05-19 | 套餐价格随计划变化，使用前请抽查官方页；Windsurf 已并入 Cognition/Devin 统一订阅体系 |
| `data/subscriptions.json` 国内订阅 | 2026-11-13（90 档 / 4 类 / 28 厂商） | 新收录：C 端助手、编程订阅、API 平台、算力租赁；各行带 source/asOf/verified，详见上方「国内订阅与算力价格」 |
| `data/gpus.json` 浮点/整数算力 | 2026-12-07（296 条；83 条匹配公开数据集，15 条厂商规格人工修正） | 稠密/稀疏分列，含来源、已核验字段、推算字段与不支持标记；详见上方「硬件算力与规格」 |
| `data/gpus.json` 硬件与社区变体 | 2026-12-09（343 条） | 两篇知乎低价 AI 硬件回答补入 39 条；另新增 Atlas 300I（3000）、300V、300V Pro 48GB 并修正 300I Pro / 300V Pro 24GB；补充 Tesla K20、昆仑芯 K100/K200。原厂规格与社区改装/解锁记录分层，24GB 部件推算值与官方 48GB 规格分开标记 |
| `data/gpus.json` / `data/prices.json` GPU 价格 | 2026-08-05 新增 5 条（RTX 5060/RX 9060 XT/M4 Ultra/B300/MI325X）；其余为 2026-04~2026-05 人工报价快照 | 新增 GPU 价格为 MSRP，二手/市场价需另行更新 |
| `data/gpu-historical-lows.json` 社区史低价 | 2026-12-09（192 条硬件记录、222 条来源） | 覆盖矿卡、计算卡、消费/专业 GPU、部分国产加速卡、CPU、FPGA 与整机；价格发生时间逐条记录，不以采集日冒充低价日期；约数和上限有独立 qualifier |
| GitHub Stars | 2026-08-06 | 见上方 Agent Coding Tools 备注 |

---
*Last Updated: 2026-12-08*
