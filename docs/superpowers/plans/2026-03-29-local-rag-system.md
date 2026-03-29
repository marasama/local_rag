# Local RAG System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local RAG pipeline that extracts text from ~1495 PDFs and TXT files, vectorizes them via Ollama (`mxbai-embed-large`), stores in Qdrant, and exposes semantic + categorical search through an MCP server for Antigravity & Claude Code.

**Architecture:** Incremental ingestion pipeline reads PDFs/TXTs from `notlar/` (40 categorized subfolders), chunks text (~1500 chars with 200 char overlap due to mxbai-embed-large's 512 token limit), embeds via Ollama REST API, and upserts into Qdrant (1024-dim vectors). A separate MCP server process connects via stdio transport and exposes 5 tools.

**Tech Stack:** Node.js v22, TypeScript, `pdf-parse`, Ollama + `mxbai-embed-large` (1024 dims), Qdrant (Docker) + `@qdrant/js-client-rest`, `@modelcontextprotocol/sdk` (stdio), Node.js built-in test runner

---

## System Info

| Component | Value |
|---|---|
| OS | Ubuntu 24.04.4 LTS |
| CPU | i7-11800H (16 threads) |
| GPU | RTX 3050 Ti |
| RAM | 32GB |
| Node.js | v22.22.0 |
| Source Data | `notlar/` — 1495 PDFs + 2 TXTs, ~18GB, English, no OCR |

## File Structure

```
local_rag/
├── src/
│   ├── config.ts                 # Configuration constants
│   ├── extractors/
│   │   ├── pdf-extractor.ts      # PDF → page-level text
│   │   └── txt-extractor.ts      # TXT → text
│   ├── chunker.ts                # Overlap-based text splitter
│   ├── metadata.ts               # Path + PDF metadata extraction
│   ├── embedder.ts               # Ollama embedding wrapper
│   ├── qdrant.ts                 # Qdrant CRUD + search
│   ├── tracker.ts                # JSON ingestion state tracker
│   ├── ingest.ts                 # CLI ingestion pipeline
│   └── mcp-server.ts             # MCP server (5 tools)
├── tests/                        # Test files (node:test)
├── data/ingestion-state.json     # Processed files state
├── docker-compose.yml            # Qdrant
├── package.json
├── tsconfig.json
└── notlar/                       # 40 subdirectories of PDFs
```

## Chunking Strategy

`mxbai-embed-large` = 512 token context (~2048 chars English):
- **Chunk:** 1500 chars (~375 tokens)
- **Overlap:** 200 chars (~50 tokens)
- **Split priority:** paragraph → sentence → word boundary
- **Chunk ID:** `{relativePath}_chunk_{index}`

## Metadata Per Chunk

`file_path`, `file_name`, `category` (1st-level dir), `subcategory` (2nd-level dir or null), `page_number`, `chunk_index`, `total_chunks`, `title` (PDF metadata), `author` (PDF metadata), `text`

## MCP Tools

| Tool | Purpose | Required Params |
|---|---|---|
| `search_documents` | Semantic search all docs | `query`, `limit?` |
| `search_by_category` | Semantic search within category | `query`, `category`, `limit?` |
| `list_categories` | All categories + chunk counts | — |
| `list_documents` | Documents list, filterable | `category?`, `limit?` |
| `get_document_info` | Single doc metadata | `file_path` |

---

## Task 1: Project Initialization

**Files:** Create: `package.json`, `tsconfig.json`, `docker-compose.yml`, `src/config.ts`

- [ ] **Step 1: Init project and install deps**

```bash
cd /home/abdul/Desktop/local_rag
npm init -y
npm install pdf-parse ollama @qdrant/js-client-rest @modelcontextprotocol/sdk zod
npm install -D typescript @types/node @types/pdf-parse tsx
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022", "module": "Node16", "moduleResolution": "Node16",
    "outDir": "./dist", "rootDir": "./src", "strict": true,
    "esModuleInterop": true, "skipLibCheck": true,
    "resolveJsonModule": true, "declaration": true, "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 3: Add `"type": "module"` and scripts to package.json**

```json
{
  "type": "module",
  "scripts": {
    "build": "tsc",
    "ingest": "tsx src/ingest.ts",
    "mcp": "tsx src/mcp-server.ts",
    "test": "tsx --test tests/*.test.ts"
  }
}
```

- [ ] **Step 4: Create docker-compose.yml**

```yaml
services:
  qdrant:
    image: qdrant/qdrant:latest
    ports:
      - "6333:6333"
      - "6334:6334"
    volumes:
      - qdrant_data:/qdrant/storage
    restart: unless-stopped
volumes:
  qdrant_data:
```

- [ ] **Step 5: Create src/config.ts**

```typescript
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

export const CONFIG = {
  NOTLAR_DIR: path.join(PROJECT_ROOT, "notlar"),
  STATE_FILE: path.join(PROJECT_ROOT, "data", "ingestion-state.json"),
  QDRANT_URL: "http://127.0.0.1:6333",
  COLLECTION_NAME: "local_rag",
  VECTOR_SIZE: 1024,
  OLLAMA_HOST: "http://127.0.0.1:11434",
  EMBEDDING_MODEL: "mxbai-embed-large",
  CHUNK_SIZE: 1500,
  CHUNK_OVERLAP: 200,
  BATCH_SIZE: 10,
  SUPPORTED_EXTENSIONS: [".pdf", ".txt"],
} as const;
```

- [ ] **Step 6: Start Qdrant**

```bash
docker compose up -d
curl http://127.0.0.1:6333/collections
# Expected: {"result":{"collections":[]},"status":"ok"}
```

- [ ] **Step 7: Install Ollama + pull model**

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull mxbai-embed-large
ollama list  # verify model listed
```

- [ ] **Step 8: Commit**

```bash
git init && echo "node_modules/\ndist/\ndata/" > .gitignore
git add . && git commit -m "chore: project init with deps, config, docker-compose"
```

---

## Task 2: Text Extractors

**Files:** Create: `src/extractors/pdf-extractor.ts`, `src/extractors/txt-extractor.ts`, `tests/extractors.test.ts`

- [ ] **Step 1: Write extractor tests**

```typescript
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractPdfText } from "../src/extractors/pdf-extractor.js";
import { extractTxtText } from "../src/extractors/txt-extractor.js";
import fs from "node:fs/promises";
import path from "node:path";

describe("PDF Extractor", () => {
  it("extracts text and metadata from a PDF", async () => {
    const result = await extractPdfText(
      path.join(process.cwd(), "notlar/Algorithms/Vatansever_algoritma.pdf")
    );
    assert.ok(result.pages.length > 0);
    assert.ok(result.pages[0].text.length > 0);
    assert.ok(result.totalPages > 0);
  });
  it("throws for non-existent file", async () => {
    await assert.rejects(() => extractPdfText("/nonexistent.pdf"), { code: "ENOENT" });
  });
});

describe("TXT Extractor", () => {
  it("extracts text from TXT file", async () => {
    const tmp = path.join(process.cwd(), "tests", "tmp.txt");
    await fs.writeFile(tmp, "Hello\nWorld");
    const result = await extractTxtText(tmp);
    assert.ok(result.text.includes("Hello"));
    await fs.unlink(tmp);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL** → `npm test`

- [ ] **Step 3: Implement pdf-extractor.ts**

```typescript
import fs from "node:fs/promises";
import pdf from "pdf-parse";

export interface PdfPage { pageNumber: number; text: string; }
export interface PdfExtractResult {
  pages: PdfPage[];
  totalPages: number;
  metadata: { title: string | null; author: string | null; subject: string | null };
}

export async function extractPdfText(filePath: string): Promise<PdfExtractResult> {
  const buffer = await fs.readFile(filePath);
  const pages: PdfPage[] = [];
  let idx = 0;

  const data = await pdf(buffer, {
    pagerender: (pageData: any) =>
      pageData.getTextContent().then((tc: any) => {
        const text = tc.items.map((i: any) => i.str).join(" ").replace(/\s+/g, " ").trim();
        pages.push({ pageNumber: ++idx, text });
        return text;
      }),
  });

  return {
    pages,
    totalPages: data.numpages,
    metadata: {
      title: data.info?.Title || null,
      author: data.info?.Author || null,
      subject: data.info?.Subject || null,
    },
  };
}
```

- [ ] **Step 4: Implement txt-extractor.ts**

```typescript
import fs from "node:fs/promises";

export interface TxtExtractResult { text: string; }

export async function extractTxtText(filePath: string): Promise<TxtExtractResult> {
  return { text: await fs.readFile(filePath, "utf-8") };
}
```

- [ ] **Step 5: Run tests — expect PASS** → `npm test`

- [ ] **Step 6: Commit** → `git add src/extractors/ tests/ && git commit -m "feat: PDF and TXT extractors"`

---

## Task 3: Text Chunker

**Files:** Create: `src/chunker.ts`, `tests/chunker.test.ts`

- [ ] **Step 1: Write chunker tests**

```typescript
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { chunkText } from "../src/chunker.js";

describe("chunkText", () => {
  it("returns single chunk for short text", () => {
    assert.equal(chunkText("Short.", 1500, 200).length, 1);
  });
  it("splits long text with overlap", () => {
    const text = "A".repeat(500) + ". " + "B".repeat(500) + ". " + "C".repeat(500);
    const chunks = chunkText(text, 600, 100);
    assert.ok(chunks.length >= 2);
  });
  it("no empty chunks", () => {
    const chunks = chunkText("Hello.\n\nWorld.\n\nTest.", 1500, 200);
    chunks.forEach((c) => assert.ok(c.trim().length > 0));
  });
});
```

- [ ] **Step 2: Run tests — FAIL** → `npm test`

- [ ] **Step 3: Implement chunker.ts**

```typescript
export function chunkText(text: string, maxSize = 1500, overlap = 200): string[] {
  const t = text.trim();
  if (!t) return [];
  if (t.length <= maxSize) return [t];

  const chunks: string[] = [];
  let start = 0;

  while (start < t.length) {
    let end = Math.min(start + maxSize, t.length);
    if (end < t.length) {
      const seg = t.slice(start, end);
      const pb = seg.lastIndexOf("\n\n");
      if (pb > maxSize * 0.3) { end = start + pb; }
      else {
        const sm = seg.match(/.*[.!?]\s/s);
        if (sm && sm[0].length > maxSize * 0.3) { end = start + sm[0].length; }
        else {
          const sp = seg.lastIndexOf(" ");
          if (sp > maxSize * 0.3) { end = start + sp; }
        }
      }
    }
    const chunk = t.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    const nextStart = end - overlap;
    start = nextStart <= start ? end : nextStart;
  }
  return chunks;
}
```

- [ ] **Step 4: Run tests — PASS** → `npm test`
- [ ] **Step 5: Commit** → `git add src/chunker.ts tests/chunker.test.ts && git commit -m "feat: text chunker with overlap"`

---

## Task 4: Metadata Extractor

**Files:** Create: `src/metadata.ts`, `tests/metadata.test.ts`

- [ ] **Step 1: Write tests**

```typescript
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractPathMetadata } from "../src/metadata.js";

