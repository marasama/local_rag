import test from "node:test";
import assert from "node:assert";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("MCP Server should expose 5 tools", async () => {
    const serverPath = resolve("src/mcp-server.ts");

    const transport = new StdioClientTransport({
        command: "npx",
        args: ["tsx", serverPath]
    });

    const client = new Client(
        {
            name: "test-client",
            version: "1.0.0"
        },
        {
            capabilities: {}
        }
    );

    await client.connect(transport);

    try {
        const toolsResponse = await client.listTools();
        const tools = toolsResponse.tools;

        assert.strictEqual(tools.length, 5);

        const toolNames = tools.map(t => t.name);
        assert.ok(toolNames.includes("search_documents"));
        assert.ok(toolNames.includes("search_by_category"));
        assert.ok(toolNames.includes("list_categories"));
        assert.ok(toolNames.includes("list_documents"));
        assert.ok(toolNames.includes("get_document_info"));
    } finally {
        await client.close();
    }
});
