import { CONFIG } from "../src/config.js";
import { generateEmbedding } from "../src/embedder.js";
import { searchPoints } from "../src/qdrant.js";

async function runTest() {
    console.log("Generating embedding for query: 'functional algorithm'");
    const vector = await generateEmbedding("functional algorithm");
    console.log("Searching Qdrant...");
    const results = await searchPoints(CONFIG.COLLECTION_NAME, vector, 3);

    console.log(`Found ${results.length} results.`);
    results.forEach((r, i) => {
        console.log(`\nResult ${i + 1} (Score: ${r.score}):`);
        console.log(`Source: ${r.payload?.source}`);
        console.log(`Text preview: ${String(r.payload?.text).substring(0, 150)}...`);
    });
}

runTest().catch(console.error);
