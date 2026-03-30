# Local RAG System — Roadmap

> **Bu dosya her oturumda ilk kontrol edilmesi gereken dosyadır.**
> Tamamlanan adımlar `[x]`, devam eden `[/]`, yapılmamış `[ ]` ile işaretlenir.

---

## Proje Özeti

**Amaç:** `notlar/` klasöründeki ~1495 PDF ve TXT dosyasını vektörleştirip, MCP sunucusu aracılığıyla LLM'lerin (Antigravity, Claude Code) kullanımına sunmak.

**Teknoloji Stack:**
- Runtime: Node.js v22.22.0, TypeScript
- PDF İşleme: `pdf-parse`
- Embedding: Ollama + `mxbai-embed-large` (1024 boyut)
- Vektör DB: Qdrant (Docker) + `@qdrant/js-client-rest`
- MCP: `@modelcontextprotocol/sdk` (stdio transport)
- Test: Node.js built-in test runner (`node:test`)

---

## Task 1: Proje Başlatma ✅ KISMEN TAMAMLANDI

- [x] `npm init -y` ile proje oluşturuldu
- [x] Tüm bağımlılıklar yüklendi (`pdf-parse`, `ollama`, `@qdrant/js-client-rest`, `@modelcontextprotocol/sdk`, `zod`, `typescript`, `tsx`)
- [x] `tsconfig.json` oluşturuldu (ES2022, Node16 modül)
- [x] `docker-compose.yml` oluşturuldu (Qdrant)
- [x] `src/config.ts` oluşturuldu (tüm konfigürasyon sabitleri)
- [x] `package.json` güncellendi (`"type": "module"`, scripts eklendi)
- [x] Docker başlatıldı ve Qdrant container'ı ayağa kaldırıldı (`healthz` OK)
- [x] Ollama kuruldu (kullanıcı manuel yaptı)
- [x] Model çekildi: `mxbai-embed-large` (kullanıcı manuel yaptı)
- [x] Git reposu başlatıldı (`.gitignore` + initial commit)

## Task 2: Metin Çıkarıcıları (Extractors)

**Dosyalar:** `src/extractors/pdf-extractor.ts`, `src/extractors/txt-extractor.ts`, `tests/extractors.test.ts`

- [x] Extractor testleri yazılacak
- [x] Testler çalıştırılıp FAIL alınacak
- [x] `pdf-extractor.ts` implement edilecek (sayfa bazlı metin çıkarma + metadata)
- [x] `txt-extractor.ts` implement edilecek
- [x] Testler PASS olacak
- [x] Commit

## Task 3: Metin Parçalayıcı (Chunker)

**Dosyalar:** `src/chunker.ts`, `tests/chunker.test.ts`

- [x] Chunker testleri yazılacak
- [x] `chunker.ts` implement edilecek (1500 char chunk, 200 char overlap, paragraf/cümle sınırı)
- [x] Testler PASS olacak
- [x] Commit

## Task 4: Metadata Çıkarıcı

**Dosyalar:** `src/metadata.ts`, `tests/metadata.test.ts`

- [x] Metadata testleri yazılacak
- [x] `metadata.ts` implement edilecek (kategori, alt kategori, yazar, başlık)
- [x] Testler PASS olacak
- [x] Commit

## Task 5: Ollama Embedding Client

**Dosyalar:** `src/embedder.ts`, `tests/embedder.test.ts`

- [x] Embedder testleri yazılacak
- [x] `embedder.ts` implement edilecek (tek + batch embedding)
- [x] Testler PASS olacak (Ollama çalışır durumda olmalı)
- [x] Commit

## Task 6: Qdrant Client

**Dosyalar:** `src/qdrant.ts`, `tests/qdrant.test.ts`

- [x] Qdrant testleri yazılacak
- [x] `qdrant.ts` implement edilecek (koleksiyon oluşturma, upsert, search, kategori filtreleme)
- [x] Testler PASS olacak (Qdrant çalışır durumda olmalı)
- [x] Commit

## Task 7: Ingestion Tracker

**Dosyalar:** `src/tracker.ts`, `tests/tracker.test.ts`

- [x] Tracker testleri yazılacak
- [x] `tracker.ts` implement edilecek (JSON tabanlı, hangi dosyaların işlendiğini takip)
- [x] Testler PASS olacak
- [x] Commit

## Task 8: Ingestion Pipeline CLI

**Dosyalar:** `src/ingest.ts`

- [x] `ingest.ts` implement edilecek (kademeli, batch, ilerleme takibi, hata yönetimi)
- [x] Küçük bir alt kümeyle test edilecek: `npm run ingest`
- [x] Commit

## Task 9: MCP Sunucusu

**Dosyalar:** `src/mcp-server.ts`

- [x] `mcp-server.ts` implement edilecek — 5 tool:
  - `search_documents` — Semantik arama
  - `search_by_category` — Kategori bazlı semantik arama
  - `list_categories` — Kategori listesi
  - `list_documents` — Doküman listesi
  - `get_document_info` — Doküman detayları
- [x] MCP tools/list testi
- [x] Claude Code / Antigravity konfigürasyonu
- [x] Commit

## Task 10: Doğrulama ve Entegrasyon Testi

- [x] Tüm unit testler geçiyor
- [x] Birkaç PDF ile entegrasyon testi
- [x] MCP sunucusu üzerinden gerçek sorgu testi
- [x] Dokümantasyon tamamlanması

## Task 11: Performans Optimizasyonları

- [x] `src/config.ts`'de `BATCH_SIZE` değeri 50'ye çıkarılarak Qdrant'a toplu yazma hızı artırıldı.
- [x] `src/embedder.ts`'deki ardışık döngü `Promise.all` ile değiştirilerek paralel embedding işleme (concurrency) eklendi.
- [x] Kullanıcının cihazı (RTX 3050 Ti, i7-11800H) için gerekli yerel Ollama konfigürasyonu (`OLLAMA_NUM_PARALLEL`, `OLLAMA_KEEP_ALIVE`) belirlendi.

---

## Notlar

- **Chunking:** `mxbai-embed-large` 512 token context → 1500 char chunk, 200 char overlap
- **Vektör boyutu:** 1024
- **Qdrant portu:** 6333 (REST), 6334 (gRPC)
- **Ollama portu:** 11434
- **Ön koşullar:** Docker + Ollama çalışır durumda olmalı (Task 5, 6, 8 için)
- **MCP Sunucu Konfigürasyonu:**
  Antigravity veya Claude Code için aşağıdaki ayarı kullanabilirsiniz:
  ```json
  "mcpServers": {
    "local-rag": {
      "command": "node",
      "args": [
        "--import=tsx",
        "/home/abdul/Desktop/local_rag/src/mcp-server.ts"
      ]
    }
  }
  ```
