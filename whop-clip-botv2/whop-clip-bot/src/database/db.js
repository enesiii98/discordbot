const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

const DEFAULTS = {
  'users.json': {},
  'clips.json': [],
  'campaigns.json': {},
  'achievements.json': {},
  'config.json': { guildId: null, setupComplete: false },
};

// In-memory cache so we don't hit disk on every read.
const cache = {};

function filePath(name) {
  return path.join(DATA_DIR, name);
}

function ensureFile(name) {
  const fp = filePath(name);
  if (!fs.existsSync(fp)) {
    fs.writeFileSync(fp, JSON.stringify(DEFAULTS[name] ?? {}, null, 2));
  }
}

function backup(name) {
  try {
    const fp = filePath(name);
    if (!fs.existsSync(fp)) return;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(BACKUP_DIR, `${name}.${stamp}.bak`);
    fs.copyFileSync(fp, backupPath);

    // Keep only the last 20 backups per file to avoid unbounded growth.
    const prefix = `${name}.`;
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith(prefix))
      .sort();
    while (files.length > 20) {
      fs.unlinkSync(path.join(BACKUP_DIR, files.shift()));
    }
  } catch (err) {
    console.error(`[db] backup failed for ${name}:`, err.message);
  }
}

function restoreFromBackup(name) {
  const prefix = `${name}.`;
  const files = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.startsWith(prefix))
    .sort()
    .reverse();

  for (const f of files) {
    try {
      const raw = fs.readFileSync(path.join(BACKUP_DIR, f), 'utf8');
      const parsed = JSON.parse(raw);
      console.warn(`[db] recovered ${name} from backup ${f}`);
      return parsed;
    } catch {
      continue; // try the next backup
    }
  }
  console.warn(`[db] no valid backup found for ${name}, using default`);
  return DEFAULTS[name] ?? {};
}

function read(name) {
  if (cache[name] !== undefined) return cache[name];

  ensureFile(name);
  const fp = filePath(name);
  try {
    const raw = fs.readFileSync(fp, 'utf8');
    const parsed = raw.trim() === '' ? DEFAULTS[name] ?? {} : JSON.parse(raw);
    cache[name] = parsed;
    return parsed;
  } catch (err) {
    console.error(`[db] ${name} is corrupted (${err.message}), attempting recovery...`);
    const recovered = restoreFromBackup(name);
    cache[name] = recovered;
    write(name, recovered);
    return recovered;
  }
}

function write(name, data) {
  cache[name] = data;
  const fp = filePath(name);
  try {
    // Backup existing file before overwriting.
    backup(name);
    // Write atomically via a temp file, then rename.
    const tmp = `${fp}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, fp);
  } catch (err) {
    console.error(`[db] failed to write ${name}:`, err.message);
  }
}

module.exports = {
  read,
  write,
  users: () => read('users.json'),
  saveUsers: (data) => write('users.json', data),
  clips: () => read('clips.json'),
  saveClips: (data) => write('clips.json', data),
  campaigns: () => read('campaigns.json'),
  saveCampaigns: (data) => write('campaigns.json', data),
  achievements: () => read('achievements.json'),
  saveAchievements: (data) => write('achievements.json', data),
  config: () => read('config.json'),
  saveConfig: (data) => write('config.json', data),
};
