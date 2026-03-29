import { CONFIG } from "./config.js";

/**
 * Textleri belirli karakter limitlerine, bindirme (overlap) oranlarına ve 
 * mantıksal sınırlara (paragraf, cümle, kelime) göre parçalara ayırır.
 */
export function chunkText(
    text: string,
    chunkSize: number = CONFIG.CHUNK_SIZE,
    overlap: number = CONFIG.CHUNK_OVERLAP
): string[] {
    if (!text || text.trim().length === 0) return [];

    const chunks: string[] = [];
    let currentIndex = 0;

    while (currentIndex < text.length) {
        let chunkEndIndex = currentIndex + chunkSize;

        if (chunkEndIndex >= text.length) {
            chunks.push(text.slice(currentIndex).trim());
            break;
        }

        let splitIndex = findLogicalSplit(text, currentIndex, chunkEndIndex, overlap);

        let chunk = text.slice(currentIndex, splitIndex).trim();

        if (chunk.length > 0) {
            chunks.push(chunk);
        }

        let nextIndex = splitIndex - overlap;

        if (nextIndex <= currentIndex) {
            nextIndex = currentIndex + 1;
        }

        currentIndex = nextIndex;
    }

    return chunks;
}

function findLogicalSplit(text: string, start: number, end: number, overlap: number): number {
    const searchStart = Math.max(start, end - Math.max(overlap * 2, 300));
    const substring = text.slice(searchStart, end);

    let idx = substring.lastIndexOf("\n\n");
    if (idx !== -1) return searchStart + idx + 2;

    idx = substring.lastIndexOf("\n");
    if (idx !== -1) return searchStart + idx + 1;

    idx = substring.lastIndexOf(". ");
    if (idx !== -1) return searchStart + idx + 2;

    idx = substring.lastIndexOf(" ");
    if (idx !== -1) return searchStart + idx + 1;

    return end;
}
