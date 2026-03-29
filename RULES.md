# Proje Geliştirme Kuralları (RULES.md)

> **⚠️ BU DOSYA HER OTURUM BAŞINDA OKUNMALI VE KURALLARA SIKICA UYULMALIDIR.**
> Bu kurallar tüm LLM modelleri (Antigravity, Claude Code, GPT, Gemini vb.) için geçerlidir.
> Kurallara uymamak projenin bozulmasına, tutarsızlıklara ve hatalara yol açar.

---

## 1. Oturum Başlangıç Protokolü

### 1.1 Zorunlu Dosya Okuma Sırası
Her oturum başında, **herhangi bir kod yazmadan veya değiştirmeden ÖNCE**, aşağıdaki dosyalar bu sırayla okunmalıdır:

1. **`RULES.md`** — Bu dosya (geliştirme kuralları)
2. **`ROADMAP.md`** — Projenin mevcut durumu ve kalınan yer
3. **`LOG.md`** — Son yapılan değişiklikler ve tarihçe
4. **`package.json`** — Mevcut bağımlılıklar ve scriptler
5. **`src/config.ts`** — Konfigürasyon sabitleri

### 1.2 Durum Değerlendirmesi
- `ROADMAP.md`'deki `[x]`, `[/]`, `[ ]` işaretlerini kontrol et
- Son tamamlanan task'ı belirle
- Sıradaki task'ı belirle
- `LOG.md`'deki son girişleri oku ve son oturumda ne yapıldığını anla

### 1.3 Kullanıcıya Durum Raporu
Oturuma başlarken kullanıcıya kısa bir durum raporu ver:
```
📍 Kalınan yer: Task N — [Task Adı]
✅ Tamamlanan: Task 1-M
🔜 Sıradaki: Task N — [İlk adım açıklaması]
```

---

## 2. Kayıt (Logging) Kuralları

### 2.1 LOG.md Formatı
Her değişiklik `LOG.md`'ye şu formatta kaydedilmelidir:

```markdown
## [TARİH SAAT] — [KISA BAŞLIK]
**Task:** Task N — [Task Adı]
**Model:** [Hangi LLM modeli]
**Dosyalar:** `dosya1.ts`, `dosya2.ts`
**Değişiklik:** Kısa açıklama
**Durum:** ✅ Başarılı / ❌ Hatalı / ⚠️ Kısmi
```

### 2.2 Ne Zaman Log Yazılır?
- ✅ Her dosya oluşturulduğunda veya değiştirildiğinde
- ✅ Her test çalıştırıldığında (sonuçla birlikte)
- ✅ Her commit yapıldığında
- ✅ Her hata oluştuğunda ve çözümünde
- ✅ Her bağımlılık eklendiğinde veya kaldırıldığında
- ✅ Konfigürasyon değişikliklerinde

### 2.3 Log Yazılmadan Kod Yazılmaz
**Bir dosyayı oluşturduktan veya değiştirdikten SONRA**, o değişikliği `LOG.md`'ye kaydetmeden bir sonraki adıma geçme.

---

## 3. Kod Yazım Kuralları

### 3.1 Mevcut Kodu Anla, Sonra Yaz
- Bir dosyayı değiştirmeden önce **tam içeriğini oku**
- İlişkili dosyaları da kontrol et (importlar, bağımlılıklar)
- Değişikliğin diğer dosyaları nasıl etkileyeceğini düşün

### 3.2 Varsayımda Bulunma
- Bir fonksiyonun var olduğunu varsayma — kontrol et
- Import yollarının doğruluğunu kontrol et
- Tiplerin ve arayüzlerin tutarlı olduğunu doğrula
- Bir paketin API'sinin belirli bir şekilde çalıştığını varsayma — `package.json`'dan versiyon kontrol et

### 3.3 Küçük ve Odaklı Değişiklikler
- Her seferinde tek bir şeyi değiştir
- Dev refactoring yapmaya çalışma
- Her değişiklik kendi başına çalışır ve test edilebilir olmalı

### 3.4 Mevcut Yapıyı Boz-ma
- Mevcut import yollarını değiştirme (gerekli olmadıkça)
- Mevcut fonksiyon imzalarını değiştirme (gerekli olmadıkça)
- Mevcut test dosyalarını silme veya üzerine yazma
- `config.ts`'deki sabitleri değiştirirken tüm kullanan dosyaları kontrol et

---

## 4. Test Kuralları

### 4.1 TDD Akışı
1. Önce test yaz
2. Testin FAIL olduğunu doğrula
3. Minimal implementasyonu yaz
4. Testin PASS olduğunu doğrula
5. Commit

### 4.2 Test Çalıştırma
- Testleri çalıştır: `npm test`
- Tüm testlerin geçtiğini doğrula
- **Testleri çalıştırmadan commit yapma**

### 4.3 Altyapı Bağımlılıkları
Bazı testler çalışan altyapı gerektirir:
- `tests/embedder.test.ts` → Ollama çalışır durumda olmalı
- `tests/qdrant.test.ts` → Qdrant (Docker) çalışır durumda olmalı
- `tests/extractors.test.ts` → `notlar/` klasöründe PDF dosyaları olmalı

Bu testleri çalıştırmadan önce altyapının ayakta olduğunu doğrula.