describe("extractPathMetadata", () => {
  const base = "/home/abdul/Desktop/local_rag/notlar";
  it("extracts category from 1st-level dir", () => {
    const m = extractPathMetadata(`${base}/Algorithms/book.pdf`, base);
    assert.equal(m.category, "Algorithms");
    assert.equal(m.subcategory, null);
    assert.equal(m.fileName, "book.pdf");
    assert.equal(m.filePath, "Algorithms/book.pdf");
  });
  it("extracts subcategory from 2nd-level dir", () => {
    const m = extractPathMetadata(`${base}/Security/Ethical Hacking/book.pdf`, base);
    assert.equal(m.category, "Security");
    assert.equal(m.subcategory, "Ethical Hacking");
  });
});
```

- [ ] **Step 2: Run tests — FAIL** → `npm test`
- [ ] **Step 3: Implement metadata.ts**

```typescript
import path from "node:path";

export interface PathMetadata {
  filePath: string; fileName: string; category: string; subcategory: string | null;
}
export interface DocumentMetadata extends PathMetadata {
  title: string | null; author: string | null;
  pageNumber: number | null; chunkIndex: number; totalChunks: number;
}

export function extractPathMetadata(absPath: string, notlarDir: string): PathMetadata {
  const rel = path.relative(notlarDir, absPath);
  const parts = rel.split(path.sep);
  return {
    filePath: rel, fileName: path.basename(absPath),
    category: parts[0] || "uncategorized",
    subcategory: parts.length > 2 ? parts[1] : null,
  };
}

