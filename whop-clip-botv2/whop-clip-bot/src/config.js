require('dotenv').config();

const adminUserIds = (process.env.ADMIN_USER_IDS || '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);

module.exports = {
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID || null,
  adminUserIds,
  refreshCron: process.env.REFRESH_CRON || '0 */6 * * *',
  dailyRecapCron: process.env.DAILY_RECAP_CRON || '59 23 * * *',
  weeklyRecapCron: process.env.WEEKLY_RECAP_CRON || '59 23 * * 0',

  // Channel names created/used by /setupserver.
  // These are looked up by name inside the configured guild.
  channels: {
    rules: 'rules-goals',
    announcements: 'announcements',
    submitClips: 'submit-clips',
    campaigns: 'campaigns',
    clipVault: 'clip-vault',
    leaderboard: 'leaderboard',
    dailyStats: 'daily-stats',
    weeklyStats: 'weekly-stats',
    dailyGoals: 'daily-goals',
    winsAndLosses: 'wins-and-losses',
    achievements: 'achievements',
    levelUps: 'level-ups',
    chat: 'chat',
    clipIdeas: 'clip-ideas',
  },

  serverStructure: [
    {
      category: 'INFO',
      channels: ['rules-goals', 'announcements'],
    },
    {
      category: 'CLIPPING',
      channels: ['submit-clips', 'campaigns', 'clip-vault'],
    },
    {
      category: 'STATS',
      channels: ['leaderboard', 'daily-stats', 'weekly-stats'],
    },
    {
      category: 'ACCOUNTABILITY',
      channels: ['daily-goals', 'wins-and-losses'],
    },
    {
      category: 'GAMIFICATION',
      channels: ['achievements', 'level-ups'],
    },
    {
      category: 'GENERAL',
      channels: ['chat', 'clip-ideas'],
    },
  ],
};
