const { postTo } = require('../utils/channels');
const { baseEmbed, COLORS } = require('../utils/embeds');
const { getTitleForLevel } = require('./levels');
const { getAchievement } = require('./achievements');
const db = require('../database/db');

async function announceLevelUp(guild, userId, newLevel) {
  const users = db.users();
  const username = users[userId]?.username || `<@${userId}>`;
  const title = getTitleForLevel(newLevel);

  const embed = baseEmbed('⬆️ Level Up!')
    .setColor(COLORS.gold)
    .setDescription(`**${username}** just reached **Level ${newLevel}** — *${title}*!`);

  await postTo(guild, 'levelUps', { embeds: [embed] });
}

async function announceAchievement(guild, userId, achievementKey) {
  const achievement = getAchievement(achievementKey);
  if (!achievement) return;

  const users = db.users();
  const username = users[userId]?.username || `<@${userId}>`;

  const embed = baseEmbed(`${achievement.emoji} Achievement Unlocked!`)
    .setColor(COLORS.gold)
    .setDescription(`**${username}** unlocked **${achievement.name}**!`);

  await postTo(guild, 'achievements', { embeds: [embed] });
}

/**
 * Convenience wrapper for the output shape of refreshAllClips() /
 * the submission flow: { levelUps: [{userId,newLevel}], newAchievements: [{userId,key}] }
 */
async function announceLevelUpsAndAchievements(guild, result) {
  if (!guild) return;
  for (const lu of result.levelUps || []) {
    await announceLevelUp(guild, lu.userId, lu.newLevel);
  }
  for (const a of result.newAchievements || []) {
    await announceAchievement(guild, a.userId, a.key);
  }
}

module.exports = { announceLevelUp, announceAchievement, announceLevelUpsAndAchievements };
