import test from "node:test";
import assert from "node:assert/strict";
import { generateEmbedding, generateEmbeddings } from "../src/embedder.ts";
import { CONFIG } from "../src/config.ts";

test("Embedder - single text embedding", async () => {
    const text = "Bu bir test cümlesidir.";
    const embedding = await generateEmbedding(text);

    // Embedding vector constraints
    assert.ok(Array.isArray(embedding), "Embedding should be an array");
    assert.equal(embedding.length, CONFIG.VECTOR_SIZE, `Embedding size should be ${CONFIG.VECTOR_SIZE}`);
});

test("Embedder - batch text embedding", async () => {
    const texts = [
        "Birinci test metni.",
        "İkinci test metni, biraz daha uzun olabilir.",
        "Üçüncü test metni."
    ];

    const embeddings = await generateEmbeddings(texts);

    // Batch embedding constraints
    assert.ok(Array.isArray(embeddings), "Embeddings should be an array of arrays");
    assert.equal(embeddings.length, texts.length, "Embeddings array length should match input texts length");

    for (const vector of embeddings) {
        assert.ok(Array.isArray(vector), "Each embedding should be an array");
        assert.equal(vector.length, CONFIG.VECTOR_SIZE, `Each embedding size should be ${CONFIG.VECTOR_SIZE}`);
    }
});
