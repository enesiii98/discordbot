const { SlashCommandBuilder } = require('discord.js');
const db = require('../../database/db');
const { baseEmbed, errorEmbed, formatMoney, formatNumber, COLORS } = require('../../utils/embeds');

const MEDALS = ['🥇', '🥈', '🥉'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('See who\'s winning'),

  async execute(interaction) {
    const users = db.users();
    const entries = Object.entries(users).sort((a, b) => b[1].totalEarnings - a[1].totalEarnings);

    if (entries.length === 0) {
      return interaction.reply({
        embeds: [errorEmbed('No Data Yet', 'Nobody has submitted a clip yet.')],
      });
    }

    const lines = entries.map(([id, u], i) => {
      const medal = MEDALS[i] || `${i + 1}.`;
      return `${medal} **${u.username}** — ${formatMoney(u.totalEarnings)} · ${formatNumber(u.totalViews)} views · ${formatNumber(u.xp)} XP · ${u.totalClips} clips`;
    });

    let description = lines.join('\n');

    // Rivalry framing when it's exactly a 2-person race.
    if (entries.length === 2) {
      const [leader, second] = entries;
      const gap = leader[1].totalEarnings - second[1].totalEarnings;
      description += `\n\n⚔️ **${leader[1].username}** leads by ${formatMoney(gap)}. Close the gap, ${second[1].username}!`;
    }

    const embed = baseEmbed('🏆 Leaderboard').setColor(COLORS.gold).setDescription(description);
    return interaction.reply({ embeds: [embed] });
  },
};
