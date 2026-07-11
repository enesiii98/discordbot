const db = require('../database/db');
const { getViews } = require('./viewRetrieval');
const { calculateEarnings } = require('./earnings');
const { checkViewMilestones, XP_VALUES } = require('./xp');
const { getLevelForXp } = require('./levels');
const { checkAchievements, VIRAL_VIEW_THRESHOLD } = require('./achievements');
const activityLog = require('./activityLog');

/**
 * Re-fetches views for every stored clip, recalculates earnings, and updates
 * each affected user's totals/XP/level/achievements accordingly.
 *
 * Returns a summary object used for the /refreshviews reply and daily recaps.
 */
async function refreshAllClips() {
  const clips = db.clips();
  const users = db.users();
  const campaigns = db.campaigns();

  let checked = 0;
  let updated = 0;
  let failed = 0;
  const levelUps = []; // { userId, newLevel }
  const newAchievements = []; // { userId, achievement }
  const newlyViral = []; // clip objects

  for (const clip of clips) {
    checked++;
    const { views } = await getViews(clip.url);

    if (views === null) {
      failed++;
      continue;
    }

    const viewsBefore = clip.currentViews || 0;
    if (views === viewsBefore) continue; // nothing changed

    const campaign = campaigns[clip.campaign];
    const cpm = campaign ? campaign.cpm : 0;

    const earningsBefore = clip.earnings || 0;
    const earningsAfter = calculateEarnings(views, cpm);
    const earningsDelta = earningsAfter - earningsBefore;
    const viewsDelta = views - viewsBefore;

    clip.currentViews = views;
    clip.earnings = earningsAfter;
    clip.lastChecked = new Date().toISOString();
    updated++;

    const user = users[clip.userId];
    if (!user) continue;

    user.totalViews = Math.max(0, (user.totalViews || 0) + viewsDelta);
    user.totalEarnings = Math.round(Math.max(0, (user.totalEarnings || 0) + earningsDelta) * 100) / 100;
    activityLog.recordViewDelta(clip.userId, viewsDelta, earningsDelta);

    // View milestone XP, tracked per-clip so it only fires once per clip.
    clip.milestonesEarned = clip.milestonesEarned || [];
    const { newlyEarned, xpGained } = checkViewMilestones(views, clip.milestonesEarned);
    if (xpGained > 0) {
      clip.milestonesEarned.push(...newlyEarned);
      user.xp = (user.xp || 0) + xpGained;
    }

    if (!clip.viral && views >= VIRAL_VIEW_THRESHOLD) {
      clip.viral = true;
      if (!user.achievements.includes('first_viral')) {
        user.achievements.push('first_viral');
        newAchievements.push({ userId: clip.userId, key: 'first_viral' });
      }
      newlyViral.push(clip);
    }

    const levelBefore = user.level || 1;
    const levelAfter = getLevelForXp(user.xp);
    if (levelAfter > levelBefore) {
      user.level = levelAfter;
      levelUps.push({ userId: clip.userId, newLevel: levelAfter });
    }

    const unlocked = checkAchievements(user, user.achievements);
    for (const a of unlocked) {
      user.achievements.push(a.key);
      newAchievements.push({ userId: clip.userId, key: a.key });
    }
  }

  db.saveClips(clips);
  db.saveUsers(users);

  return { checked, updated, failed, levelUps, newAchievements, newlyViral };
}

module.exports = { refreshAllClips };
