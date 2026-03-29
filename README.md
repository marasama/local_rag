# Local RAG: Kendi Yapay Zeka Kütüphaneni Kur! 🚀

Merhaba! Bu proje sana özel bir "Açık Kitap Sınavı" sistemi kuruyor. Yapay zekanın sadece bildiklerini söylemesini değil, senin verdiğin yüzlerce PDF ve metin belgesini okuyup, o belgelere dayanarak sana cevap vermesini sağlıyor.

İşte bu belgede tüm sistemin nasıl çalıştığını çok basit bir şekilde anlatıyoruz. Ortaokulda bir fen bilgisi dersindeymişsin gibi düşün! 🔬

---

## 🧠 Kavramları Öğrenelim (Çok Basit Anlatım)

### 1. RAG (Retrieval-Augmented Generation) Nedir?
Bunu "Açık Kitap Sınavı" gibi düşünebilirsin. Normalde bir yapay zekaya soru sorduğunda, sadece eğitiminde aklında kalanları söyler (kapalı kitap sınavı). Ama **RAG** sayesinde biz ona önce kendi kitaplarımızı veriyoruz. Sen ona bir soru sorduğunda, önce senin kütüphanendeki kitapları hızlıca tarıyor, ilgili sayfayı buluyor (Retrieval/Arama), sonra oradaki bilgiyi alıp sana güzel bir cevap üretiyor (Generation/Üretim).

### 2. Vektör (Embedding) Nedir?
Yapay zeka kelimeleri bizim gibi harflerle okuyamaz, **sadece sayılardan anlar**. Uzaydaki koordinatları (x, y, z) düşün. Vektörler, kelimeleri ve cümleleri uzaydaki noktalara dönüştürür. 
- Mesela "Kedi" ve "Köpek" kelimeleri uzayda birbirine **çok yakın** noktalara konur. "Araba" kelimesi ise onlardan **çok uzağa** konur.
İşte biz bilgisayarın metinleri anlaması için onları sayılara (vektörlere) dönüştürüyoruz. Buna **Embedding** deniyor.

### 3. Vektör Veritabanı (Qdrant) Nedir?
Sayılara çevirdiğimiz milyonlarca cümleyi saklayacak bir depo lazım, değil mi? Qdrant, bu devasa koordinat sistemini aklında tutan **süper hızlı bir kütüphanecidir**. "Bana bu sayısal koordinata en benzeyen diğer koordinatları getir" dediğimizde saniyeden kısa sürede bulup getirir (Buna Semantik/Anlamsal Arama diyoruz).

### 4. Ollama Nedir?
İnternete ihtiyaç duymadan, doğrudan senin bilgisayarının beynini kullanarak çalışan yapay zeka modelidir. Bu projede cümleleri "sayılara çeviren" (Embedding) motorumuz Ollama'dır.

### 5. MCP (Model Context Protocol) Nedir?
Claude veya Antigravity gibi başka büyük yapay zekaların, senin kurduğun bu sisteme kolayca bağlanmasını sağlayan evrensel bir USB kablosu gibidir. Bu sayede Claude'a gidip "Bilgisayarımdaki dökümanlarda Algoritmalar hakkında ne diyor?" diyebilirsin ve Claude bu kablo (MCP) sayesinde senin kütüphanenden bilgileri çekebilir.

---

## ⚙️ Sistem Nasıl Çalışıyor? (Adım Adım)

Bu projenin arkasındaki kodların yaptığı şey aslında bir fabrikanın üretim hattı gibidir:

1. **Çıkarıcı (Extractor):** `notlar/` klasörüne koyduğun PDF ve TXT dosyalarını açar, içindeki yazıları ve başlık/yazar/kategori bilgilerini kopyalar.
2. **Parçalayıcı (Chunker):** Koparılan uzun yazıları küçük ve mantıklı paragraflara (yaklaşık 800 harflik parçalara) böler. Neden mi? Çünkü yapay zekaya koca bir kitabı tek seferde yut demek yerine parça parça yedirmemiz gerekir.
3. **Sayılara Çevirme (Embedder):** Ollama devreye girer ve bu paragrafları yüzlerce uzunluktaki sayılara (vektörlere) çevirir.
4. **Kayıt (Qdrant):** O sayılar (ve aslında ait oldukları metinler), Qdrant veritabanına büyük bir düzen içerisinde kaydedilir.
5. **Hizmet (MCP Sunucusu):** Her şey depolandıktan sonra sunucumuz ayağa kalkar ve dışarıdan gelen (diğer yapay zekalardan gelen) "Bana şu konuyla alakalı bilgi ver" tarzı soruları Qdrant üzerinden bulup cevaplar.

---

## 🚀 Projeyi Nasıl Kullanırsın?

### 1. Dosyaları Hazırlamak
Öncelikle aratmak istediğin bütün `.pdf` ve `.txt` dosyalarını, projenin içindeki `notlar` adlı klasörün içine koymalısın. İstersen klasörlerin içine başka klasörler koyarak kategorize edebilirsin (Örn: `notlar/Tarih/Savaş.pdf`).

### 2. Sistemi Ayağa Kaldırmak
Bilgisayarında Docker ve Ollama çalıştığından emin olduktan sonra terminali aç ve şu komutu çalıştır:
*(Not: Ollama içerisine `mxbai-embed-large` modeli indirilmiş olmalıdır)*

```bash
# İlk defa kullanıyorsan paketleri yükle
npm install

# İsteğe bağlı: Typescript kodlarını derle
npm run build
```

### 3. Bilgileri Veritabanına Yüklemek (Ingestion)
Dosyaları "Sayı fabrikasına" göndermek için:
```bash
# Tüm belgeleri işlemek için:
npm run ingest

# Ya da sadece tek bir belgeyi denemek için:
npx tsx src/ingest.ts --file="notlar/ornek-belge.pdf"
```
Bu komut belgelerini okur, böler, sayılara çevirir ve kütüphaneye kaydeder. Ne kadar dosyan varsa o kadar uzun sürer!

### 4. Bağlantı Kablosunu (MCP) Başlatmak
Sistemdeki dosyaları dış dünyadaki yapay zekalarla buluşturmak için MCP sunucusunu çalıştır:
```bash
npm run mcp
```

Veya kullandığın AI editörünün (Claude Code vs.) ayarlarına, bu sunucuyu çağıracak yolu ekleyebilirsin:
```json
"mcpServers": {
  "benim-kutuphanem": {
    "command": "node",
    "args": [
      "--import=tsx",
      "/MASAUSTU/YOLU/local_rag/src/mcp-server.ts"
    ]
  }
}
```

**Bravo! Artık kendi kişisel, sınır tanımayan bir yapay zeka bilgi bankasına sahipsin.** 🥳
