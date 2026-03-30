import { Ollama } from 'ollama';
import { CONFIG } from './config.js';

const ollama = new Ollama({ host: CONFIG.OLLAMA_HOST });

const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1000;

/**
 * Belirtilen metin için tek bir embedding (vektör) oluşturur.
 * Context length aşımında otomatik truncate eder.
 * Bağlantı hatalarında exponential backoff ile yeniden dener.
 * 
 * @param text Vektörleştirilecek metin
 * @returns number[] tipinde vektör dizisi
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    let currentText = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/g, '');

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
            const response = await ollama.embeddings({
                model: CONFIG.EMBEDDING_MODEL,
                prompt: currentText,
            });
            return response.embedding;
        } catch (error: any) {
            const msg = error?.message ?? '';
            const statusCode = error?.status_code ?? error?.statusCode ?? 0;

            // Context length exceeded or Bad Request (likely token limit) — truncate and retry
            const isContextError =
                msg.includes('context length') ||
                msg.includes('Bad Request') ||
                msg.includes('too long') ||
                statusCode === 400;

            if (isContextError && currentText.length > 100) {
                const newLength = Math.floor(currentText.length * 0.6);
                currentText = currentText.slice(0, newLength);
                console.warn(`[Embedder Warning] Chunk exceeded context length. Truncated to ${newLength} characters.`);
                attempt--; // Don't count truncation as a retry attempt
                continue;
            }

            // Connection error (fetch failed, ECONNREFUSED, etc.) — retry with backoff
            const isConnectionError =
                msg.includes('fetch failed') ||
                msg.includes('ECONNREFUSED') ||
                msg.includes('ECONNRESET') ||
                msg.includes('socket hang up');

            if (isConnectionError && attempt < MAX_RETRIES - 1) {
                const delay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
                console.warn(`[Embedder Warning] Connection error (attempt ${attempt + 1}/${MAX_RETRIES}). Retrying in ${delay}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }

            console.error(`[Embedder Error] Failed on text of length: ${text.length}. Error msg:`, msg);
            throw error;
        }
    }

    throw new Error(`[Embedder Error] Max retries (${MAX_RETRIES}) exceeded for text of length ${text.length}`);
}

/**
 * Birden fazla metin için toplu olarak vektör oluşturur.
 * 
 * @param texts Vektörleştirilecek metinlerin dizisi
 * @returns number[][] tipinde vektör dizilerinin dizisi
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    try {
        const cleanedTexts = texts.map(t => t.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/g, ''));
        const response = await ollama.embed({
            model: CONFIG.EMBEDDING_MODEL,
            input: cleanedTexts,
        });
        return response.embeddings;
    } catch (error: any) {
        console.warn(`[Embedder Warning] Native batch embedding failed (${error?.message}). Falling back to sequential processing.`);
        const embeddings: number[][] = [];
        for (const text of texts) {
            const embedding = await generateEmbedding(text);
            embeddings.push(embedding);
        }
        return embeddings;
    }
}
