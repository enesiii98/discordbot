const cron = require('node-cron');
const config = require('../config');
const db = require('../database/db');
const { refreshAllClips } = require('../services/refresh');
const { announceLevelUpsAndAchievements } = require('../services/announcer');
const { postTo } = require('../utils/channels');
const { baseEmbed, COLORS } = require('../utils/embeds');

function startRefreshScheduler(client) {
  cron.schedule(config.refreshCron, async () => {
    const cfg = db.config();
    if (!cfg.guildId) return; // /setupserver hasn't run yet

    const guild = client.guilds.cache.get(cfg.guildId);
    if (!guild) return;

    console.log('[scheduler] running scheduled view refresh...');
    try {
      const result = await refreshAllClips();
      await announceLevelUpsAndAchievements(guild, result);

      if (result.updated > 0) {
        const embed = baseEmbed('🔄 Auto Refresh')
          .setColor(COLORS.primary)
          .setDescription(
            `Checked ${result.checked} clips, updated ${result.updated}${result.failed ? `, ${result.failed} failed (use /setviews)` : ''}.`
          );
        await postTo(guild, 'dailyStats', { embeds: [embed] });
      }
      console.log(`[scheduler] refresh complete: checked=${result.checked} updated=${result.updated} failed=${result.failed}`);
    } catch (err) {
      console.error('[scheduler] refresh failed:', err);
    }
  });

  console.log(`[scheduler] view refresh scheduled: "${config.refreshCron}"`);
}

module.exports = { startRefreshScheduler };