export function buildChunkMetadata(
  pm: PathMetadata, pdfMeta: { title: string | null; author: string | null } | null,
  pageNumber: number | null, chunkIndex: number, totalChunks: number
): DocumentMetadata {
  return { ...pm, title: pdfMeta?.title || null, author: pdfMeta?.author || null,
    pageNumber, chunkIndex, totalChunks };
}
```

- [ ] **Step 4: Run tests — PASS** → `npm test`
- [ ] **Step 5: Commit** → `git add src/metadata.ts tests/ && git commit -m "feat: metadata extractor"`

---

## Task 5: Ollama Embedding Client

**Files:** Create: `src/embedder.ts`, `tests/embedder.test.ts`

- [ ] **Step 1: Write tests** (requires Ollama running)

```typescript
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { embed, embedBatch } from "../src/embedder.js";

describe("Embedder", () => {
  it("generates 1024-dim vector", async () => {
    const v = await embed("test text");
    assert.equal(v.length, 1024);
  });
  it("batch embeds multiple texts", async () => {
    const vs = await embedBatch(["a", "b", "c"]);
    assert.equal(vs.length, 3);
    vs.forEach((v) => assert.equal(v.length, 1024));
  });
});
```

- [ ] **Step 2: Implement embedder.ts**

```typescript
import { Ollama } from "ollama";
import { CONFIG } from "./config.js";
const ollama = new Ollama({ host: CONFIG.OLLAMA_HOST });

