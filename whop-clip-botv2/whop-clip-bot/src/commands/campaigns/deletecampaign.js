const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../../database/db');
const { isAdmin } = require('../../utils/permissions');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('deletecampaign')
    .setDescription('Delete a campaign (clips already submitted under it are kept)')
    .addStringOption((opt) =>
      opt.setName('name').setDescription('Campaign name').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({
        embeds: [errorEmbed('Not Allowed', 'Only admins can delete campaigns.')],
        ephemeral: true,
      });
    }

    const name = interaction.options.getString('name').trim();
    const campaigns = db.campaigns();

    if (!campaigns[name]) {
      return interaction.reply({
        embeds: [errorEmbed('Not Found', `No campaign named **${name}** exists.`)],
        ephemeral: true,
      });
    }

    delete campaigns[name];
    db.saveCampaigns(campaigns);

    return interaction.reply({
      embeds: [successEmbed('🗑️ Campaign Deleted', `**${name}** has been removed. Past clips/earnings tied to it are unaffected.`)],
    });
  },
};
