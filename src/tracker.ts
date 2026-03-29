import fs from "node:fs/promises";
import path from "node:path";
import { CONFIG } from "./config.js";

export interface ProcessedFile {
    modifiedTime: number;
    chunksCount: number;
    processedAt: string;
}

export interface TrackerState {
    files: Record<string, ProcessedFile>;
}

export class Tracker {
    private stateFile: string;
    private state: TrackerState = { files: {} };

    constructor(stateFile: string = CONFIG.STATE_FILE) {
        this.stateFile = stateFile;
    }

    async load(): Promise<void> {
        try {
            const data = await fs.readFile(this.stateFile, "utf-8");
            this.state = JSON.parse(data);
        } catch (error: any) {
            if (error.code !== "ENOENT") {
                throw error;
            }
            this.state = { files: {} };
        }
    }

    async save(): Promise<void> {
        await fs.mkdir(path.dirname(this.stateFile), { recursive: true });
        await fs.writeFile(this.stateFile, JSON.stringify(this.state, null, 2), "utf-8");
    }

    async isProcessed(filePath: string, modifiedTime: number): Promise<boolean> {
        const fileState = this.state.files[filePath];
        if (!fileState) return false;

        return fileState.modifiedTime === modifiedTime;
    }

    async markProcessed(filePath: string, modifiedTime: number, chunksCount: number): Promise<void> {
        this.state.files[filePath] = {
            modifiedTime,
            chunksCount,
            processedAt: new Date().toISOString()
        };
        await this.save();
    }
}
