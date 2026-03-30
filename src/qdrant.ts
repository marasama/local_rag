import { QdrantClient } from "@qdrant/js-client-rest";
import { CONFIG } from "./config.js";

export const QdrantClientInstance = new QdrantClient({ url: CONFIG.QDRANT_URL });

export async function setupQdrant(
    collectionName: string = CONFIG.COLLECTION_NAME,
    vectorSize: number = CONFIG.VECTOR_SIZE
): Promise<void> {
    const collections = await QdrantClientInstance.getCollections();
    const exists = collections.collections.some(c => c.name === collectionName);

    if (!exists) {
        await QdrantClientInstance.createCollection(collectionName, {
            vectors: {
                size: vectorSize,
                distance: "Cosine"
            }
        });
    }
}

export type PointPayload = {
    [key: string]: any;
};

export type Point = {
    id: string | number;
    vector: number[];
    payload?: PointPayload;
};

export async function upsertPoints(
    collectionName: string,
    points: Point[]
): Promise<void> {
    const MAX_RETRIES = 3;
    let lastError: any;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            await QdrantClientInstance.upsert(collectionName, {
                wait: false,
                points: points
            });
            return;
        } catch (error: any) {
            lastError = error;
            const isNetworkError =
                error?.cause?.code === 'EPIPE' ||
                error?.cause?.code === 'ECONNRESET' ||
                error?.message?.includes('fetch failed') ||
                error?.code === 'EPIPE' ||
                error?.code === 'ECONNRESET';

            if (isNetworkError && attempt < MAX_RETRIES) {
                console.warn(`[Qdrant Warning] Network error during upsert (attempt ${attempt}/${MAX_RETRIES}). Retrying in 2s...`);
                await new Promise(resolve => setTimeout(resolve, 2000));
                continue;
            }
            throw error;
        }
    }
    throw lastError;
}

export async function searchPoints(
    collectionName: string,
    vector: number[],
    limit: number = 5,
    category?: string
) {
    const filter = category ? {
        must: [
            {
                key: "category",
                match: { value: category }
            }
        ]
    } : undefined;

    return await QdrantClientInstance.search(collectionName, {
        vector: vector,
        limit: limit,
        filter: filter,
        with_payload: true
    });
}
