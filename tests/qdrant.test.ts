import { describe, it, before, after } from "node:test";
import assert from "node:assert";
import { setupQdrant, upsertPoints, searchPoints, QdrantClientInstance } from "../src/qdrant.js";

const TEST_COLLECTION = "test_collection_qdrant";

describe("Qdrant Client", () => {
    before(async () => {
        try {
            await QdrantClientInstance.deleteCollection(TEST_COLLECTION);
        } catch (e) {
            // Ignore if it doesn't exist
        }
    });

    after(async () => {
        try {
            await QdrantClientInstance.deleteCollection(TEST_COLLECTION);
        } catch (e) {
            // Ignore
        }
    });

    it("should setup collection correctly", async () => {
        await setupQdrant(TEST_COLLECTION, 4);
        const result = await QdrantClientInstance.getCollection(TEST_COLLECTION);
        assert.ok(result);
        assert.strictEqual(result.config.params.vectors.size, 4);
    });

    it("should upsert points and search", async () => {
        const points = [
            { id: "123e4567-e89b-12d3-a456-426614174000", vector: [0.1, 0.2, 0.3, 0.4], payload: { text: "hello world", category: "test" } },
            { id: "123e4567-e89b-12d3-a456-426614174001", vector: [0.9, 0.8, 0.7, 0.6], payload: { text: "biology basics", category: "science" } }
        ];

        await upsertPoints(TEST_COLLECTION, points);

        const searchResult = await searchPoints(TEST_COLLECTION, [0.1, 0.2, 0.3, 0.4], 1);
        assert.strictEqual(searchResult.length, 1);
        assert.strictEqual(searchResult[0].id, "123e4567-e89b-12d3-a456-426614174000");
        assert.strictEqual(searchResult[0].payload!.category, "test");
    });

    it("should filter by category", async () => {
        const searchResult = await searchPoints(TEST_COLLECTION, [0.9, 0.8, 0.7, 0.6], 1, "science");
        assert.strictEqual(searchResult.length, 1);
        assert.strictEqual(searchResult[0].id, "123e4567-e89b-12d3-a456-426614174001");
        assert.strictEqual(searchResult[0].payload!.category, "science");

        const searchResultEmpty = await searchPoints(TEST_COLLECTION, [0.9, 0.8, 0.7, 0.6], 1, "nonexistent");
        assert.strictEqual(searchResultEmpty.length, 0);
    });
});
