import { Ollama } from 'ollama';

const ollama = new Ollama({ host: "http://127.0.0.1:11434" });

async function test() {
    try {
        const text = "A".repeat(1200); // Exceeds 512 tokens (each A is a token if not in vocab, or just a long word)
        const text2 = "This is a dense formula: " + "a_i + b_j = c_{i,j} ".repeat(50); // also tokens heavy

        console.log("Testing .embeddings with num_ctx options");
        const res = await ollama.embeddings({
            model: "mxbai-embed-large",
            prompt: text2,
            options: { num_ctx: 8192 }
        } as any);
        console.log("Embed success!");
        console.log("Result dim:", res.embedding.length);
    } catch (e: any) {
        console.error("Embed error:", e.message);
    }
}
test();
