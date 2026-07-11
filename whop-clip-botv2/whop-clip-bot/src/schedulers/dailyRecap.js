const cron = require('node-cron');
const config = require('../config');
const db = require('../database/db');
const activityLog = require('../services/activityLog');
const { postTo } = require('../utils/channels');
const { baseEmbed, formatMoney, formatNumber, COLORS } = require('../utils/embeds');
const { dayKey } = require('../services/streaks');

function buildLeaderboardText(users) {
  const entries = Object.entries(users).sort((a, b) => b[1].totalEarnings - a[1].totalEarnings);
  if (entries.length === 0) return '_No data yet_';
  const medals = ['🥇', '🥈', '🥉'];
  return entries
    .map(([, u], i) => `${medals[i] || `${i + 1}.`} **${u.username}** — ${formatMoney(u.totalEarnings)}`)
    .join('\n');
}

async function postDailyRecap(guild) {
  const day = activityLog.getDay(dayKey());
  const users = db.users();

  let topPerformer = '_No submissions today_';
  const perUserEntries = Object.entries(day.perUser).sort((a, b) => b[1].earnings - a[1].earnings);
  if (perUserEntries.length > 0) {
    const [topId, topStats] = perUserEntries[0];
    const username = users[topId]?.username || `<@${topId}>`;
    topPerformer = `**${username}** — ${formatMoney(topStats.earnings)} · ${formatNumber(topStats.views)} views`;
  }

  const embed = baseEmbed('📅 Daily Recap')
    .setColor(COLORS.primary)
    .addFields(
      { name: 'Clips Submitted Today', value: formatNumber(day.clipsSubmitted), inline: true },
      { name: 'Views Gained Today', value: formatNumber(day.viewsGained), inline: true },
      { name: 'Earnings Today', value: formatMoney(day.earningsGained), inline: true },
      { name: 'Top Performer', value: topPerformer },
      { name: 'Current Leaderboard', value: buildLeaderboardText(users) }
    );

  await postTo(guild, 'dailyStats', { embeds: [embed] });
}

function startDailyRecapScheduler(client) {
  cron.schedule(config.dailyRecapCron, async () => {
    const cfg = db.config();
    if (!cfg.guildId) return;
    const guild = client.guilds.cache.get(cfg.guildId);
    if (!guild) return;

    console.log('[scheduler] posting daily recap...');
    try {
      await postDailyRecap(guild);
      activityLog.pruneOlderThan(90);
    } catch (err) {
      console.error('[scheduler] daily recap failed:', err);
    }
  });

  console.log(`[scheduler] daily recap scheduled: "${config.dailyRecapCron}"`);
}

module.exports = { startDailyRecapScheduler, postDailyRecap };
