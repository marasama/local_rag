import fs from "node:fs/promises";
import { PDFParse } from "pdf-parse";

export interface ExtractorResult {
    text: string;
    metadata: {
        pageCount?: number;
        title?: string;
        author?: string;
        [key: string]: any;
    };
}

export async function extractPdf(filePath: string): Promise<ExtractorResult> {
    const dataBuffer = await fs.readFile(filePath);
    const parser = new PDFParse({ data: dataBuffer });

    try {
        const infoResult = await parser.getInfo({ parsePageInfo: true });
        const textResult = await parser.getText();

        return {
            text: textResult.text,
            metadata: {
                pageCount: infoResult.total,
                title: infoResult.info?.Title || undefined,
                author: infoResult.info?.Author || undefined,
            }
        };
    } finally {
        await parser.destroy();
    }
}
