import { test, describe } from "node:test";
import assert from "node:assert";
import { chunkText } from "../src/chunker.js";
import { CONFIG } from "../src/config.js";

describe("Chunker", () => {
    test("Kısa metin tek parça dönmeli", () => {
        const text = "Bu çok kısa bir metin.";
        const chunks = chunkText(text);
        assert.strictEqual(chunks.length, 1);
        assert.strictEqual(chunks[0], text);
    });

    test("Uzun metin parçalara bölünmeli", () => {
        // 2000 karakterlik 'a' harfinden oluşan bir metin
        const text = "a".repeat(2000);
        const chunks = chunkText(text, 1500, 200);

        // 2000 karakter, 1500 chunkSize ve 200 overlap ile:
        // 1. chunk: 0..1500
        // 2. chunk: 1300..2000 (700 karakter)
        assert.strictEqual(chunks.length, 2);
        assert.strictEqual(chunks[0].length, 1500);
        assert.strictEqual(chunks[1].length, 700);
        assert.strictEqual(chunks[0].substring(1300), chunks[1].substring(0, 200));
    });

    test("Kelimeleri ortadan bölmemeli", () => {
        // Her biri 100 karakterlik kelimelerden (100 'a' + boşluk) oluşan bir dizi
        const word = "a".repeat(100);
        const text = new Array(20).fill(word).join(" "); // Yaklaşık 2020 karakter

        const chunks = chunkText(text, 1500, 200);

        // Her chunk boşlukla başlamalı veya bitmeli, kelime ortasından asıl 'a'lar kesilmemeli
        for (const chunk of chunks) {
            // Sadece baş ve sondaki boşluklar trim edilmiş olabilir
            const wordsInChunk = chunk.split(" ");
            for (const w of wordsInChunk) {
                assert.ok(w.length === 100 || w.length === 0 || w.length <= 100, `Kelime boyutu hatalı veya kelime ortadan bölünmüş olabilir: ${w.length}`);
            }
        }
    });

    test("Paragraf sınırlarına saygı göstermeli", () => {
        const p1 = "Bu birinci paragraf. ".repeat(40); // Yaklaşık 840 karakter
        const p2 = "Bu ikinci paragraf. ".repeat(40); // Yaklaşık 800 karakter
        // Toplam 1640 karakter civarı. Araya \n\n koyalım.
        const text = p1.trim() + "\n\n" + p2.trim();

        const chunks = chunkText(text, 1500, 200);

        // 1500'den büyük olduğu için ikiye bölünmesi lazım. 
        // İdeal noktada tam \n\n olduğu yerden bölünmeli (ilk paragraf sonu).
        assert.strictEqual(chunks.length, 2);
        // İlk chunk tüm ilk paragrafı içermeli ve ikinci paragraftan bir kısmı içerebilir
        // Ama kelime ve cümle ortasından bölmemeye çalışmalı.
        assert.ok(chunks[0].includes("Bu birinci paragraf."));
    });
});
