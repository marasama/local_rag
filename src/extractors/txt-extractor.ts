import fs from "node:fs/promises";
import { ExtractorResult } from "./pdf-extractor.js";

export async function extractTxt(filePath: string): Promise<ExtractorResult> {
    const text = await fs.readFile(filePath, "utf-8");
    return {
        text,
        metadata: {}
    };
}
