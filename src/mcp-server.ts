import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
    ErrorCode,
    McpError,
} from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs/promises";
import path from "node:path";

import { CONFIG } from "./config.js";
import { generateEmbedding } from "./embedder.js";
import { searchPoints, QdrantClientInstance } from "./qdrant.js";

const server = new Server(
    {
        name: "local-rag-mcp-server",
        version: "1.0.0",
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

// Tools Definition
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "search_documents",
                description: "Perform semantic search over all indexed academic documents.",
                inputSchema: {
                    type: "object",
                    properties: {
                        query: {
                            type: "string",
                            description: "The search query formulation.",
                        },
                        limit: {
                            type: "number",
                            description: "Number of maximum results to return. Default: 5",
                        },
                    },
                    required: ["query"],
                },
            },
            {
                name: "search_by_category",
                description: "Perform semantic search within a specific document category.",
                inputSchema: {
                    type: "object",
                    properties: {
                        query: {
                            type: "string",
                            description: "The search query formulation.",
                        },
                        category: {
                            type: "string",
                            description: "The specific category to filter by.",
                        },
                        limit: {
                            type: "number",
                            description: "Number of maximum results to return. Default: 5",
                        },
                    },
                    required: ["query", "category"],
                },
            },
            {
                name: "list_categories",
                description: "List all available unique categories of indexed documents.",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "list_documents",
                description: "List all indexed documents.",
                inputSchema: {
                    type: "object",
                    properties: {
                        rich: {
                            type: "boolean",
                            description: "If true, fetches chunk count mapping from tracker state.",
                        },
                    },
                },
            },
            {
                name: "get_document_info",
                description: "Get metadata summary about a specific indexed document.",
                inputSchema: {
                    type: "object",
                    properties: {
                        source: {
                            type: "string",
                            description: "The absolute file path (source) of the document to inspect.",
                        },
                    },
                    required: ["source"],
                },
            },
        ],
    };
});

async function getIngestionState() {
    try {
        const data = await fs.readFile(CONFIG.STATE_FILE, "utf-8");
        return JSON.parse(data);
    } catch (error: any) {
        if (error.code === "ENOENT") {
            return { files: {} };
        }
        throw error;
    }
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
        if (name === "search_documents") {
            const query = String(args?.query);
            const limit = typeof args?.limit === "number" ? args.limit : 5;

            const vector = await generateEmbedding(query);
            const results = await searchPoints(CONFIG.COLLECTION_NAME, vector, limit);

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(results, null, 2),
                    },
                ],
            };
        }

        if (name === "search_by_category") {
            const query = String(args?.query);
            const category = String(args?.category);
            const limit = typeof args?.limit === "number" ? args.limit : 5;

            const vector = await generateEmbedding(query);
            const results = await searchPoints(CONFIG.COLLECTION_NAME, vector, limit, category);

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(results, null, 2),
                    },
                ],
            };
        }

        if (name === "list_categories") {
            const state = await getIngestionState();
            const files = Object.keys(state.files);
            const categories = new Set<string>();

            for (const file of files) {
                const relativePath = path.relative(CONFIG.NOTLAR_DIR, file);
                const parts = relativePath.split(path.sep);
                if (parts.length > 1) { // It has a parent directory, so it's a category
                    categories.add(parts[0]);
                }
            }

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(Array.from(categories), null, 2),
                    },
                ],
            };
        }

        if (name === "list_documents") {
            const rich = Boolean(args?.rich);
            const state = await getIngestionState();
            const files = Object.keys(state.files);

            let result: any = files;
            if (rich) {
                result = files.map((f) => ({
                    file: f,
                    chunksCount: state.files[f].chunksCount,
                    processedAt: state.files[f].processedAt,
                }));
            }

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(result, null, 2),
                    },
                ],
            };
        }

        if (name === "get_document_info") {
            const source = String(args?.source);

            // We query Qdrant to find chunks for this document.
            const response = await QdrantClientInstance.scroll(CONFIG.COLLECTION_NAME, {
                filter: {
                    must: [
                        {
                            key: "source",
                            match: { value: source },
                        },
                    ],
                },
                limit: 1,
                with_payload: true,
                with_vector: false,
            });

            if (!response.points || response.points.length === 0) {
                return {
                    content: [
                        {
                            type: "text",
                            text: `No document data found in Qdrant for source: ${source}`,
                        },
                    ],
                };
            }

            const point = response.points[0];
            const payload = point.payload || {};

            const docInfo = {
                source: payload.source,
                title: payload.title,
                author: payload.author,
                category: payload.category,
                subcategory: payload.subcategory,
                totalChunksIndexed: payload.totalChunks,
            };

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(docInfo, null, 2),
                    },
                ],
            };
        }

        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
    } catch (error: any) {
        return {
            content: [
                {
                    type: "text",
                    text: `Error executing tool ${name}: ${error.message}`,
                },
            ],
            isError: true,
        };
    }
});

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Local RAG MCP Server running on stdio");
}

main().catch((error) => {
    console.error("Fatal error running MCP Server:", error);
    process.exit(1);
});
