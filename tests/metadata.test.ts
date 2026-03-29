import { test, describe } from "node:test";
import assert from "node:assert";
import path from "node:path";
import { extractMetadata } from "../src/metadata.js";
import { CONFIG } from "../src/config.js";

describe("Metadata Çıkarıcı", () => {
    test("Kategori ve alt kategori path üzerinden çıkarılmalı", () => {
        const filePath = path.join(CONFIG.NOTLAR_DIR, "Programlama Dilleri", "python", "test_file.pdf");

        const metadata = extractMetadata(filePath);

        assert.strictEqual(metadata.category, "Programlama Dilleri");
        assert.strictEqual(metadata.subcategory, "python");
    });

    test("Alt kategori yoksa undefined/boş dönmeli", () => {
        const filePath = path.join(CONFIG.NOTLAR_DIR, "Algorithms", "test_file.pdf");

        const metadata = extractMetadata(filePath);

        assert.strictEqual(metadata.category, "Algorithms");
        assert.strictEqual(metadata.subcategory, undefined);
    });

    test("Raw metadata içerisindeki yazar ve başlık alınmalı", () => {
        const filePath = path.join(CONFIG.NOTLAR_DIR, "Algorithms", "test_file.pdf");
        const rawMetadata = {
            author: "John Doe",
            title: "Intro to Algorithms",
            pageCount: 150
        };

        const metadata = extractMetadata(filePath, rawMetadata);

        assert.strictEqual(metadata.author, "John Doe");
        assert.strictEqual(metadata.title, "Intro to Algorithms");
        assert.strictEqual(metadata.pageCount, 150);
    });

    test("Başlık yoksa dosya adı başlık olarak kullanılmalı", () => {
        const filePath = path.join(CONFIG.NOTLAR_DIR, "Algorithms", "my_awesome_algorithm.pdf");
        const rawMetadata = {
            author: "Jane Doe"
        };

        const metadata = extractMetadata(filePath, rawMetadata);

        assert.strictEqual(metadata.title, "my_awesome_algorithm"); // Uzantı hariç dosya adı
        assert.strictEqual(metadata.author, "Jane Doe");
    });
});
