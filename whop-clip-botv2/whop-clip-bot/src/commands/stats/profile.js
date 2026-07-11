const { SlashCommandBuilder } = require('discord.js');
const db = require('../../database/db');
const { getOrCreateUser } = require('../../services/userStore');
const { getTitleForLevel, xpForNextLevel } = require('../../services/levels');
const { getAchievement } = require('../../services/achievements');
const { baseEmbed, formatMoney, formatNumber, COLORS } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('profile')
    .setDescription('View your (or someone else\'s) clipping profile')
    .addUserOption((opt) =>
      opt.setName('user').setDescription('Whose profile to view').setRequired(false)
    ),

  async execute(interaction) {
    const target = interaction.options.getUser('user') || interaction.user;
    const user = getOrCreateUser(target.id, target.username);

    const users = db.users();
    const ranking = Object.entries(users)
      .sort((a, b) => b[1].totalEarnings - a[1].totalEarnings)
      .map(([id]) => id);
    const rank = ranking.indexOf(target.id) + 1;

    const nextLevelXp = xpForNextLevel(user.level);
    const xpProgress = nextLevelXp ? `${formatNumber(user.xp)} / ${formatNumber(nextLevelXp)} XP` : `${formatNumber(user.xp)} XP (MAX LEVEL)`;

    const achievementList = user.achievements.length
      ? user.achievements
          .map((key) => getAchievement(key))
          .filter(Boolean)
          .map((a) => `${a.emoji} ${a.name}`)
          .join('\n')
      : '_None yet_';

    const embed = baseEmbed(`📊 ${target.username}'s Profile`)
      .setColor(COLORS.primary)
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: 'Level', value: `**${user.level}** — ${getTitleForLevel(user.level)}`, inline: true },
        { name: 'XP', value: xpProgress, inline: true },
        { name: 'Rank', value: rank ? `#${rank}` : 'Unranked', inline: true },
        { name: 'Total Clips', value: formatNumber(user.totalClips), inline: true },
        { name: 'Total Views', value: formatNumber(user.totalViews), inline: true },
        { name: 'Total Earnings', value: formatMoney(user.totalEarnings), inline: true },
        { name: 'Current Streak', value: `🔥 ${user.currentStreak} days`, inline: true },
        { name: 'Longest Streak', value: `🏆 ${user.longestStreak} days`, inline: true },
        { name: '\u200b', value: '\u200b', inline: true },
        { name: `Achievements (${user.achievements.length})`, value: achievementList }
      );

    return interaction.reply({ embeds: [embed] });
  },
};
