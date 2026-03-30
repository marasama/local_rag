import { Ollama } from 'ollama';
const ollama = new Ollama({ host: "http://127.0.0.1:11434" });

async function test() {
    try {
        const text = "A".repeat(2000); // 2000 chars should be 2000 tokens
        console.log("Testing .embeddings");
        let res = await ollama.embeddings({ model: "mxbai-embed-large", prompt: text });
        console.log("Embeddings success");
    } catch(e: any) {
        console.error("Embeddings error:", e.message);
    }
    
    try {
        const text = "A".repeat(2000); // 2000 chars should be 2000 tokens
        console.log("Testing .embed with truncate");
        let res = await ollama.embed({ model: "mxbai-embed-large", input: text, truncate: true } as any);
        console.log("Embed success", res.embeddings.length);
    } catch(e: any) {
        console.error("Embed error:", e.message);
    }
}
test();
