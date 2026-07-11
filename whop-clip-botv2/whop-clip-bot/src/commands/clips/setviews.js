const { SlashCommandBuilder } = require('discord.js');
const db = require('../../database/db');
const { calculateEarnings } = require('../../services/earnings');
const { checkViewMilestones } = require('../../services/xp');
const { getLevelForXp } = require('../../services/levels');
const { checkAchievements, VIRAL_VIEW_THRESHOLD } = require('../../services/achievements');
const { getOrCreateUser, saveUser } = require('../../services/userStore');
const { successEmbed, errorEmbed, formatMoney, formatNumber } = require('../../utils/embeds');
const { announceLevelUpsAndAchievements } = require('../../services/announcer');
const activityLog = require('../../services/activityLog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setviews')
    .setDescription('Manually set the view count for a previously submitted clip')
    .addStringOption((opt) =>
      opt.setName('link').setDescription('The exact clip URL you submitted').setRequired(true)
    )
    .addIntegerOption((opt) =>
      opt.setName('views').setDescription('Current view count').setRequired(true).setMinValue(0)
    ),

  async execute(interaction) {
    const link = interaction.options.getString('link').trim();
    const views = interaction.options.getInteger('views');

    const clips = db.clips();
    const clip = clips.find((c) => c.url === link);
    if (!clip) {
      return interaction.reply({
        embeds: [errorEmbed('Clip Not Found', 'No submitted clip matches that link. Use /submit first.')],
        ephemeral: true,
      });
    }

    const campaigns = db.campaigns();
    const campaign = campaigns[clip.campaign];
    const cpm = campaign ? campaign.cpm : 0;

    const viewsBefore = clip.currentViews || 0;
    const earningsBefore = clip.earnings || 0;
    const earningsAfter = calculateEarnings(views, cpm);
    const viewsDelta = views - viewsBefore;
    const earningsDelta = earningsAfter - earningsBefore;

    clip.currentViews = views;
    clip.earnings = earningsAfter;
    clip.lastChecked = new Date().toISOString();

    const users = db.users();
    const user = getOrCreateUser(clip.userId, users[clip.userId]?.username);
    user.totalViews = Math.max(0, user.totalViews + viewsDelta);
    user.totalEarnings = Math.round(Math.max(0, user.totalEarnings + earningsDelta) * 100) / 100;

    clip.milestonesEarned = clip.milestonesEarned || [];
    const { newlyEarned, xpGained } = checkViewMilestones(views, clip.milestonesEarned);
    clip.milestonesEarned.push(...newlyEarned);
    user.xp += xpGained;

    let unlockedViral = false;
    if (!clip.viral && views >= VIRAL_VIEW_THRESHOLD) {
      clip.viral = true;
      if (!user.achievements.includes('first_viral')) {
        user.achievements.push('first_viral');
        unlockedViral = true;
      }
    }

    const levelBefore = user.level;
    user.level = getLevelForXp(user.xp);
    const leveledUp = user.level > levelBefore;

    const unlockedAchievements = checkAchievements(user, user.achievements);
    for (const a of unlockedAchievements) user.achievements.push(a.key);

    saveUser(clip.userId, user);
    db.saveClips(clips);
    activityLog.recordViewDelta(clip.userId, viewsDelta, earningsDelta);

    await interaction.reply({
      embeds: [
        successEmbed(
          '✅ Views Updated',
          `**Views:** ${formatNumber(viewsBefore)} → ${formatNumber(views)}\n**Earnings:** ${formatMoney(earningsBefore)} → ${formatMoney(earningsAfter)}`
        ),
      ],
    });

    await announceLevelUpsAndAchievements(interaction.guild, {
      levelUps: leveledUp ? [{ userId: clip.userId, newLevel: user.level }] : [],
      newAchievements: [
        ...unlockedAchievements.map((a) => ({ userId: clip.userId, key: a.key })),
        ...(unlockedViral ? [{ userId: clip.userId, key: 'first_viral' }] : []),
      ],
    });
  },
};
