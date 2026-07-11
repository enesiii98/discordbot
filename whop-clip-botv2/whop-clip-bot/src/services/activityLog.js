const fs = require('fs');
const path = require('path');
const { dayKey } = require('./streaks');

const FILE = path.join(__dirname, '..', '..', 'data', 'activity.json');

function load() {
  try {
    if (!fs.existsSync(FILE)) return { days: {} };
    const raw = fs.readFileSync(FILE, 'utf8');
    return raw.trim() === '' ? { days: {} } : JSON.parse(raw);
  } catch (err) {
    console.error('[activityLog] failed to read, resetting:', err.message);
    return { days: {} };
  }
}

function save(data) {
  try {
    fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('[activityLog] failed to write:', err.message);
  }
}

function ensureDay(data, date) {
  if (!data.days[date]) {
    data.days[date] = { clipsSubmitted: 0, viewsGained: 0, earningsGained: 0, perUser: {}, bestClip: null };
  }
  return data.days[date];
}

function ensureUser(day, userId) {
  if (!day.perUser[userId]) {
    day.perUser[userId] = { clips: 0, views: 0, earnings: 0 };
  }
  return day.perUser[userId];
}

/** Record a brand-new clip submission. */
function recordSubmission(userId, views, earnings, clipId) {
  const data = load();
  const day = ensureDay(data, dayKey());
  day.clipsSubmitted += 1;
  day.viewsGained += views;
  day.earningsGained += earnings;
  const u = ensureUser(day, userId);
  u.clips += 1;
  u.views += views;
  u.earnings += earnings;

  if (!day.bestClip || views > day.bestClip.views) {
    day.bestClip = { clipId, userId, views };
  }
  save(data);
}

/** Record a view/earnings change from /setviews or a scheduled refresh (no new clip). */
function recordViewDelta(userId, viewsDelta, earningsDelta) {
  if (viewsDelta === 0 && earningsDelta === 0) return;
  const data = load();
  const day = ensureDay(data, dayKey());
  day.viewsGained += viewsDelta;
  day.earningsGained += earningsDelta;
  const u = ensureUser(day, userId);
  u.views += viewsDelta;
  u.earnings += earningsDelta;
  save(data);
}

function getDay(date) {
  const data = load();
  return data.days[date] || { clipsSubmitted: 0, viewsGained: 0, earningsGained: 0, perUser: {}, bestClip: null };
}

/** Sums the last N days (including today) into one summary object. */
function getLastNDaysSummary(n) {
  const data = load();
  const summary = { clipsSubmitted: 0, viewsGained: 0, earningsGained: 0, perUser: {}, bestClip: null };
  const today = new Date();

  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const day = data.days[key];
    if (!day) continue;

    summary.clipsSubmitted += day.clipsSubmitted;
    summary.viewsGained += day.viewsGained;
    summary.earningsGained += day.earningsGained;
    for (const [userId, stats] of Object.entries(day.perUser)) {
      if (!summary.perUser[userId]) summary.perUser[userId] = { clips: 0, views: 0, earnings: 0 };
      summary.perUser[userId].clips += stats.clips;
      summary.perUser[userId].views += stats.views;
      summary.perUser[userId].earnings += stats.earnings;
    }
    if (day.bestClip && (!summary.bestClip || day.bestClip.views > summary.bestClip.views)) {
      summary.bestClip = day.bestClip;
    }
  }

  return summary;
}

/** Prunes day entries older than `days` days to keep the file small. */
function pruneOlderThan(days = 90) {
  const data = load();
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - days);
  const cutoffKey = cutoff.toISOString().slice(0, 10);

  for (const key of Object.keys(data.days)) {
    if (key < cutoffKey) delete data.days[key];
  }
  save(data);
}

module.exports = { recordSubmission, recordViewDelta, getDay, getLastNDaysSummary, pruneOlderThan };
