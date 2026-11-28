const fs = require('fs');
const path = require('path');

/**
 * Loads environment variables from config/env/.env and config/env/.env.local
 * without overriding already-set process.env values.
 */
function loadEnvFile(filePath, override = false) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (override || process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

const envDir = path.join(process.cwd(), 'config', 'env');
loadEnvFile(path.join(envDir, '.env'), false);
loadEnvFile(path.join(envDir, '.env.local'), true);
