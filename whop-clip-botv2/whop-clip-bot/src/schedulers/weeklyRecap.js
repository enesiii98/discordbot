const cron = require('node-cron');
const config = require('../config');
const db = require('../database/db');
const activityLog = require('../services/activityLog');
const { postTo } = require('../utils/channels');
const { baseEmbed, formatMoney, formatNumber, COLORS } = require('../utils/embeds');
const { announceAchievement } = require('../services/announcer');
const { saveUser } = require('../services/userStore');

async function postWeeklyRecap(guild) {
  const summary = activityLog.getLastNDaysSummary(7);
  const users = db.users();

  const perUserEntries = Object.entries(summary.perUser).sort((a, b) => b[1].earnings - a[1].earnings);
  let winnerText = '_No submissions this week_';
  let winnerId = null;
  if (perUserEntries.length > 0) {
    const [topId, topStats] = perUserEntries[0];
    winnerId = topId;
    const username = users[topId]?.username || `<@${topId}>`;
    winnerText = `**${username}** — ${formatMoney(topStats.earnings)} earned, ${formatNumber(topStats.views)} views`;
  }

  let bestClipText = '_No clips this week_';
  if (summary.bestClip) {
    const clip = db.clips().find((c) => c.id === summary.bestClip.clipId);
    const username = users[summary.bestClip.userId]?.username || `<@${summary.bestClip.userId}>`;
    bestClipText = clip
      ? `**${username}** — ${formatNumber(clip.currentViews)} views\n${clip.url}`
      : `**${username}** — ${formatNumber(summary.bestClip.views)} views`;
  }

  const embed = baseEmbed('📈 Weekly Recap')
    .setColor(COLORS.gold)
    .addFields(
      { name: 'Total Clips', value: formatNumber(summary.clipsSubmitted), inline: true },
      { name: 'Total Views', value: formatNumber(summary.viewsGained), inline: true },
      { name: 'Total Earnings', value: formatMoney(summary.earningsGained), inline: true },
      { name: 'Best Clip', value: bestClipText },
      { name: 'Weekly Winner', value: winnerText }
    );

  await postTo(guild, 'weeklyStats', { embeds: [embed] });

  // Award the "Best Clip Of The Week" achievement.
  if (summary.bestClip) {
    const bestUser = users[summary.bestClip.userId];
    if (bestUser && !bestUser.achievements.includes('best_clip_week')) {
      bestUser.achievements.push('best_clip_week');
      saveUser(summary.bestClip.userId, bestUser);
      await announceAchievement(guild, summary.bestClip.userId, 'best_clip_week');
    }
  }
}

function startWeeklyRecapScheduler(client) {
  cron.schedule(config.weeklyRecapCron, async () => {
    const cfg = db.config();
    if (!cfg.guildId) return;
    const guild = client.guilds.cache.get(cfg.guildId);
    if (!guild) return;

    console.log('[scheduler] posting weekly recap...');
    try {
      await postWeeklyRecap(guild);
    } catch (err) {
      console.error('[scheduler] weekly recap failed:', err);
    }
  });

  console.log(`[scheduler] weekly recap scheduled: "${config.weeklyRecapCron}"`);
}

module.exports = { startWeeklyRecapScheduler, postWeeklyRecap };
