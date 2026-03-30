# Değişiklik Günlüğü (LOG.md)

> Bu dosya projedeki tüm değişiklikleri kronolojik sırayla takip eder.
> Her LLM oturumu bu dosyayı güncellemekle yükümlüdür.

---

## 2026-03-29 01:50 — Proje Başlatma
**Task:** Task 1 — Proje Başlatma
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `package.json`
**Değişiklik:** `npm init -y` ile Node.js projesi oluşturuldu
**Durum:** ✅ Başarılı

## 2026-03-29 01:52 — Bağımlılık Kurulumu
**Task:** Task 1 — Proje Başlatma
**Model:** Antigravity
**Dosyalar:** `package.json`, `package-lock.json`
**Değişiklik:** Runtime bağımlılıkları yüklendi: `pdf-parse`, `ollama`, `@qdrant/js-client-rest`, `@modelcontextprotocol/sdk`, `zod`. Dev bağımlılıkları: `typescript`, `@types/node`, `@types/pdf-parse`, `tsx`
**Durum:** ✅ Başarılı

## 2026-03-29 01:55 — Konfigürasyon Dosyaları
**Task:** Task 1 — Proje Başlatma
**Model:** Antigravity
**Dosyalar:** `tsconfig.json`, `docker-compose.yml`, `src/config.ts`
**Değişiklik:** TypeScript konfigürasyonu (ES2022 + Node16), Qdrant Docker Compose dosyası, ve merkezi konfigürasyon dosyası oluşturuldu
**Durum:** ✅ Başarılı

## 2026-03-29 01:57 — Package.json Güncelleme
**Task:** Task 1 — Proje Başlatma
**Model:** Antigravity
**Dosyalar:** `package.json`
**Değişiklik:** `"type": "module"` eklendi. Scripts güncellendi: `build`, `ingest`, `mcp`, `test`
**Durum:** ✅ Başarılı

## 2026-03-29 02:25 — Proje Yönetim Dosyaları
**Task:** Proje Yönetimi
**Model:** Antigravity
**Dosyalar:** `ROADMAP.md`, `RULES.md`, `LOG.md`
**Değişiklik:** Çoklu LLM işbirliği için proje yönetim dosyaları oluşturuldu: ilerleme takibi (ROADMAP), geliştirme kuralları (RULES), değişiklik günlüğü (LOG)
**Durum:** ✅ Başarılı

## 2026-03-29 20:05 — Docker + Qdrant Kurulumu
**Task:** Task 1 — Proje Başlatma
**Model:** Antigravity
**Dosyalar:** `docker-compose.yml`, `~/.docker/config.json`
**Değişiklik:** Docker.io kuruldu (docker-compose-plugin çakışması giderildi), daemon başlatıldı ve enable edildi. Qdrant container'ı çekildi ve başlatıldı. `healthz` kontrolü başarılı.
**Durum:** ✅ Başarılı

---

## 2026-03-29 22:14 — Ollama Kurulumu + Model
**Task:** Task 1 — Proje Başlatma
**Model:** Kullanıcı (manuel)
**Dosyalar:** —
**Değişiklik:** Ollama kuruldu ve `mxbai-embed-large` modeli çekildi.
**Durum:** ✅ Başarılı


## $(date "+%Y-%m-%d %H:%M") — Extractor Modüllerinin Yazılması
**Task:** Task 2 — Metin Çıkarıcıları (Extractors)
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `tests/extractors.test.ts`, `src/extractors/pdf-extractor.ts`, `src/extractors/txt-extractor.ts`
**Değişiklik:** TDD akışına uygun olarak önce extractor testleri yazıldı ve fail alındı. Ardından pdf-parse (v2) ile PDF çıkarma işlemi yapıldı ve txt extractor eklendi. Testlerin tümü başarıyla geçti.
**Durum:** ✅ Başarılı

