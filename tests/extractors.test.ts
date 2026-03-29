import test from "node:test";
import assert from "node:assert";
import path from "node:path";
import { CONFIG } from "../src/config.js";
import { extractPdf } from "../src/extractors/pdf-extractor.js";
import { extractTxt } from "../src/extractors/txt-extractor.js";

test("PDF Extractor", async (t) => {
    const pdfPath = path.join(CONFIG.NOTLAR_DIR, "İleri Bilgisayar Organizasyonu", "ebooksclub.org__Computer_Architecture_And_Organization.pdf");

    await t.test("should extract text and metadata from PDF", async () => {
        const result = await extractPdf(pdfPath);

        assert.ok(result.text, "Extracted text should not be empty");
        assert.ok(result.text.length > 100, "Text should be reasonably long");
        assert.ok(result.metadata, "Result should contain metadata");
        assert.ok(result.metadata.pageCount, "Metadata should contain pageCount");
        assert.strictEqual(typeof result.metadata.pageCount, "number", "pageCount should be a number");
    });
});

test("TXT Extractor", async (t) => {
    const txtPath = path.join(CONFIG.NOTLAR_DIR, "Veri Madenciliği", "ebooksclub.org__Design_and_Implementation_of_Data_Mining_Tools.txt");

    await t.test("should extract text from TXT", async () => {
        const result = await extractTxt(txtPath);

        assert.ok(result.text, "Extracted text should not be empty");
        assert.ok(result.text.length > 10, "Text should be reasonably long");
    });
});
