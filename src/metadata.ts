import path from "node:path";
import { CONFIG } from "./config.js";

export function extractMetadata(filePath: string, rawMetadata?: Record<string, any>) {
    const relativePath = path.relative(CONFIG.NOTLAR_DIR, filePath);
    const parts = relativePath.split(path.sep);

    const fileName = parts.pop() || "";
    const fileNameWithoutExtension = path.parse(fileName).name;

    let category: string | undefined = undefined;
    let subcategory: string | undefined = undefined;

    if (parts.length > 0) {
        category = parts[0];
        if (parts.length > 1) {
            subcategory = parts.slice(1).join("/");
        }
    }

    let title = rawMetadata?.title;
    if (!title || title.trim() === "") {
        title = fileNameWithoutExtension;
    }

    return {
        ...rawMetadata,
        category,
        subcategory,
        title,
        author: rawMetadata?.author,
    };
}
