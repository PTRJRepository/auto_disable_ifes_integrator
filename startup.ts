
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);
const REG_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const APP_NAME = 'AutoTaskKiller';

export async function addToStartup(): Promise<boolean> {
    try {
        // Assuming the executable will be in the same directory and named 'app.exe'
        // or we use process.execPath if we are running the compiled exe
        const exePath = process.execPath.endsWith('bun.exe')
            ? `"${process.execPath}" "${path.join(process.cwd(), 'index.ts')}"` // For dev
            : `"${process.execPath}"`; // For compiled exe

        const command = `reg add "${REG_KEY}" /v "${APP_NAME}" /t REG_SZ /d ${exePath} /f`;
        await execAsync(command);
        console.log('Added to startup.');
        return true;
    } catch (error) {
        console.error('Failed to add to startup:', error);
        return false;
    }
}

export async function removeFromStartup(): Promise<boolean> {
    try {
        const command = `reg delete "${REG_KEY}" /v "${APP_NAME}" /f`;
        await execAsync(command);
        console.log('Removed from startup.');
        return true;
    } catch (error) {
        console.error('Failed to remove from startup:', error);
        return false;
    }
}

export async function checkStartupStatus(): Promise<boolean> {
    try {
        const { stdout } = await execAsync(`reg query "${REG_KEY}" /v "${APP_NAME}"`);
        return stdout.includes(APP_NAME);
    } catch (error) {
        return false;
    }
}
