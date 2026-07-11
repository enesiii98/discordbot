const { SlashCommandBuilder } = require('discord.js');
const crypto = require('crypto');
const db = require('../../database/db');
const { isValidUrl, detectPlatform } = require('../../utils/platform');
const { getViews } = require('../../services/viewRetrieval');
const { calculateEarnings } = require('../../services/earnings');
const { checkViewMilestones, XP_VALUES } = require('../../services/xp');
const { getLevelForXp } = require('../../services/levels');
const { updateStreakOnSubmission } = require('../../services/streaks');
const { checkAchievements, VIRAL_VIEW_THRESHOLD } = require('../../services/achievements');
const { getOrCreateUser, saveUser } = require('../../services/userStore');
const { successEmbed, errorEmbed, baseEmbed, formatMoney, formatNumber, COLORS } = require('../../utils/embeds');
const { postTo } = require('../../utils/channels');
const { announceLevelUpsAndAchievements } = require('../../services/announcer');
const activityLog = require('../../services/activityLog');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('submit')
    .setDescription('Submit a clip link for a campaign')
    .addStringOption((opt) =>
      opt.setName('link').setDescription('Clip URL (YouTube Shorts, TikTok, or Instagram Reel)').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('campaign').setDescription('Campaign name').setRequired(true).setAutocomplete(true)
    ),

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused().toLowerCase();
    const campaigns = db.campaigns();
    const choices = Object.keys(campaigns)
      .filter((name) => campaigns[name].active)
      .filter((name) => name.toLowerCase().includes(focused))
      .slice(0, 25)
      .map((name) => ({ name, value: name }));
    await interaction.respond(choices);
  },

  async execute(interaction) {
    const link = interaction.options.getString('link').trim();
    const campaignName = interaction.options.getString('campaign').trim();

    if (!isValidUrl(link)) {
      return interaction.reply({
        embeds: [errorEmbed('Invalid URL', 'That doesn\'t look like a valid link. Please paste the full clip URL.')],
        ephemeral: true,
      });
    }

    const platform = detectPlatform(link);
    if (platform === 'unknown') {
      return interaction.reply({
        embeds: [errorEmbed('Unsupported Platform', 'Only YouTube Shorts, TikTok, and Instagram Reels are supported.')],
        ephemeral: true,
      });
    }

    const campaigns = db.campaigns();
    const campaign = campaigns[campaignName];
    if (!campaign) {
      return interaction.reply({
        embeds: [errorEmbed('Campaign Not Found', `No campaign named **${campaignName}**. Check /campaigns for valid names.`)],
        ephemeral: true,
      });
    }
    if (!campaign.active) {
      return interaction.reply({
        embeds: [errorEmbed('Campaign Inactive', `**${campaignName}** is not currently active.`)],
        ephemeral: true,
      });
    }

    const existingClips = db.clips();
    const duplicate = existingClips.find((c) => c.url === link);
    if (duplicate) {
      return interaction.reply({
        embeds: [errorEmbed('Duplicate Submission', 'This exact link has already been submitted.')],
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    const { views } = await getViews(link);
    const initialViews = views ?? 0;
    const earnings = calculateEarnings(initialViews, campaign.cpm);

    const clip = {
      id: crypto.randomUUID(),
      url: link,
      platform,
      campaign: campaignName,
      userId: interaction.user.id,
      submittedAt: new Date().toISOString(),
      initialViews,
      currentViews: initialViews,
      earnings,
      lastChecked: new Date().toISOString(),
      milestonesEarned: [],
      viral: initialViews >= VIRAL_VIEW_THRESHOLD,
    };

    const user = getOrCreateUser(interaction.user.id, interaction.user.username);
    user.totalClips += 1;
    user.totalViews += initialViews;
    user.totalEarnings = Math.round((user.totalEarnings + earnings) * 100) / 100;
    user.xp += XP_VALUES.submission;

    const { newlyEarned, xpGained } = checkViewMilestones(initialViews, clip.milestonesEarned);
    clip.milestonesEarned.push(...newlyEarned);
    user.xp += xpGained;

    const streakInfo = updateStreakOnSubmission(user);

    // Daily goal progress
    let goalCompletedNow = false;
    if (user.dailyGoal && user.dailyGoal.date === new Date().toISOString().slice(0, 10) && !user.dailyGoal.completed) {
      user.dailyGoal.progress += 1;
      if (user.dailyGoal.progress >= user.dailyGoal.amount) {
        user.dailyGoal.completed = true;
        goalCompletedNow = true;
        user.xp += XP_VALUES.goalCompleted;
      }
    }

    let unlockedViral = false;
    if (clip.viral && !user.achievements.includes('first_viral')) {
      user.achievements.push('first_viral');
      unlockedViral = true;
    }

    const levelBefore = user.level;
    user.level = getLevelForXp(user.xp);
    const leveledUp = user.level > levelBefore;

    const unlockedAchievements = checkAchievements(user, user.achievements);
    for (const a of unlockedAchievements) user.achievements.push(a.key);

    saveUser(interaction.user.id, user);
    existingClips.push(clip);
    db.saveClips(existingClips);
    activityLog.recordSubmission(interaction.user.id, initialViews, earnings, clip.id);

    // Reply to the user
    const platformLabel = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' }[platform];
    const embed = successEmbed(
      '✅ Clip Submitted',
      `**Platform:** ${platformLabel}\n**Campaign:** ${campaignName}\n**Views:** ${initialViews === 0 && views === null ? 'Unknown — use /setviews' : formatNumber(initialViews)}\n**Earnings:** ${formatMoney(earnings)}\n**XP Gained:** +${XP_VALUES.submission + xpGained}${streakInfo.streakExtended ? `\n**Streak:** 🔥 ${streakInfo.currentStreak} days` : ''}`
    );
    if (views === null) {
      embed.addFields({
        name: '⚠️ Automatic view detection failed',
        value: `Set the views manually with:\n\`/setviews link:${link} views:<count>\``,
      });
    }
    await interaction.editReply({ embeds: [embed] });

    // Log into #clip-vault
    const vaultEmbed = baseEmbed('🎬 New Clip Logged')
      .setColor(COLORS.primary)
      .setDescription(
        `**By:** ${interaction.user.username}\n**Campaign:** ${campaignName}\n**Platform:** ${platformLabel}\n**Link:** ${link}\n**Views:** ${formatNumber(initialViews)}\n**Earnings:** ${formatMoney(earnings)}`
      );
    await postTo(interaction.guild, 'clipVault', { embeds: [vaultEmbed] });

    // Goal completion announcement
    if (goalCompletedNow) {
      const goalEmbed = successEmbed('🎯 Daily Goal Completed!', `${interaction.user.username} hit their goal of ${user.dailyGoal.amount} clips today!`);
      await postTo(interaction.guild, 'dailyGoals', { embeds: [goalEmbed] });
    }

    // Level up / achievement announcements
    await announceLevelUpsAndAchievements(interaction.guild, {
      levelUps: leveledUp ? [{ userId: interaction.user.id, newLevel: user.level }] : [],
      newAchievements: [
        ...unlockedAchievements.map((a) => ({ userId: interaction.user.id, key: a.key })),
        ...(unlockedViral ? [{ userId: interaction.user.id, key: 'first_viral' }] : []),
      ],
    });
  },
};