export async function embed(text: string): Promise<number[]> {
  const r = await ollama.embed({ model: CONFIG.EMBEDDING_MODEL, input: text });
  return r.embeddings[0];
}
export async function embedBatch(texts: string[]): Promise<number[][]> {
  const r = await ollama.embed({ model: CONFIG.EMBEDDING_MODEL, input: texts });
  return r.embeddings;
}
```

- [ ] **Step 3: Run tests — PASS** (with Ollama running) → `npm test`
- [ ] **Step 4: Commit** → `git add src/embedder.ts tests/ && git commit -m "feat: Ollama embedding client"`

---

## Task 6: Qdrant Client

**Files:** Create: `src/qdrant.ts`, `tests/qdrant.test.ts`

- [ ] **Step 1: Write tests** (requires Qdrant running)

```typescript
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { ensureCollection, upsertPoints, searchSimilar, getCategories, deleteCollection } from "../src/qdrant.js";
const TC = "test_local_rag";

describe("Qdrant", () => {
  before(async () => { await ensureCollection(TC); });
  after(async () => { await deleteCollection(TC); });

  it("creates collection idempotently", async () => { await ensureCollection(TC); });
  it("upserts and searches", async () => {
    const v = Array.from({ length: 1024 }, () => Math.random());
    await upsertPoints(TC, [{ id: "t1", vector: v,
      payload: { file_path: "A/t.pdf", category: "A", text: "test" } }]);
    const r = await searchSimilar(TC, v, 1);
    assert.equal(r.length, 1);
    assert.equal(r[0].payload?.category, "A");
  });
});
```

- [ ] **Step 2: Implement qdrant.ts**

```typescript
import { QdrantClient } from "@qdrant/js-client-rest";
import { CONFIG } from "./config.js";
import crypto from "node:crypto";

const client = new QdrantClient({ url: CONFIG.QDRANT_URL });

export interface PointData { id: string; vector: number[]; payload: Record<string, unknown>; }
export interface SearchResult { score: number; payload: Record<string, unknown> | null; }

function toUuid(s: string): string {
  return crypto.createHash("md5").update(s).digest("hex")
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
}

export async function ensureCollection(name = CONFIG.COLLECTION_NAME) {
  const { collections } = await client.getCollections();
  if (!collections.some((c) => c.name === name)) {
    await client.createCollection(name, { vectors: { size: CONFIG.VECTOR_SIZE, distance: "Cosine" } });
    await client.createPayloadIndex(name, { field_name: "category", field_schema: "keyword" });
    await client.createPayloadIndex(name, { field_name: "file_path", field_schema: "keyword" });
  }
}

