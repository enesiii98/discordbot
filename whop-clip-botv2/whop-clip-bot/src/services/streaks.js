function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10); // YYYY-MM-DD
}

function daysBetween(a, b) {
  const d1 = new Date(a + 'T00:00:00Z');
  const d2 = new Date(b + 'T00:00:00Z');
  return Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
}

/**
 * Updates a user's streak based on today's activity.
 * Mutates and returns { currentStreak, longestStreak, streakExtended, streakBroken }
 */
function updateStreakOnSubmission(user) {
  const today = dayKey();
  const last = user.lastSubmissionDate;

  let streakExtended = false;
  let streakBroken = false;

  if (!last) {
    user.currentStreak = 1;
    streakExtended = true;
  } else {
    const diff = daysBetween(last, today);
    if (diff === 0) {
      // Already submitted today, streak unchanged.
    } else if (diff === 1) {
      user.currentStreak = (user.currentStreak || 0) + 1;
      streakExtended = true;
    } else if (diff > 1) {
      streakBroken = user.currentStreak > 0;
      user.currentStreak = 1;
      streakExtended = true;
    }
  }

  user.lastSubmissionDate = today;
  user.longestStreak = Math.max(user.longestStreak || 0, user.currentStreak || 0);

  return {
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    streakExtended,
    streakBroken,
  };
}

module.exports = { dayKey, daysBetween, updateStreakOnSubmission };
