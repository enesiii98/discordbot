// Static achievement catalog. `key` is stored on the user's unlocked list.
const ACHIEVEMENTS = [
  { key: 'first_clip', name: 'First Clip', emoji: '🎬', check: (s) => s.totalClips >= 1 },
  { key: 'clips_10', name: '10 Clips', emoji: '🎞️', check: (s) => s.totalClips >= 10 },
  { key: 'clips_100', name: '100 Clips', emoji: '📼', check: (s) => s.totalClips >= 100 },
  { key: 'clips_500', name: '500 Clips', emoji: '🏭', check: (s) => s.totalClips >= 500 },

  { key: 'first_10', name: 'First $10', emoji: '💵', check: (s) => s.totalEarnings >= 10 },
  { key: 'first_100', name: 'First $100', emoji: '💰', check: (s) => s.totalEarnings >= 100 },
  { key: 'first_1000', name: 'First $1000', emoji: '🤑', check: (s) => s.totalEarnings >= 1000 },

  { key: 'views_10k', name: '10K Total Views', emoji: '👀', check: (s) => s.totalViews >= 10000 },
  { key: 'views_100k', name: '100K Total Views', emoji: '🔥', check: (s) => s.totalViews >= 100000 },
  { key: 'views_1m', name: '1M Total Views', emoji: '🚀', check: (s) => s.totalViews >= 1000000 },

  { key: 'streak_7', name: '7 Day Streak', emoji: '📅', check: (s) => s.longestStreak >= 7 },
  { key: 'streak_30', name: '30 Day Streak', emoji: '🗓️', check: (s) => s.longestStreak >= 30 },
  { key: 'streak_100', name: '100 Day Streak', emoji: '🏆', check: (s) => s.longestStreak >= 100 },

  // These two are event-driven rather than stat-driven; they're unlocked
  // directly by the submission flow / weekly recap, not by checkAchievements.
  { key: 'first_viral', name: 'First Viral Clip', emoji: '🌋', check: () => false, manual: true },
  { key: 'best_clip_week', name: 'Best Clip Of The Week', emoji: '👑', check: () => false, manual: true },
];

const VIRAL_VIEW_THRESHOLD = 500000;

/**
 * Checks a user's stats against all non-manual achievements and returns
 * any newly unlocked ones (does not mutate).
 */
function checkAchievements(userStats, alreadyUnlocked = []) {
  const unlocked = [];
  for (const a of ACHIEVEMENTS) {
    if (a.manual) continue;
    if (!alreadyUnlocked.includes(a.key) && a.check(userStats)) {
      unlocked.push(a);
    }
  }
  return unlocked;
}

function getAchievement(key) {
  return ACHIEVEMENTS.find((a) => a.key === key);
}

module.exports = { ACHIEVEMENTS, VIRAL_VIEW_THRESHOLD, checkAchievements, getAchievement };
