
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function isProcessRunning(processName: string): Promise<boolean> {
  try {
    const { stdout } = await execAsync(`tasklist /FI "IMAGENAME eq ${processName}" /FO CSV /NH`);
    return stdout.toLowerCase().includes(processName.toLowerCase());
  } catch (error) {
    console.error('Error checking process:', error);
    if (error instanceof Error) console.error(error.message);
    return false;
  }
}

export async function killProcess(processName: string): Promise<boolean> {
  try {
    await execAsync(`taskkill /IM "${processName}" /F`);
    console.log(`Successfully killed process: ${processName}`);
    return true;
  } catch (error) {
    // If process not found (often happens if it closes just before kill), ignore
    if (String(error).includes('not found')) {
      return false;
    }
    console.error(`Failed to kill process ${processName}:`, error);
    return false;
  }
}
