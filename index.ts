
import { startServer } from './server';
import { startScheduler } from './scheduler';
import fs from 'fs';
import path from 'path';

const logPath = path.join(path.dirname(process.execPath), 'app_debug.log');

function log(message: string) {
    const msg = `[${new Date().toISOString()}] ${message}\n`;
    try {
        fs.appendFileSync(logPath, msg);
        process.stdout.write(msg);
    } catch (e) {
        // If we can't write to log, just print
        console.log(message);
    }
}

log('Starting Auto Task Killer...');

process.on('uncaughtException', (err) => {
    log(`Uncaught Exception: ${err.message}\n${err.stack}`);
    // Keep process alive for a moment so user can see?
    // Actually, for a service, we might want to exit. But for debugging, we log.
});

process.on('unhandledRejection', (reason, promise) => {
    log(`Unhandled Rejection at: ${promise}, reason: ${reason}`);
});

(async () => {
    try {
        // Start the Web Server (GUI)
        log('Initializing Server...');
        startServer();
        log('Server initialized.');

        // Start the Background Scheduler
        log('Initializing Scheduler...');
        startScheduler();
        log('Scheduler initialized.');

        // Keep alive
        log('App running.');

        // Prevent immediate exit if something async finishes (though express should keep it open)
        setInterval(() => { }, 1000 * 60 * 60);

    } catch (error) {
        log(`Fatal Error during startup: ${error}`);
    }
})();