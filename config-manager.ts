
import { join, dirname } from 'path';
import { readFile, writeFile } from 'fs/promises';

export interface Config {
    targetProcess: string;
    startTime: string; // "HH:MM"
    endTime: string;   // "HH:MM"
    enabled: boolean;
}

// In compiled bun app, execPath is the exe. In dev, it's bun.exe.
// We want the config to be next to the executable (or script in dev).
const isCompiled = process.execPath.endsWith('.exe') && !process.execPath.includes('bun.exe');
// Note: bun.exe check is a heuristic. in compiled app, name is app.exe.
// Better: check if we are in a bun runtime with source?
// Actually, process.cwd() is usually fine for a portable app if run from its dir.
// But to be safe for shortcuts:
const CONFIG_PATH = join(dirname(process.execPath), 'config.json');

export async function loadConfig(): Promise<Config> {
    try {
        const data = await readFile(CONFIG_PATH, 'utf-8');
        return JSON.parse(data) as Config;
    } catch (error) {
        console.error('Error loading config, using defaults:', error);
        return {
            targetProcess: "PTRJ_IFES_Integrator.exe",
            startTime: "21:00",
            endTime: "04:00",
            enabled: true
        };
    }
}

export async function saveConfig(config: Config): Promise<void> {
    try {
        await writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
    } catch (error) {
        console.error('Error saving config:', error);
    }
}
