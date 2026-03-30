import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { CONFIG } from "./config.js";
import { Tracker } from "./tracker.js";
import { setupQdrant, upsertPoints, Point } from "./qdrant.js";
import { extractPdf } from "./extractors/pdf-extractor.js";
import { extractTxt } from "./extractors/txt-extractor.js";
import { extractMetadata } from "./metadata.js";
import { chunkText } from "./chunker.js";
import { generateEmbeddings } from "./embedder.js";

async function walkDir(dir: string): Promise<string[]> {
    const files: string[] = [];
    const entries = await fs.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await walkDir(fullPath)));
        } else {
            if ((CONFIG.SUPPORTED_EXTENSIONS as readonly string[]).includes(path.extname(entry.name).toLowerCase())) {
                files.push(fullPath);
            }
        }
    }

    return files;
}

export async function processFile(filePath: string, tracker: Tracker, progressPrefix: string = ""): Promise<"processed" | "skipped" | "error"> {
    const stat = await fs.stat(filePath);
    const modifiedTime = stat.mtimeMs;

    if (await tracker.isProcessed(filePath, modifiedTime)) {
        console.log(`${progressPrefix}[SKIP] Already processed: ${filePath}`);
        return "skipped";
    }

    console.log(`${progressPrefix}[START] Processing: ${filePath}`);
    const ext = path.extname(filePath).toLowerCase();

    try {
        let extractResult;
        if (ext === ".pdf") {
            extractResult = await extractPdf(filePath);
        } else {
            extractResult = await extractTxt(filePath);
        }

        const metadata = extractMetadata(filePath, extractResult.metadata);

        const chunks = chunkText(extractResult.text);
        if (chunks.length === 0) {
            console.log(`${progressPrefix}[SKIP] No text found in: ${filePath}`);
            await tracker.markProcessed(filePath, modifiedTime, 0);
            return "processed";
        }

        let qdrantPoints: Point[] = [];
        const QDRANT_BATCH_SIZE = 100;

        // Batch embedding to avoid overwhelming LLM API memory
        for (let i = 0; i < chunks.length; i += CONFIG.BATCH_SIZE) {
            const chunkBatch = chunks.slice(i, i + CONFIG.BATCH_SIZE);
            const embeddings = await generateEmbeddings(chunkBatch);

            for (let j = 0; j < chunkBatch.length; j++) {
                const chunkId = crypto.randomUUID();
                qdrantPoints.push({
                    id: chunkId,
                    vector: embeddings[j],
                    payload: {
                        ...metadata,
                        text: chunkBatch[j],
                        chunkIndex: i + j,
                        totalChunks: chunks.length,
                        source: filePath
                    }
                });
            }

            if (qdrantPoints.length >= QDRANT_BATCH_SIZE) {
                await upsertPoints(CONFIG.COLLECTION_NAME, qdrantPoints);
                qdrantPoints = [];
            }

            // Small delay between batches to give Ollama breathing room
            if (i + CONFIG.BATCH_SIZE < chunks.length) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        if (qdrantPoints.length > 0) {
            await upsertPoints(CONFIG.COLLECTION_NAME, qdrantPoints);
        }

        await tracker.markProcessed(filePath, modifiedTime, chunks.length);

        console.log(`${progressPrefix}[DONE] Indexed ${chunks.length} chunks for: ${filePath}`);
        return "processed";
    } catch (e: any) {
        console.error(`${progressPrefix}[ERROR] Failed to process ${filePath}:`, e.message);
        if (e.stack) console.error(e.stack);
        if (e.cause) console.error(`${progressPrefix}[ERROR] Cause:`, e.cause);
        return "error";
    }
}

async function main() {
    console.log("Starting Local RAG Ingestion Pipeline...");

    await setupQdrant();
    const tracker = new Tracker();
    await tracker.load();

    console.log(`Scanning directory: ${CONFIG.NOTLAR_DIR}`);

    try {
        await fs.access(CONFIG.NOTLAR_DIR);
    } catch {
        console.warn(`[WARN] Directory ${CONFIG.NOTLAR_DIR} does not exist. Creating it.`);
        await fs.mkdir(CONFIG.NOTLAR_DIR, { recursive: true });
    }

    const files = await walkDir(CONFIG.NOTLAR_DIR);
    console.log(`Found ${files.length} supported files.`);

    const singleFileArg = process.argv.find(arg => arg.startsWith("--file="));
    const singleFile = singleFileArg ? singleFileArg.split("=")[1] : undefined;

    let targetFiles = files;
    if (singleFile) {
        const fullPath = path.resolve(singleFile);
        if (files.includes(fullPath)) {
            targetFiles = [fullPath];
        } else {
            console.warn(`[WARN] File ${singleFile} not found in supported files list.`);
            targetFiles = [];
        }
    }

    const report = {
        processed: 0,
        skipped: 0,
        error: 0
    };

    const limitArg = process.argv.find(arg => arg.startsWith("--limit="));
    const limit = limitArg ? parseInt(limitArg.split("=")[1]) : undefined;

    for (let i = 0; i < targetFiles.length; i++) {
        const file = targetFiles[i];
        if (limit && report.processed >= limit) {
            console.log(`[INFO] Reached limit of ${limit} processed files. Stopping.`);
            break;
        }

        const progressPrefix = `[${i + 1}/${targetFiles.length}] `;
        const result = await processFile(file, tracker, progressPrefix);
        report[result]++;
    }

    console.log("Ingestion Pipeline Completed.");
    console.log(`Report: ${report.processed} processed, ${report.skipped} skipped, ${report.error} failed.`);
}

main().catch(e => {
    console.error("Fatal error:", e);
    process.exit(1);
});
