# WorkspaceBuilder

<div align="center">

**Modern Software Architecture & Complete Workspace Scaffolding Platform + Provider-Agnostic AI Plugin**

منصة متكاملة لتصميم وتوليد مساحات العمل والمشاريع البرمجية الحديثة وفق أحدث المعماريات وأنماط التصميم لعام 2026 — عبر **واجهة ويب تفاعلية (عربي / English)**، و**أداة CLI**، و**إضافة ذكاء اصطناعي مستقلة (AI Plugin & MCP Server)** تعمل مع أي مزوّد نماذج.

[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?logo=githubactions&logoColor=white)](./.github/workflows/ci.yml)
[![GitHub Pages](https://img.shields.io/badge/Web_Studio-GitHub_Pages_Ready-6366F1?logo=githubpages&logoColor=white)](./.github/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/Node.js-%3E%3D20-339933?logo=nodedotjs&logoColor=white)](./package.json)

</div>

---

## المحتويات / Table of Contents
1. [نبذة عن المشروع (Overview)](#1-نبذة-عن-المشروع--overview)
2. [مميزات المنصة (Key Features)](#2-مميزات-المنصة--key-features)
3. [هيكل المستودع (Monorepo Structure)](#3-هيكل-المستودع--monorepo-structure)
4. [التثبيت والتشغيل السريع (Quick Start)](#4-التثبيت-والتشغيل-السريع--quick-start)
5. [طريقة الاستخدام التفصيلية (Detailed Usage Guide)](#5-طريقة-الاستخدام-التفصيلية--detailed-usage-guide)
   - [أولاً: استوديو الويب التفاعلي (Web Studio UI)](#أولا-استوديو-الويب-التفاعلي-web-studio-ui)
   - [ثانياً: أداة سطر الأوامر (Interactive & Scriptable CLI)](#ثانيا-أداة-سطر-الأوامر-cli)
   - [ثالثاً: الـ AI Plugin المستقل وخادم MCP (مع أي مزوّد نماذج)](#ثالثا-الـ-ai-plugin-المستقل-وخادم-mcp)
6. [كتالوج اللغات والمعماريات وأنماط التصميم (Catalog)](#6-كتالوج-اللغات-والمعماريات-وأنماط-التصميم)
7. [النشر على GitHub Pages](#7-النشر-التلقائي-على-github-pages)

---

## 1. نبذة عن المشروع | Overview

يعاني المطورون والفرق الهندسية عند بداية كل مشروع جديد من ضياع ساعات طويلة في إعداد المجلدات، اختيار المعمارية المناسبة، ربط Docker و CI/CD، وتوحيد أسلوب الكود — مما يؤدي إلى مشاريع عشوائية تختلف بنيتها في كل مرة.

**WorkspaceBuilder** يحل هذه المشكلة جذرياً عبر محرك موحّد يأخذك في تدفق منظم لاختيار:
- **اللغات وأطر العمل** (7 لغات برمجية + 14 إطار عمل + دعم Polyglot Monorepo بـ Turborepo).
- **المعمارية البرمجية** (9 معماريات حديثة مرتبة حسب الانتشار الصناعي في 2026).
- **أنماط التصميم (Design Patterns)** (22 نمطاً حديثاً يولّد لكل منها **كوداً حقيقياً جاهزاً للعمل** وليس مجلدات فارغة).
- **البنية التحتية والـ DevOps** (قواعد البيانات، وسطاء الرسائل، Docker، Kubernetes، Terraform، GitHub Actions / GitLab CI، OpenTelemetry).
- **التوثيق الذكي وقواعد الـ AI** (`ARCHITECTURE.md` مع مخططات Mermaid + سجلات `docs/adr/` + ملفات `AGENTS.md` و `.cursor/rules` لضبط مساعدات الذكاء الاصطناعي).

وبالتوازي، يوفر حزمة **`@workspace-builder/ai-plugin`** المستقلة تماماً عن أي شركة ذكاء اصطناعي، لتوليد وتصميم المشاريع باللغة الطبيعية (بالعربية أو الإنجليزية) عبر **OpenAI، Google Gemini، Anthropic Claude، نماذج Ollama المحلية، أو أي مزوّد متوافق مع OpenAI**، بالإضافة إلى خادم **MCP** قياسي.

---

## 2. مميزات المنصة | Key Features

- **محرك مشترك واحد (`@workspace-builder/core`)**: يغذي الويب والـ CLI والـ AI Plugin بنفس الدقة والجودة دون أي تكرار.
- **مستشار توافق معماري ذكي (Smart Compatibility Advisor)**: ينبّهك تلقائياً إذا اخترت معمارية معقدة لمشروع MVP (مثل Microservices + Saga لمشروع صغير) أو أنماطاً تحتاج Message Broker غير مفعّل، ويقترح الخيار الأمثل بضغطة زر.
- **جلب حي لأحدث إصدارات المكتبات (Live Version Resolver)**: يتصل مباشرة بـ `npm` و`PyPI` و`crates.io` و`pub.dev` لجلب أحدث إصدار مستقر وقت التوليد، مع Fallback فوري عند العمل بدون إنترنت.
- **استوديو ويب ثنائي اللغة (العربية RTL / English LTR)**: يضم 3 واجهات متخصصة (مصمم المشروع، مستعرض الملفات والكود بأسلوب VS Code، ومركز التصدير والـ AI) مع تحميل فوري بصيغة `.zip`.
- **مدقق صحة المشاريع الحالية (`workspace-builder audit`)**: يفحص أي مستودع برمجي موجود على جهازك ويعطيه تقييماً من `100` (`Grade A–F`) مع نصائح عملية لتحسينه.
- **قوالب قياسية قابلة للمشاركة (`workspace.blueprint.json`)**: احفظ إعدادات فريقك في ملف JSON واحد ليستخدمه كل أعضاء الفريق في المشاريع القادمة.

---

## 3. هيكل المستودع | Monorepo Structure

```text
WorkspaceBuilder/
├── .github/workflows/
│   ├── ci.yml                      # فحص تلقائي للبناء والأنواع والاختبارات
│   └── deploy-pages.yml            # نشر تلقائي لاستوديو الويب على GitHub Pages
├── docs/
│   ├── RESEARCH-PATTERNS-2026.md   # البحث الهندسي الشامل للمعماريات وأنماط التصميم الحديثة
│   └── DESIGN.md                   # وثيقة التصميم والمواصفات الفنية للمنصة
└── packages/
    ├── core/                       # @workspace-builder/core — المحرك المشترك والكتالوج والمولدات والمدقق
    ├── web/                        # @workspace-builder/web — استوديو الويب التفاعلي (React 19 + Vite + JSZip)
    ├── cli/                        # @workspace-builder/cli — أداة سطر الأوامر التفاعلية والمدقق
    └── ai-plugin/                  # @workspace-builder/ai-plugin — إضافة الـ AI المستقلة وخادم MCP
```

---

## 4. التثبيت والتشغيل السريع | Quick Start

المتطلبات: **Node.js >= 20** و **pnpm >= 9**.

```bash
# 1. استنساخ المستودع
git clone https://github.com/lordmustafa/WorkspaceBuilder.git
cd WorkspaceBuilder

# 2. تثبيت الحزم
pnpm install

# 3. بناء جميع الحزم (Core + CLI + Web + AI Plugin)
pnpm build

# 4. تشغيل جميع الاختبارات (16 اختباراً شاملاً عبر الـ 4 حزم)
pnpm test
```

---

## 5. طريقة الاستخدام التفصيلية | Detailed Usage Guide

### أولاً: استوديو الويب التفاعلي (Web Studio UI)

لتشغيل واجهة الويب محلياً:
```bash
pnpm dev:web
```
ثم افتح المتصفح على `http://localhost:5173`:
1. **مصمم المشروع (Builder Wizard)**:
   - اختر من **8 قوالب جاهزة (Presets)** بضغطة زر، أو امشِ بالخطوات الخمس (هوية المشروع والوحدات -> اللغات والأطر -> المعمارية -> أنماط التصميم -> البنية التحتية).
   - أضف وحدات مجال مشروعك الحقيقية كـ Chips (مثل `patients`, `appointments`, `billing`) ليتم توليد مجلداتها وكودها تلقائياً.
2. **مستعرض الملفات والكود (Code & Tree Explorer)**:
   - تصفّح شجرة المجلدات الكاملة وافتح أي ملف لقراءة الكود الفعلي المولّد مع أرقام الأسطر وزر النسخ والبحث الفوري.
3. **التصدير والـ CLI والـ AI (Export Hub)**:
   - حمّل المشروع كاملاً كملف **`.zip`**، أو صدّر/استورد ملف **`Blueprint JSON`**، أو انسخ أمر الـ **CLI** أو أمر الـ **AI Plugin** جاهزاً.

---

### ثانياً: أداة سطر الأوامر (CLI)

#### 1. الوضع التفاعلي الكامل (Interactive Wizard)
```bash
pnpm cli
```

#### 2. التوليد السريع بالأوامر (Scriptable / CI Mode)
```bash
# إنشاء مشروع من قالب جاهز مع وحدات مجال مخصصة
node packages/cli/dist/index.js create clinic-platform \
  --preset saas-modular-monolith \
  --domains patients,appointments,billing \
  --out ./clinic-platform

# معاينة الشجرة وتقرير التوافق بدون كتابة ملفات على القرص (--dry-run)
node packages/cli/dist/index.js create shop-web \
  --type fullstack --scale startup \
  --lang typescript --framework nextjs \
  --arch feature-sliced-design \
  --patterns atomic-design,compound-components,server-actions-optimistic,schema-validation \
  --dry-run

# استعراض القوالب الجاهزة أو كتالوج المعماريات والأنماط
node packages/cli/dist/index.js presets
node packages/cli/dist/index.js catalog architectures
node packages/cli/dist/index.js catalog patterns

# تدقيق وفحص جودة أي مشروع موجود على جهازك
node packages/cli/dist/index.js audit ./clinic-platform
```

---

### ثالثاً: الـ AI Plugin المستقل وخادم MCP

حزمة `@workspace-builder/ai-plugin` مصممة بدون أي ارتباط احتكاري بشركة معينة (Zero Vendor Lock-in)، وتعمل مع أي نموذج ذكاء اصطناعي:

#### أ) عبر سطر أوامر الذكاء الاصطناعي (`workspace-ai`)
اكتب فكرة مشروعك بالعربية أو الإنجليزية وسيقوم الذكاء الاصطناعي باختيار اللغات والمعمارية والـ Patterns واستخراج الـ Domains وبناء الـ Workspace كاملة:

```bash
# 1. باستخدام Google Gemini
GEMINI_API_KEY="your-key" node packages/ai-plugin/dist/cli.js generate \
  "اريد بناء منصة حجز عيادات متعددة المستأجرين مع فواتير وتنبيهات" \
  --provider gemini --model gemini-2.5-flash --out ./clinic-saas

# 2. باستخدام OpenAI
OPENAI_API_KEY="your-key" node packages/ai-plugin/dist/cli.js generate \
  "High-throughput fintech ledger API in Go with Kafka and Outbox" \
  --provider openai --model gpt-4o-mini --out ./ledger-api

# 3. باستخدام Anthropic Claude
ANTHROPIC_API_KEY="your-key" node packages/ai-plugin/dist/cli.js generate \
  "Modern e-commerce storefront with Next.js and Feature-Sliced Design" \
  --provider anthropic --out ./storefront

# 4. محلياً 100% ومجاناً بدون إنترنت عبر Ollama
node packages/ai-plugin/dist/cli.js generate \
  "FastAPI AI document analysis service with Hexagonal architecture" \
  --provider ollama --model qwen2.5-coder:7b --out ./doc-ai

# 5. مع أي مزوّد متوافق مع OpenAI (OpenRouter, Groq, DeepSeek, Together, vLLM, LM Studio)
AI_API_KEY="your-key" node packages/ai-plugin/dist/cli.js generate \
  "Rust Axum telemetry backend" \
  --provider openai-compatible \
  --base-url https://openrouter.ai/api/v1 \
  --model deepseek/deepseek-chat \
  --out ./telemetry-rs
```

#### ب) كخادم MCP قياسي (Claude Desktop / Cursor / Antigravity / Windsurf)
أضف الإعداد التالي إلى ملف إعدادات الـ MCP في محررك أو مساعدك الذكي ليكتسب فوراً 5 أدوات (`list_workspace_catalog`, `recommend_and_validate`, `preview_workspace`, `generate_workspace`, `audit_workspace`):

```json
{
  "mcpServers": {
    "workspace-builder": {
      "command": "node",
      "args": ["/absolute/path/to/WorkspaceBuilder/packages/ai-plugin/dist/mcp/server.js"]
    }
  }
}
```

#### ج) برمجياً داخل تطبيقاتك (SDK + Automatic Provider Failover)
```ts
import {
  createAIProvider,
  FallbackAIProvider,
  WorkspaceAIPlugin,
  getToolSchemas,
} from '@workspace-builder/ai-plugin';

// تبديل تلقائي ذكي إذا تعطل المزوّد الأول ينتقل للثاني ثم للنموذج المحلي!
const provider = new FallbackAIProvider([
  createAIProvider({ provider: 'gemini', model: 'gemini-2.5-flash', apiKey: process.env.GEMINI_API_KEY }),
  createAIProvider({ provider: 'openai', model: 'gpt-4o-mini', apiKey: process.env.OPENAI_API_KEY }),
  createAIProvider({ provider: 'ollama', model: 'qwen2.5-coder:7b' }),
]);

const plugin = new WorkspaceAIPlugin(provider);
const result = await plugin.designFromPrompt(
  'ابني نظام إدارة مستودعات وطلبات وشحن بمعمارية Modular Monolith',
  { targetDir: './wms-platform' }
);

console.log(result.summary);
console.log('Files generated:', result.workspace.stats.totalFiles);

// أو تصدير تعريفات الأدوات لأي إطار عمل خارجي (LangChain, CrewAI, Custom Agents)
const openAiTools = getToolSchemas('openai');
const anthropicTools = getToolSchemas('anthropic');
const geminiTools = getToolSchemas('gemini');
```

---

## 6. كتالوج اللغات والمعماريات وأنماط التصميم

| البُعد | الخيارات المدعومة |
|---|---|
| **اللغات (7)** | `TypeScript`, `Python`, `Go`, `Rust`, `Dart (Flutter)`, `C# (.NET 9)`, `Java (Spring Boot 3)` |
| **أطر العمل (14)** | `Next.js`, `React + Vite`, `Hono`, `NestJS`, `Fastify`, `Express`, `FastAPI`, `Django`, `Go + Chi`, `Go + Fiber`, `Rust + Axum`, `Flutter`, `ASP.NET Minimal APIs`, `Spring Boot Modulith` |
| **المعماريات (9)** | `Modular Monolith + Vertical Slices` *(الأكثر توصية 2026)*, `Modular Monolith`, `Vertical Slice (VSA)`, `Feature-Sliced Design (FSD)`, `Clean Architecture`, `Hexagonal (Ports & Adapters)`, `DDD`, `Event-Driven Microservices`, `Layered / N-Tier` |
| **أنماط التصميم (22)** | **Backend & Domain:** `Result/Either`, `CQRS`, `Repository & UoW`, `Dependency Injection`, `Strategy`, `Mediator`, `Decorator/Middleware`, `Factory & Builder`, `Specification`, `Domain Events` <br/> **Distributed & Resilience:** `Transactional Outbox`, `Saga`, `Idempotency Key`, `Circuit Breaker & Backoff`, `BFF / API Gateway` <br/> **Frontend & Mobile:** `Atomic Design`, `Compound Components`, `Optimistic UI & Server Actions`, `Finite State Machine`, `Riverpod / BLoC UDF` <br/> **AI & Validation:** `Provider-Agnostic AI Adapter`, `Schema-First Validation` |
| **القوالب الجاهزة (8)** | `saas-modular-monolith`, `nextjs-fsd-fullstack`, `enterprise-event-driven`, `python-ai-fastapi`, `go-hexagonal-api`, `rust-axum-clean`, `flutter-clean-mobile`, `polyglot-enterprise-monorepo` |

للاطلاع على التفاصيل الهندسية الكاملة لكل معمارية ونمط، راجع [docs/RESEARCH-PATTERNS-2026.md](./docs/RESEARCH-PATTERNS-2026.md).

---

## 7. النشر التلقائي على GitHub Pages

المشروع مجهّز مسبقاً للنشر التلقائي على **GitHub Pages** دون الحاجة لأي تعديل في المسارات (`base: './'` مفعّل في Vite + ملف Workflow جاهز في [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml)):

1. ارفع المستودع إلى حسابك في GitHub على الفرع `main`.
2. من إعدادات المستودع في GitHub افتح **Settings -> Pages**.
3. تحت قسم **Build and deployment -> Source** اختر **GitHub Actions**.
4. سيعمل الـ Workflow تلقائياً ويبني `@workspace-builder/core` + `@workspace-builder/web` وينشر الاستوديو التفاعلي مباشرة على الرابط:
   `https://lordmustafa.github.io/WorkspaceBuilder/`

---

## الرخصة | License

مرخّص تحت رخصة [MIT](./LICENSE).
