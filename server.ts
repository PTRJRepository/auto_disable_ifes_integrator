
import express from 'express';
import { loadConfig, saveConfig } from './config-manager';
import { addToStartup, removeFromStartup, checkStartupStatus } from './startup';
import open, { apps } from 'open';

const app = express();
const PORT = 3000;

app.use(express.json());

// Embedded HTML Content
const HTML_CONTENT = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Auto Task Killer Config</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background-color: #f4f4f9;
            color: #333;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
        }
        .container {
            background: white;
            padding: 2rem;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            width: 350px;
        }
        h1 {
            text-align: center;
            color: #444;
            margin-bottom: 1.5rem;
        }
        .form-group {
            margin-bottom: 1rem;
        }
        label {
            display: block;
            margin-bottom: 0.5rem;
            font-weight: 600;
        }
        input[type="text"], input[type="time"] {
            width: 100%;
            padding: 0.5rem;
            border: 1px solid #ddd;
            border-radius: 4px;
            box-sizing: border-box;
        }
        .checkbox-group {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            margin-bottom: 1rem;
        }
        button {
            width: 100%;
            padding: 0.75rem;
            background-color: #007bff;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 1rem;
            transition: background-color 0.2s;
        }
        button:hover {
            background-color: #0056b3;
        }
        .status {
            text-align: center;
            margin-top: 1rem;
            font-size: 0.9rem;
            color: #666;
        }
    </style>
</head>
<body>

<div class="container">
    <h1>Auto Task Killer</h1>
    
    <div class="form-group">
        <label for="targetProcess">Target Process</label>
        <input type="text" id="targetProcess" value="PTRJ_IFES_Integrator.exe">
    </div>

    <div class="form-group">
        <label for="startTime">Start Time</label>
        <input type="time" id="startTime">
    </div>

    <div class="form-group">
        <label for="endTime">End Time</label>
        <input type="time" id="endTime">
    </div>

    <div class="checkbox-group">
        <input type="checkbox" id="enabled">
        <label for="enabled" style="margin:0">Enable Auto Kill</label>
    </div>

    <div class="checkbox-group">
        <input type="checkbox" id="isStartup">
        <label for="isStartup" style="margin:0">Run on Startup</label>
    </div>

    <button onclick="saveConfig()">Save Settings</button>
    <div class="status" id="status"></div>
</div>

<script>
    async function loadConfig() {
        try {
            const res = await fetch('/api/config');
            const config = await res.json();
            
            document.getElementById('targetProcess').value = config.targetProcess;
            document.getElementById('startTime').value = config.startTime;
            document.getElementById('endTime').value = config.endTime;
            document.getElementById('enabled').checked = config.enabled;
            document.getElementById('isStartup').checked = config.isStartup || false; 
        } catch (e) {
            console.error(e);
            document.getElementById('status').innerText = 'Failed to load config.';
        }
    }

    async function saveConfig() {
        const config = {
            targetProcess: document.getElementById('targetProcess').value,
            startTime: document.getElementById('startTime').value,
            endTime: document.getElementById('endTime').value,
            enabled: document.getElementById('enabled').checked,
            isStartup: document.getElementById('isStartup').checked
        };

        try {
            const res = await fetch('/api/config', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config)
            });
            if (res.ok) {
                document.getElementById('status').innerText = 'Settings saved successfully!';
                setTimeout(() => document.getElementById('status').innerText = '', 3000);
            } else {
                document.getElementById('status').innerText = 'Error saving settings.';
            }
        } catch (e) {
            console.error(e);
            document.getElementById('status').innerText = 'Error connecting to server.';
        }
    }

    loadConfig();
</script>

</body>
</html>
`;

// Serve embedded HTML
app.get('/', (req, res) => {
    res.send(HTML_CONTENT);
});

// API to get current config
app.get('/api/config', async (req, res) => {
    const config = await loadConfig();
    const startupStatus = await checkStartupStatus();
    res.json({ ...config, isStartup: startupStatus });
});

// API to update config
app.post('/api/config', async (req, res) => {
    const newConfig = req.body;
    // Separate startup status from config file
    const { isStartup, ...configToSave } = newConfig;

    await saveConfig(configToSave);

    if (isStartup) {
        await addToStartup();
    } else {
        await removeFromStartup();
    }

    res.json({ success: true });
});

export function startServer() {
    app.listen(PORT, async () => {
        const url = `http://localhost:${PORT}`;
        console.log(`GUI Server running at ${url}`);

        // Try to open in "App Mode" (Chrome/Edge)
        try {
            await open(url, {
                app: {
                    name: apps.edge,
                    arguments: ['--app=' + url]
                }
            });
        } catch (e) {
            // Fallback to default browser if edge fails or not found
            await open(url);
        }
    });
}
