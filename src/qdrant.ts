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
    await QdrantClientInstance.upsert(collectionName, {
        wait: true,
        points: points
    });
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