## 2026-03-29 22:50 — Metin Parçalayıcı (Chunker) Geliştirmesi
**Task:** Task 3 — Metin Parçalayıcı (Chunker)
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `tsconfig.json`, `tests/chunker.test.ts`, `src/chunker.ts`
**Değişiklik:** TDD akışına uygun olarak chunker testleri yazıldı ve fail alındı. `chunker.ts` çift yeni satır, yeni satır, nokta veya boşlukları baz alarak metni bölme mantığıyla implement edildi. Type error (`node:fs/promises`) çözümü için `tsconfig.json`'a `types: ["node"]` eklendi. Bütün testler başarıyla geçti.
**Durum:** ✅ Başarılı

## 2026-03-29 23:00 — Metadata Çıkarıcı (Metadata Extractor) Geliştirmesi
**Task:** Task 4 — Metadata Çıkarıcı
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `tests/metadata.test.ts`, `src/metadata.ts`
**Değişiklik:** TDD akışına uygun olarak metadata testleri yazıldı ve fail alındı. `metadata.ts` dosyasında doküman kategorisi ve alt kategorinin path `notlar/` klasörüne göre relative olarak bulunmasını ve yazar/başlık çıkarma mantığını içeren özellik implement edildi. Bütün testler başarıyla geçti.
**Durum:** ✅ Başarılı

## 2026-03-29 23:14 — Ollama Embedding Client Geliştirmesi
**Task:** Task 5 — Ollama Embedding Client
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `tests/embedder.test.ts`, `src/embedder.ts`
**Değişiklik:** TDD akışına uygun olarak embedder testleri yazıldı ve fail alındı. `embedder.ts` içerisinde tekli ve toplu (batch) vektör oluşturma fonksiyonları Ollama client (`mxbai-embed-large`) kullanılarak implement edildi. Testlerin tümü başarıyla (PASS) geçti.
**Durum:** ✅ Başarılı

## 2026-03-29 23:54 — Qdrant Client Geliştirmesi
**Task:** Task 6 — Qdrant Client
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `tests/qdrant.test.ts`, `src/qdrant.ts`
**Değişiklik:** TDD akışına uygun olarak once test senaryoları yazıldı. Daha sonra `setupQdrant`, `upsertPoints` ve `searchPoints` (kategori filtreli) fonksiyonları implement edildi. Bütün testler başarıyla (PASS) geçti.
**Durum:** ✅ Başarılı

## 2026-03-30 00:05 — Ingestion Tracker Geliştirmesi
**Task:** Task 7 — Ingestion Tracker
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `tests/tracker.test.ts`, `src/tracker.ts`
**Değişiklik:** State tabanlı (JSON) işlenen dosyaları takip eden modül için testler yazıldı. Arkasından sınıf bazlı tracker implementasyonu gerçekleştirilip tüm testler başarıyla geçirildi.
**Durum:** ✅ Başarılı

## 2026-03-30 00:15 — Ingestion Pipeline CLI Geliştirmesi
**Task:** Task 8 — Ingestion Pipeline CLI
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `src/ingest.ts`
**Değişiklik:** Pdf ve txt uzantılı dosyaları Tracker tabanlı işleyerek (extract -> chunk -> embed -> Qdrant upsert -> track) end-to-end RAG ekleme döngüsü tamamlandı. Küçük boyutlu deneme verisi ile `--file` parametresi oluşturularak başarılı şekilde test edildi.
**Durum:** ✅ Başarılı

## $(date "+%Y-%m-%d %H:%M") — MCP Sunucusu (Task 9)
**Task:** Task 9 — MCP Sunucusu
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `src/mcp-server.ts`, `tests/mcp-server.test.ts`, `ROADMAP.md`
**Değişiklik:** Local RAG MCP sunucusu, `@modelcontextprotocol/sdk` kullanılarak stdio üzerinden 5 tool sunacak şekilde implement edildi ve tüm testler başarılı.
**Durum:** ✅ Başarılı

