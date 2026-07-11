// XP required to REACH each level. Level = highest threshold met.
// Curve: gentle early on, steeper later so leveling stays meaningful.
const LEVEL_THRESHOLDS = [];
for (let lvl = 1; lvl <= 50; lvl++) {
  LEVEL_THRESHOLDS.push({ level: lvl, xp: Math.round(50 * Math.pow(lvl, 1.6)) });
}
LEVEL_THRESHOLDS[0].xp = 0; // Level 1 starts at 0 XP

const TITLES = {
  1: 'Beginner',
  5: 'Grinder',
  10: 'Editor',
  20: 'Clip Machine',
  30: 'Viral Hunter',
  50: 'Whop Legend',
};

function getLevelForXp(xp) {
  let level = 1;
  for (const entry of LEVEL_THRESHOLDS) {
    if (xp >= entry.xp) level = entry.level;
    else break;
  }
  return level;
}

function getTitleForLevel(level) {
  const milestones = Object.keys(TITLES)
    .map(Number)
    .sort((a, b) => a - b);
  let title = TITLES[1];
  for (const m of milestones) {
    if (level >= m) title = TITLES[m];
  }
  return title;
}

function xpForNextLevel(currentLevel) {
  const next = LEVEL_THRESHOLDS.find((e) => e.level === currentLevel + 1);
  return next ? next.xp : null; // null = max level
}

module.exports = { getLevelForXp, getTitleForLevel, xpForNextLevel, LEVEL_THRESHOLDS, TITLES };
