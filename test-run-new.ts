import { Ollama } from 'ollama';

const ollama = new Ollama({ host: "http://127.0.0.1:11434" });

async function test() {
    try {
        const text = "A".repeat(8000); // Exceeds context length

        console.log("Testing .embed with truncate");
        const res = await ollama.embed({
            model: "mxbai-embed-large",
            input: [text, "Hello"],
            truncate: true
        } as any);
        console.log("Embed success!");
        console.log("Result 1 dim:", res.embeddings[0].length);
        console.log("Result 2 dim:", res.embeddings[1].length);
    } catch (e: any) {
        console.error("Embed error:", e.message);
    }
}
test();