## 2026-03-30 02:22 — Doğrulama ve Entegrasyon Testi (Task 10)
**Task:** Task 10 — Doğrulama ve Entegrasyon Testi
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `ROADMAP.md`, `tests/query-test.ts`, `src/config.ts`
**Değişiklik:** Tüm unit testler çalıştırılıp (21 PASS) doğrulandı. Ollama max context (512 token) error düzeltilmesi için `CHUNK_SIZE` 800'e çekildi. PDF dosyası başarıyla ingest edildi (768 chunk). Qdrant veritabanı üzerinden test scripti (`tests/query-test.ts`) ile doğrudan anlamsal arama yapılarak sistem işlevselliği tamamen kanıtlandı. ROADMAP tamamlandı!
**Durum:** ✅ Başarılı

## 2026-03-30 02:27 — Eğitim Dokümantasyonu (README.md)
**Task:** Eğitim Dokümantasyonu Hazırlama
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `README.md`
**Değişiklik:** Tüm projeyi ortaokul seviyesinde basitçe anlatan; RAG, Embedding, Qdrant, Ollama ve MCP kavramlarını örneklendiren ve projenin nasıl kullanılacağını açıklayan `README.md` kılavuzu oluşturuldu.
**Durum:** ✅ Başarılı

## 2026-03-30 16:21 — Performans Optimizasyonları (Task 11)
**Task:** Task 11 — Performans Optimizasyonları
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `src/embedder.ts`, `src/config.ts`, `ROADMAP.md`
**Değişiklik:** Ingestion sürecini hatırı sayılır derecede hızlandırmak için `embedder.ts` dosyasına `Promise.all()` tabanlı eşzamanlı istek altyapısı kuruldu. Ağ yükünü azaltmak ve Qdrant veritabanını optimize etmek için `config.ts` dosyasında `BATCH_SIZE` sabiti 50'ye yükseltildi. Tüm değişiklikler test edildi ve başarıyla çalışıyor.
**Durum:** ✅ Başarılı

## 2026-03-30 18:35 — Qdrant EPIPE Error Fix
**Task:** Hata Giderme (Qdrant EPIPE/fetch failed)
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `src/qdrant.ts`
**Değişiklik:** Qdrant upsert işlemi sırasında connection pool'un idle bağlantıları kapatması sonucu oluşan `EPIPE` ve `fetch failed` hataları için `upsertPoints` fonksiyonuna 3 denemelik (retry) ve catch/sabit beklemeli hata yakalama mekanizması eklendi. Testler başarıyla geçti.
**Durum:** ✅ Başarılı

## 2026-03-30 18:49 — Ingestion Hızı Optimizasyonu
**Task:** Performans Optimizasyonları (Task 11)
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `src/embedder.ts`, `src/qdrant.ts`
**Değişiklik:** Ollama API'sinin yerel batch desteğinden (`ollama.embed({ input: string[] })`) faydalanmak için `generateEmbeddings` fonksiyonu yeniden yazıldı, hata durumunda ardışık işlemeye düşecek şekilde tasarlandı. Qdrant `upsertPoints` işlemindeki `wait: true` bayrağı `false` yapılarak Qdrant'ın diske yazmayı beklemeden yanıt dönmesi sağlandı. Testler doğrulandı.
**Durum:** ✅ Başarılı

## 2026-03-30 18:52 — VRAM Kullanımı Maksimizasyonu
**Task:** Performans Optimizasyonları (Task 11)
**Model:** Antigravity (Google DeepMind)
**Dosyalar:** `src/config.ts`
**Değişiklik:** Ollama native batching (ggml GPU tensors) kapasitesinden tam yararlanmak ve 4GB VRAM kullanımını artırmak için `BATCH_SIZE` değeri 100'e çıkarıldı. Bu sayede Ollama, vektörleri çok daha verimli hesaplayıp ekran kartını tam kapasitede çalıştıracak.
**Durum:** ✅ Başarılı
