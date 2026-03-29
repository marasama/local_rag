import { spawnSync } from "node:child_process";

const req = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
        name: "search_documents",
        arguments: { query: "functional programming algorithms" }
    }
});

console.log("Sending MCP Request:", req);

const result = spawnSync("npx", ["tsx", "src/mcp-server.ts"], {
    input: req + "\n",
    encoding: "utf-8"
});

console.log("MCP Response (stdout):", result.stdout);
console.error("MCP Response (stderr):", result.stderr);
