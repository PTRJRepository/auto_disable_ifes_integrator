
import { isProcessRunning, killProcess } from './process-killer';
import { loadConfig, type Config } from './config-manager';

function isTimeInRange(startTime: string, endTime: string): boolean {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);

    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    if (startMinutes <= endMinutes) {
        // Range within same day (e.g., 09:00 to 17:00)
        return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
    } else {
        // Range spans across midnight (e.g., 21:00 to 04:00)
        return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
    }
}

export async function checkAndKill() {
    const config = await loadConfig();

    if (!config.enabled) {
        return;
    }

    if (isTimeInRange(config.startTime, config.endTime)) {
        const isRunning = await isProcessRunning(config.targetProcess);
        if (isRunning) {
            console.log(`[${new Date().toLocaleString()}] Target process found active within restricted time. Killing...`);
            await killProcess(config.targetProcess);
        }
    }
}

// Singleton interval reference
let intervalId: Timer | null = null;

export function startScheduler(intervalMs: number = 60000) {
    if (intervalId) clearInterval(intervalId);
    console.log('Scheduler started.');

    // Run immediately on start
    checkAndKill();

    intervalId = setInterval(() => {
        checkAndKill();
    }, intervalMs);
}

export function stopScheduler() {
    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        console.log('Scheduler stopped.');
    }
}
