const { SlashCommandBuilder } = require('discord.js');
const { getOrCreateUser, saveUser } = require('../../services/userStore');
const { successEmbed } = require('../../utils/embeds');
const { dayKey } = require('../../services/streaks');
const { postTo } = require('../../utils/channels');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('goal')
    .setDescription('Set your clip goal for today')
    .addIntegerOption((opt) =>
      opt.setName('amount').setDescription('Number of clips to submit today').setRequired(true).setMinValue(1)
    ),

  async execute(interaction) {
    const amount = interaction.options.getInteger('amount');
    const user = getOrCreateUser(interaction.user.id, interaction.user.username);
    const today = dayKey();

    // Count clips already submitted today toward the new goal.
    const db = require('../../database/db');
    const clipsToday = db
      .clips()
      .filter((c) => c.userId === interaction.user.id && c.submittedAt.slice(0, 10) === today).length;

    user.dailyGoal = {
      amount,
      progress: Math.min(clipsToday, amount),
      date: today,
      completed: clipsToday >= amount,
    };
    saveUser(interaction.user.id, user);

    const embed = successEmbed(
      '🎯 Daily Goal Set',
      `Goal: **${amount} clips today**\nProgress: **${user.dailyGoal.progress} / ${amount}**${user.dailyGoal.completed ? '\n✅ Already met!' : ''}`
    );
    await interaction.reply({ embeds: [embed] });

    const announceEmbed = successEmbed('🎯 New Daily Goal', `${interaction.user.username} set a goal of **${amount} clips** today.`);
    await postTo(interaction.guild, 'dailyGoals', { embeds: [announceEmbed] });
  },
};