---

## 5. ROADMAP Güncelleme Kuralları

### 5.1 Ne Zaman Güncellenir?
- Bir task adımı tamamlandığında `[ ]` → `[x]`
- Bir task adımına başlandığında `[ ]` → `[/]`
- Yeni bir gereksinim ortaya çıktığında yeni madde eklenir

### 5.2 Asla Geriye Gitme
- `[x]` işaretli bir maddeyi `[ ]` yapma
- Tamamlanmış bir task'ı silme
- Yalnızca gerçekten tamamlanan adımları `[x]` ile işaretle

### 5.3 Doğruluk Kontrolü
- Bir adımı `[x]` olarak işaretlemeden önce, o adımın gerçekten tamamlandığını doğrula
  - Dosya var mı? → `ls` veya `view_file` ile kontrol et
  - Kod hatasız mı? → TypeScript derlemesi veya test ile doğrula
  - Test geçiyor mu? → `npm test` çalıştır

---

## 6. Dosya ve Yapı Kuralları

### 6.1 Proje Yapısı
```
local_rag/
├── src/                     # Kaynak kodlar
│   ├── config.ts            # Konfigürasyon (TEK kaynak)
│   ├── extractors/          # PDF ve TXT metin çıkarıcıları
│   ├── chunker.ts           # Metin parçalayıcı
│   ├── metadata.ts          # Metadata çıkarıcı
│   ├── embedder.ts          # Ollama embedding client
│   ├── qdrant.ts            # Qdrant vektör DB client
│   ├── tracker.ts           # Ingestion durum takibi
│   ├── ingest.ts            # Ingestion pipeline CLI
│   └── mcp-server.ts        # MCP sunucusu
├── tests/                   # Test dosyaları
├── data/                    # Runtime verileri (git'e dahil DEĞİL)
├── notlar/                  # Kaynak PDF/TXT dosyaları (git'e dahil DEĞİL)
├── ROADMAP.md               # İlerleme durumu
├── RULES.md                 # Bu dosya
├── LOG.md                   # Değişiklik günlüğü
├── docker-compose.yml       # Qdrant container
├── package.json             # Bağımlılıklar
└── tsconfig.json            # TypeScript ayarları
```

### 6.2 Yeni Dosya Oluşturma
- Yeni dosya oluşturmadan önce `ROADMAP.md`'ye danış — planda var mı?
- Planda yoksa, önce kullanıcıya sor
- Her yeni dosya için import/export tutarlılığını kontrol et

### 6.3 Konfigürasyon
- Tüm sabitler `src/config.ts`'de tanımlıdır
- Magic number veya hardcoded değer kullanma
- Yeni bir sabit gerekiyorsa `config.ts`'e ekle

---

## 7. Hata Yönetimi

### 7.1 Hata ile Karşılaşıldığında
1. Hatayı `LOG.md`'ye kaydet
2. Hatanın kök nedenini araştır
3. Mevcut kodu okuyarak bağlamı anla
4. Minimum değişiklikle düzelt
5. Düzeltmeyi test et
6. Düzeltmeyi `LOG.md`'ye kaydet

### 7.2 Hata Gizleme Yasağı
- `try/catch` ile hataları sessizce yutma
- `any` tipini gereksiz yere kullanma
- `@ts-ignore` veya `// eslint-disable` gibi direktifler olmadan hataları bastırma

---

## 8. Commit Kuralları

### 8.1 Commit Mesaj Formatı
```
<tip>: <kısa açıklama>
```
Tipler: `feat`, `fix`, `test`, `chore`, `docs`, `refactor`

### 8.2 Commit Öncesi Kontrol Listesi
- [ ] Tüm testler geçiyor mu?
- [ ] TypeScript derleme hatası var mı? (`npm run build`)
- [ ] `LOG.md` güncellendi mi?
- [ ] `ROADMAP.md` güncellendi mi?

---

## 9. İletişim Kuralları

### 9.1 Kullanıcıya Sormadan Yapma
- ❌ Yeni bağımlılık ekleme
- ❌ Mimariyi değiştirme
- ❌ Planda olmayan yeni özellik ekleme
- ❌ Mevcut API'leri değiştirme

### 9.2 Kullanıcıya Haber Vermeden Yapabilirsin
- ✅ Plandaki sıradaki adımı uygulama
- ✅ Küçük bug fixleri
- ✅ Mevcut testlere yeni test case ekleme
- ✅ Kod yorumları ve dokümantasyon ekleme

---

## 10. Çevre/Altyapı Kuralları

### 10.1 Altyapı Durumu Kontrolü
Altyapı gerektiren işlere başlamadan önce:
```bash
# Qdrant kontrol
curl -s http://127.0.0.1:6333/healthz

# Ollama kontrol
curl -s http://127.0.0.1:11434/api/tags
```

### 10.2 Asla Yapma
- ❌ `notlar/` klasöründeki dosyaları silme, taşıma veya değiştirme
- ❌ `data/ingestion-state.json` dosyasını elle düzenleme
- ❌ Docker volume'larını silme (vektör verisi kaybolur)
- ❌ Qdrant collection'ını silme (production verisi kaybolur)
- ❌ `node_modules/`'ü elle değiştirme