export async function upsertPoints(collection = CONFIG.COLLECTION_NAME, points: PointData[]) {
  await client.upsert(collection, { wait: true,
    points: points.map((p) => ({ id: toUuid(p.id), vector: p.vector, payload: p.payload })) });
}

export async function searchSimilar(collection = CONFIG.COLLECTION_NAME,
  vector: number[], limit = 10, categoryFilter?: string): Promise<SearchResult[]> {
  const filter = categoryFilter
    ? { must: [{ key: "category", match: { value: categoryFilter } }] } : undefined;
  const results = await client.search(collection, { vector, limit, with_payload: true, filter });
  return results.map((r) => ({ score: r.score, payload: (r.payload as Record<string, unknown>) || null }));
}

export async function getCategories(collection = CONFIG.COLLECTION_NAME) {
  const r = await client.scroll(collection, { limit: 10000,
    with_payload: { include: ["category"] }, with_vector: false });
  const counts = new Map<string, number>();
  for (const p of r.points) { const c = (p.payload as any)?.category; if (c) counts.set(c, (counts.get(c) || 0) + 1); }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getDocumentsByCategory(collection = CONFIG.COLLECTION_NAME, category?: string, limit = 50) {
  const filter = category ? { must: [{ key: "category", match: { value: category } }] } : undefined;
  const r = await client.scroll(collection, { limit, with_payload: { include: ["file_path", "file_name", "category", "title", "author"] }, with_vector: false, filter });
  const seen = new Set<string>(); const docs: Record<string, unknown>[] = [];
  for (const p of r.points) { const fp = (p.payload as any)?.file_path; if (fp && !seen.has(fp)) { seen.add(fp); docs.push(p.payload as Record<string, unknown>); } }
  return docs;
}

export async function getDocumentInfo(collection = CONFIG.COLLECTION_NAME, filePath: string) {
  const r = await client.scroll(collection, { limit: 1, with_payload: true, with_vector: false,
    filter: { must: [{ key: "file_path", match: { value: filePath } }] } });
  return r.points.length ? (r.points[0].payload as Record<string, unknown>) : null;
}

export async function deleteCollection(name: string) { await client.deleteCollection(name); }
```

- [ ] **Step 3: Run tests — PASS** → `npm test`
- [ ] **Step 4: Commit** → `git add src/qdrant.ts tests/ && git commit -m "feat: Qdrant client with search and category ops"`

---

## Task 7: Ingestion Tracker

**Files:** Create: `src/tracker.ts`, `tests/tracker.test.ts`

- [ ] **Step 1: Write tests**

```typescript
import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { IngestionTracker } from "../src/tracker.js";
import fs from "node:fs/promises";
const F = "./tests/test-state.json";

describe("IngestionTracker", () => {
  after(async () => { try { await fs.unlink(F); } catch {} });
  it("starts empty", async () => {
    const t = new IngestionTracker(F); await t.load();
    assert.equal(t.isProcessed("x.pdf"), false);
  });
  it("marks and persists", async () => {
    const t = new IngestionTracker(F); await t.load();
    t.markProcessed("a.pdf", 5); await t.save();
    const t2 = new IngestionTracker(F); await t2.load();
    assert.equal(t2.isProcessed("a.pdf"), true);
    assert.deepEqual(t2.getStats(), { processedFiles: 1, totalChunks: 5 });
  });
});
```

- [ ] **Step 2: Implement tracker.ts**

```typescript
import fs from "node:fs/promises";
import path from "node:path";

export class IngestionTracker {
  private state: { files: Record<string, { chunks: number; processedAt: string }> } = { files: {} };
  constructor(private filePath: string) {}

  async load() {
    try { this.state = JSON.parse(await fs.readFile(this.filePath, "utf-8")); } catch { this.state = { files: {} }; }
  }
  async save() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(this.state, null, 2));
  }
  isProcessed(fp: string) { return fp in this.state.files; }
  markProcessed(fp: string, chunks: number) {
    this.state.files[fp] = { chunks, processedAt: new Date().toISOString() };
  }
  getStats() {
    const f = Object.values(this.state.files);
    return { processedFiles: f.length, totalChunks: f.reduce((s, x) => s + x.chunks, 0) };
  }
}
```

- [ ] **Step 3: Run tests — PASS** → `npm test`
- [ ] **Step 4: Commit** → `git add src/tracker.ts tests/ && git commit -m "feat: ingestion tracker"`

---

## Task 8: Ingestion Pipeline CLI

**Files:** Create: `src/ingest.ts`

- [ ] **Step 1: Implement ingest.ts**

```typescript
import fs from "node:fs/promises";
import path from "node:path";
import { CONFIG } from "./config.js";
import { extractPdfText } from "./extractors/pdf-extractor.js";
import { extractTxtText } from "./extractors/txt-extractor.js";
import { chunkText } from "./chunker.js";
import { extractPathMetadata, buildChunkMetadata } from "./metadata.js";
import { embedBatch } from "./embedder.js";
import { ensureCollection, upsertPoints, PointData } from "./qdrant.js";
import { IngestionTracker } from "./tracker.js";

