import { Ollama } from 'ollama';
import { CONFIG } from './config.js';

const ollama = new Ollama({ host: CONFIG.OLLAMA_HOST });

/**
 * Belirtilen metin için tek bir embedding (vektör) oluşturur.
 * 
 * @param text Vektörleştirilecek metin
 * @returns number[] tipinde vektör dizisi
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    const response = await ollama.embeddings({
        model: CONFIG.EMBEDDING_MODEL,
        prompt: text,
    });

    return response.embedding;
}

/**
 * Birden fazla metin için toplu olarak vektör oluşturur.
 * 
 * @param texts Vektörleştirilecek metinlerin dizisi
 * @returns number[][] tipinde vektör dizilerinin dizisi
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
    const embeddings: number[][] = [];

    for (const text of texts) {
        embeddings.push(await generateEmbedding(text));
    }

    return embeddings;
}
