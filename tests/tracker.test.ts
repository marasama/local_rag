import { describe, it, before, after } from "node:test";
import assert from "node:assert";
import fs from "node:fs/promises";
import path from "node:path";
import { Tracker } from "../src/tracker.js";

const TEST_STATE_FILE = path.join(process.cwd(), "data", "test-state.json");

describe("Ingestion Tracker", () => {
    let tracker: Tracker;

    before(async () => {
        await fs.mkdir(path.dirname(TEST_STATE_FILE), { recursive: true });
        try { await fs.unlink(TEST_STATE_FILE); } catch (e) { }
        tracker = new Tracker(TEST_STATE_FILE);
        await tracker.load();
    });

    after(async () => {
        try { await fs.unlink(TEST_STATE_FILE); } catch (e) { }
    });

    it("should start with an empty state", async () => {
        const isProcessed = await tracker.isProcessed("some-file.pdf", 12345);
        assert.strictEqual(isProcessed, false);
    });

    it("should mark a file as processed and save state", async () => {
        await tracker.markProcessed("some-file.pdf", 12345, 10);
        const isProcessed = await tracker.isProcessed("some-file.pdf", 12345);
        assert.strictEqual(isProcessed, true);

        const isProcessedModified = await tracker.isProcessed("some-file.pdf", 12346);
        assert.strictEqual(isProcessedModified, false);
    });

    it("should load existing state from file", async () => {
        const newTracker = new Tracker(TEST_STATE_FILE);
        await newTracker.load();

        const isProcessed = await newTracker.isProcessed("some-file.pdf", 12345);
        assert.strictEqual(isProcessed, true);
    });
});