async function findFiles(dir: string, exts: string[]): Promise<string[]> {
  const files: string[] = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const fp = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...await findFiles(fp, exts));
    else if (exts.some((x) => e.name.toLowerCase().endsWith(x))) files.push(fp);
  }
  return files;
}

async function processFile(filePath: string): Promise<PointData[]> {
  const ext = path.extname(filePath).toLowerCase();
  const pm = extractPathMetadata(filePath, CONFIG.NOTLAR_DIR);
  let text: string; let pdfMeta: { title: string | null; author: string | null } | null = null;

  if (ext === ".pdf") {
    const r = await extractPdfText(filePath);
    text = r.pages.map((p) => p.text).join("\n\n");
    pdfMeta = { title: r.metadata.title, author: r.metadata.author };
  } else { text = (await extractTxtText(filePath)).text; }

  if (!text.trim()) { console.warn(`  ⚠ Empty: ${pm.filePath}`); return []; }

  const chunks = chunkText(text, CONFIG.CHUNK_SIZE, CONFIG.CHUNK_OVERLAP);
  const vectors = await embedBatch(chunks);

  return chunks.map((t, i) => ({
    id: `${pm.filePath}_chunk_${i}`,
    vector: vectors[i],
    payload: { ...buildChunkMetadata(pm, pdfMeta, null, i, chunks.length), text: t },
  }));
}

async function main() {
  console.log("🔍 Scanning...");
  const files = await findFiles(CONFIG.NOTLAR_DIR, [...CONFIG.SUPPORTED_EXTENSIONS]);
  console.log(`📄 ${files.length} files found`);

  const tracker = new IngestionTracker(CONFIG.STATE_FILE);
  await tracker.load();
  const todo = files.filter((f) => !tracker.isProcessed(path.relative(CONFIG.NOTLAR_DIR, f)));
  console.log(`📋 ${todo.length} to process (${files.length - todo.length} done)`);
  if (!todo.length) { console.log("✅ All done!"); return; }

  await ensureCollection();
  let ok = 0, err = 0;

  for (const filePath of todo) {
    const rel = path.relative(CONFIG.NOTLAR_DIR, filePath);
    try {
      process.stdout.write(`  [${ok + err + 1}/${todo.length}] ${rel}...`);
      const points = await processFile(filePath);
      for (let j = 0; j < points.length; j += 100)
        await upsertPoints(CONFIG.COLLECTION_NAME, points.slice(j, j + 100));
      tracker.markProcessed(rel, points.length);
      console.log(` ✅ ${points.length} chunks`);
      ok++;
    } catch (e) { console.log(` ❌ ${(e as Error).message}`); err++; }
    if ((ok + err) % CONFIG.BATCH_SIZE === 0) await tracker.save();
  }
  await tracker.save();
  console.log(`\n🏁 Done! OK: ${ok}, Errors: ${err}, Total chunks: ${tracker.getStats().totalChunks}`);
}

main().catch(console.error);
```

- [ ] **Step 2: Test with small run** → `npm run ingest`
- [ ] **Step 3: Commit** → `git add src/ingest.ts && git commit -m "feat: incremental ingestion pipeline"`

---

## Task 9: MCP Server

**Files:** Create: `src/mcp-server.ts`

- [ ] **Step 1: Implement mcp-server.ts**

```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { CONFIG } from "./config.js";
import { embed } from "./embedder.js";
import { searchSimilar, getCategories, getDocumentsByCategory, getDocumentInfo } from "./qdrant.js";

