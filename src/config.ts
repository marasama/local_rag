import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

export const CONFIG = {
    // Paths
    NOTLAR_DIR: path.join(PROJECT_ROOT, "notlar"),
    STATE_FILE: path.join(PROJECT_ROOT, "data", "ingestion-state.json"),

    // Qdrant
    QDRANT_URL: "http://127.0.0.1:6333",
    COLLECTION_NAME: "local_rag",
    VECTOR_SIZE: 1024,

    // Ollama
    OLLAMA_HOST: "http://127.0.0.1:11434",
    EMBEDDING_MODEL: "mxbai-embed-large",

    // Chunking
    CHUNK_SIZE: 1500,
    CHUNK_OVERLAP: 200,

    // Ingestion
    BATCH_SIZE: 10,
    SUPPORTED_EXTENSIONS: [".pdf", ".txt"],
} as const;
