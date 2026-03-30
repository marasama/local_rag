async function test() {
    try {
        const text = "A".repeat(8000); // Exceeds context length

        const res = await fetch("http://127.0.0.1:11434/api/embed", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: "mxbai-embed-large",
                input: [text, "Hello"],
                truncate: true
            })
        });

        const data = await res.text();
        console.log(`Status: ${res.status}`);
        console.log(`Body: ${data}`);
    } catch (e: any) {
        console.error("Embed error:", e.message);
    }
}
test();