const server = new Server({ name: "local-rag", version: "1.0.0" }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    { name: "search_documents", description: "Semantic search across all vectorized academic documents. Returns relevant text chunks with source, category, author, score.",
      inputSchema: { type: "object" as const, properties: { query: { type: "string", description: "Natural language query" }, limit: { type: "number", description: "Max results (default 10)" } }, required: ["query"] } },
    { name: "search_by_category", description: "Semantic search within a specific category. Use list_categories to see options.",
      inputSchema: { type: "object" as const, properties: { query: { type: "string" }, category: { type: "string", description: "Exact category name" }, limit: { type: "number" } }, required: ["query", "category"] } },
    { name: "list_categories", description: "List all document categories with chunk counts.",
      inputSchema: { type: "object" as const, properties: {} } },
    { name: "list_documents", description: "List indexed documents, optionally filtered by category.",
      inputSchema: { type: "object" as const, properties: { category: { type: "string" }, limit: { type: "number" } } } },
    { name: "get_document_info", description: "Get metadata for a specific document by file path.",
      inputSchema: { type: "object" as const, properties: { file_path: { type: "string", description: "Relative path, e.g. 'Algorithms/book.pdf'" } }, required: ["file_path"] } },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    if (name === "search_documents") {
      const v = await embed(args?.query as string);
      const r = await searchSimilar(CONFIG.COLLECTION_NAME, v, Math.min((args?.limit as number) || 10, 50));
      return { content: [{ type: "text", text: JSON.stringify(r.map((x) => ({
        score: x.score.toFixed(4), text: (x.payload?.text as string)?.substring(0, 500),
        file: x.payload?.file_path, category: x.payload?.category, title: x.payload?.title,
        author: x.payload?.author, chunk: `${x.payload?.chunk_index}/${x.payload?.total_chunks}`,
      })), null, 2) }] };
    }
    if (name === "search_by_category") {
      const v = await embed(args?.query as string);
      const r = await searchSimilar(CONFIG.COLLECTION_NAME, v, Math.min((args?.limit as number) || 10, 50), args?.category as string);
      return { content: [{ type: "text", text: JSON.stringify(r.map((x) => ({
        score: x.score.toFixed(4), text: (x.payload?.text as string)?.substring(0, 500),
        file: x.payload?.file_path, title: x.payload?.title, author: x.payload?.author,
      })), null, 2) }] };
    }
    if (name === "list_categories") {
      return { content: [{ type: "text", text: JSON.stringify(await getCategories(), null, 2) }] };
    }
    if (name === "list_documents") {
      const docs = await getDocumentsByCategory(CONFIG.COLLECTION_NAME, args?.category as string | undefined, (args?.limit as number) || 50);
      return { content: [{ type: "text", text: JSON.stringify(docs, null, 2) }] };
    }
    if (name === "get_document_info") {
      const info = await getDocumentInfo(CONFIG.COLLECTION_NAME, args?.file_path as string);
      return info ? { content: [{ type: "text", text: JSON.stringify(info, null, 2) }] }
        : { content: [{ type: "text", text: "Document not found" }], isError: true };
    }
    return { content: [{ type: "text", text: `Unknown tool: ${name}` }], isError: true };
  } catch (e) { return { content: [{ type: "text", text: `Error: ${(e as Error).message}` }], isError: true }; }
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("🚀 Local RAG MCP Server running");
```

- [ ] **Step 2: Test MCP tools/list**

```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | npm run mcp
```

- [ ] **Step 3: Configure for Claude Code**

Add to `~/.config/claude/claude_desktop_config.json`:
```json
{ "mcpServers": { "local-rag": { "command": "npx", "args": ["tsx", "/home/abdul/Desktop/local_rag/src/mcp-server.ts"] } } }
```

- [ ] **Step 4: Commit** → `git add src/mcp-server.ts && git commit -m "feat: MCP server with 5 tools"`

---

## Verification Plan

### Automated Tests
```bash
docker compose up -d    # Qdrant
ollama serve &          # Ollama (if not running)
npm test                # All unit tests
```

### Integration Test
```bash
npm run ingest          # Process a few files
curl http://127.0.0.1:6333/collections/local_rag | jq .result.points_count
```

### MCP Test
```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | npm run mcp
```

### Manual: Connect from Claude Code / Antigravity and query documents
