const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { isAdmin } = require('../../utils/permissions');
const { errorEmbed, successEmbed } = require('../../utils/embeds');
const { refreshAllClips } = require('../../services/refresh');
const { announceLevelUpsAndAchievements } = require('../../services/announcer');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('refreshviews')
    .setDescription('Manually re-check every submitted clip and recalculate earnings')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Not Allowed', 'Only admins can run /refreshviews.')],
        ephemeral: true,
      });
    }

    await interaction.deferReply();
    const result = await refreshAllClips();
    await announceLevelUpsAndAchievements(interaction.guild, result);

    const embed = successEmbed(
      '🔄 Refresh Complete',
      `Checked **${result.checked}** clips\nUpdated **${result.updated}** clips\nFailed to fetch **${result.failed}** clips (use /setviews for those)`
    );
    return interaction.editReply({ embeds: [embed] });
  },
};
